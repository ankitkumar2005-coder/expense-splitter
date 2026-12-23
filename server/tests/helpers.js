import 'dotenv/config';
import mongoose from 'mongoose';
import request from 'supertest';
import User from '../src/models/User.js';

function deriveTestUri(uri) {
  const [base, query] = uri.split('?');
  const parts = base.split('/');
  const dbName = parts[parts.length - 1];
  if (dbName.endsWith('-test')) return uri;
  parts[parts.length - 1] = `${dbName}-test`;
  return parts.join('/') + (query ? `?${query}` : '');
}

export async function connectTestDB() {
  if (mongoose.connection.readyState === 1) return;
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI not set. Check server/.env.');
  const testUri = deriveTestUri(uri);
  await mongoose.connect(testUri);
  await User.init();
}

export async function disconnectTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function clearDB() {
  if (!mongoose.connection.db) return;
  const collections = await mongoose.connection.db.collections();
  for (const c of collections) {
    await c.deleteMany({});
  }
}

export async function registerUser(app, overrides = {}) {
  const body = {
    name: 'Test User',
    email: `u${Date.now()}${Math.random().toString(36).slice(2)}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.token, id: res.body.user._id, email: body.email };
}
