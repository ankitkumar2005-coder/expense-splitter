import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectTestDB, disconnectTestDB, clearDB, registerUser } from './helpers.js';

beforeAll(async () => { await connectTestDB(); });
afterAll(async () => { await disconnectTestDB(); });
beforeEach(async () => { await clearDB(); });

async function setupGroup() {
  const alice = await registerUser(app, { name: 'Alice' });
  const bob = await registerUser(app, { name: 'Bob' });
  const carol = await registerUser(app, { name: 'Carol' });
  const g = await request(app)
    .post('/api/groups')
    .set('Authorization', `Bearer ${alice.token}`)
    .send({ name: 'Trip', memberIds: [bob.id, carol.id] });
  if (g.status !== 201) throw new Error(`group create failed: ${g.status} ${JSON.stringify(g.body)}`);
  return { alice, bob, carol, groupId: g.body.group._id };
}

describe('POST /api/expenses', () => {
  it('creates an equal-split expense; splits sum exactly to amount', async () => {
    const { alice, groupId } = await setupGroup();
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: alice.id, amountInPaise: 10000, description: 'Dinner' });
    expect(res.status).toBe(201);
    expect(res.body.expense.amountInPaise).toBe(10000);
    const sum = res.body.expense.splits.reduce((s, x) => s + x.amountInPaise, 0);
    expect(sum).toBe(10000);
  });

  it('rejects paidBy who is not a member with 400', async () => {
    const { alice, groupId } = await setupGroup();
    const dave = await registerUser(app, { name: 'Dave' });
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: dave.id, amountInPaise: 1000 });
    expect(res.status).toBe(400);
  });

  it('rejects outsider as creator with 403', async () => {
    const { alice, groupId } = await setupGroup();
    const dave = await registerUser(app, { name: 'Dave' });
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${dave.token}`)
      .send({ groupId, paidBy: alice.id, amountInPaise: 1000 });
    expect(res.status).toBe(403);
  });

  it('rejects non-integer amountInPaise with 400', async () => {
    const { alice, groupId } = await setupGroup();
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: alice.id, amountInPaise: 100.5 });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/expenses/group/:groupId/balances', () => {
  it('3-user 2-expense: nets sum 0, transfers zero out all nets, count ? n?1', async () => {
    const { alice, bob, carol, groupId } = await setupGroup();
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: alice.id, amountInPaise: 10000, description: 'Dinner' })
      .expect(201);
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: bob.id, amountInPaise: 5000, splitAmong: [bob.id, carol.id] })
      .expect(201);

    const res = await request(app)
      .get(`/api/expenses/group/${groupId}/balances`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(res.status).toBe(200);

    const { nets, transfers } = res.body;
    const sum = Object.values(nets).reduce((s, n) => s + n, 0);
    expect(sum).toBe(0);

    const after = { ...nets };
    for (const t of transfers) {
      after[t.from] += t.amountInPaise;
      after[t.to] -= t.amountInPaise;
    }
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
    expect(transfers.length).toBeLessThanOrEqual(2);
    expect(transfers.every((t) => t.amountInPaise > 0)).toBe(true);
  });

  it('outsider gets 403', async () => {
    const { groupId } = await setupGroup();
    const dave = await registerUser(app, { name: 'Dave' });
    const res = await request(app)
      .get(`/api/expenses/group/${groupId}/balances`)
      .set('Authorization', `Bearer ${dave.token}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/expenses/group/:groupId', () => {
  it('lists expenses with populated paidBy name', async () => {
    const { alice, bob, groupId } = await setupGroup();
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ groupId, paidBy: bob.id, amountInPaise: 5000, description: 'Cab' })
      .expect(201);
    const res = await request(app)
      .get(`/api/expenses/group/${groupId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(res.status).toBe(200);
    expect(res.body.expenses).toHaveLength(1);
    expect(res.body.expenses[0].paidBy.name).toBe('Bob');
  });
});
