import request from 'supertest';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import { connectDatabase, disconnectDatabase, verifyTransactionSupport } from '../../src/config/db.js';

describe('Health & Database Transaction Support', () => {
  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_TEST_URI);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('verifies MongoDB replica set transaction support', async () => {
    const info = await verifyTransactionSupport(mongoose.connection);
    expect(info.supportsTransactions).toBe(true);
    expect(info.replicaSet).toBe('rs0');
    expect(info.isPrimary).toBe(true);
  });

  it('GET /api/health reports connected DB and transaction support', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.dbConnected).toBe(true);
    expect(res.body.data.transactionsSupported).toBe(true);
    expect(res.body.data.replicaSet).toBe('rs0');
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });
});
