import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import User from '../../src/models/User.js';
import { seedAdmin } from '../../scripts/seedAdmin.js';

describe('Authentication & Authorization API (TDD)', () => {
  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with USER role, hashes password, and excludes password from response', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'Aarav@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.password).toBeUndefined();

      const saved = await User.findOne({ email: 'aarav@example.com' }).select('+password');
      expect(saved).not.toBeNull();
      expect(saved.role).toBe('USER');
      expect(saved.password).not.toBe('Password123!');
      expect(saved.password.startsWith('$2')).toBe(true);
    });

    it('prevents self-elevation to ADMIN role during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneha Rao',
        email: 'sneha@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('USER');

      const saved = await User.findOne({ email: 'sneha@example.com' });
      expect(saved.role).toBe('USER');
    });

    it('returns 409 when registering a duplicate email (case-insensitive)', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 for invalid registration fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Riya Patel',
        email: 'riya@example.com',
        password: 'Password123!',
      });
    });

    it('authenticates valid credentials and returns JWT without password hash', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'RIYA@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('riya@example.com');
      expect(res.body.data.user.password).toBeUndefined();

      const decoded = jwt.verify(res.body.data.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('USER');
      expect(mongoose.Types.ObjectId.isValid(decoded.sub)).toBe(true);
    });

    it('returns 401 for incorrect password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'riya@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns 401 for non-existent user', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('JWT & Role Authorization Middlewares', () => {
    it('returns 401 when accessing protected route without JWT', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns 401 when accessing protected route with invalid JWT', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns 403 when normal USER accesses admin-only route and 200 for ADMIN', async () => {
      const userRes = await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: 'normal@example.com',
        password: 'Password123!',
      });

      const userForbidden = await request(app)
        .get('/api/auth/admin-check')
        .set('Authorization', `Bearer ${userRes.body.data.token}`);
      expect(userForbidden.status).toBe(403);

      await seedAdmin({
        name: 'System Admin',
        email: 'admin@example.com',
        password: 'AdminPassword123!',
      });

      const adminLogin = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'AdminPassword123!',
      });
      expect(adminLogin.status).toBe(200);
      expect(adminLogin.body.data.user.role).toBe('ADMIN');

      const adminOk = await request(app)
        .get('/api/auth/admin-check')
        .set('Authorization', `Bearer ${adminLogin.body.data.token}`);
      expect(adminOk.status).toBe(200);
    });
  });
});

