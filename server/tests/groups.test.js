import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectTestDB, disconnectTestDB, clearDB, registerUser } from './helpers.js';

beforeAll(async () => { await connectTestDB(); });
afterAll(async () => { await disconnectTestDB(); });
beforeEach(async () => { await clearDB(); });

describe('POST /api/groups', () => {
  it('creates a group and auto-adds owner to members', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Trip' });
    expect(res.status).toBe(201);
    expect(res.body.group.owner).toBe(alice.id);
    expect(res.body.group.members).toEqual([alice.id]);
  });

  it('dedupes owner if included in memberIds', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Solo', memberIds: [alice.id] });
    expect(res.status).toBe(201);
    expect(res.body.group.members).toEqual([alice.id]);
  });

  it('rejects unknown member ids with 400', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Bad', memberIds: ['60a000000000000000000001'] });
    expect(res.status).toBe(400);
  });

  it('creates a group with memberEmails resolved to ids', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const bob = await registerUser(app, { name: 'Bob' });
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Email Group', memberEmails: [bob.email] });
    expect(res.status).toBe(201);
    expect(res.body.group.members).toHaveLength(2);
  });

  it('rejects unknown member emails with 400', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Bad', memberEmails: ['nobody@example.com'] });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Unknown member email/);
  });

  it('rejects without auth with 401', async () => {
    const res = await request(app).post('/api/groups').send({ name: 'X' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/groups', () => {
  it('returns only groups the user is a member of', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const bob = await registerUser(app, { name: 'Bob' });
    const carol = await registerUser(app, { name: 'Carol' });

    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'A-B', memberIds: [bob.id] });
    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'A-C', memberIds: [carol.id] });

    const bobRes = await request(app)
      .get('/api/groups')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobRes.status).toBe(200);
    expect(bobRes.body.groups).toHaveLength(1);
    expect(bobRes.body.groups[0].name).toBe('A-B');
  });
});

describe('GET /api/groups/:id', () => {
  it('member 200, outsider 403, nonexistent 404', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const bob = await registerUser(app, { name: 'Bob' });
    const carol = await registerUser(app, { name: 'Carol' });

    const g = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Trip', memberIds: [bob.id] });
    const gid = g.body.group._id;

    const memberRes = await request(app)
      .get(`/api/groups/${gid}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(memberRes.status).toBe(200);
    expect(memberRes.body.group.members).toHaveLength(2);

    const outsiderRes = await request(app)
      .get(`/api/groups/${gid}`)
      .set('Authorization', `Bearer ${carol.token}`);
    expect(outsiderRes.status).toBe(403);

    const missingRes = await request(app)
      .get('/api/groups/60a000000000000000000001')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(missingRes.status).toBe(404);
  });
});
