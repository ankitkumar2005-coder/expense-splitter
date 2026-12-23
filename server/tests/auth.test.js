import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectTestDB, disconnectTestDB, clearDB } from './helpers.js';

beforeAll(async () => { await connectTestDB(); });
afterAll(async () => { await disconnectTestDB(); });
beforeEach(async () => { await clearDB(); });

const validUser = () => ({
  name: 'Test User',
  email: `t${Date.now()}${Math.random().toString(36).slice(2)}@example.com`,
  password: 'password123',
});

describe('POST /api/auth/register', () => {
  it('creates a user, returns a token, hides passwordHash', async () => {
    const body = validUser();
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(body.email.toLowerCase());
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects invalid email with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'not-an-email', password: 'password123',
    });
    expect(res.status).toBe(400);
  });

  it('rejects short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'x@y.com', password: 'short',
    });
    expect(res.status).toBe(400);
  });

  it('rejects duplicate email with 409', async () => {
    const body = validUser();
    await request(app).post('/api/auth/register').send(body).expect(201);
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    const body = validUser();
    await request(app).post('/api/auth/register').send(body).expect(201);
    const res = await request(app).post('/api/auth/login').send({
      email: body.email, password: body.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('rejects wrong password with 401', async () => {
    const body = validUser();
    await request(app).post('/api/auth/register').send(body).expect(201);
    const res = await request(app).post('/api/auth/login').send({
      email: body.email, password: 'wrong-password',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });

  it('returns the same generic 401 for nonexistent email (no account enumeration)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody-here@example.com', password: 'anything',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the user when authenticated', async () => {
    const body = validUser();
    const reg = await request(app).post('/api/auth/register').send(body);
    const res = await request(app).get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(body.email.toLowerCase());
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
