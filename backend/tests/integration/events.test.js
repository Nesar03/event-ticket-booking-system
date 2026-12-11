import request from 'supertest';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import User from '../../src/models/User.js';
import Event from '../../src/models/Event.js';
import { seedAdmin } from '../../scripts/seedAdmin.js';

const futureDate = (daysFromNow) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
const pastDate = (daysAgo) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Event Management API (TDD)', () => {
  let adminToken;
  let userToken;

  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Event.deleteMany({});
    await User.deleteMany({});

    await seedAdmin({
      name: 'Event Admin',
      email: 'admin@events.test',
      password: 'AdminPassword123!',
    });

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@events.test',
      password: 'AdminPassword123!',
    });
    adminToken = adminRes.body.data.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@events.test',
      password: 'UserPassword123!',
    });
    userToken = userRes.body.data.token;
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event and stores ticketPrice as integer paise in MongoDB', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'tech-2027-01',
          name: 'Incubyte Craft Summit',
          venue: 'Bengaluru Palace Grounds',
          category: 'Technology',
          dateTime: futureDate(10),
          ticketPrice: 499.5,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        eventCode: 'TECH-2027-01',
        name: 'Incubyte Craft Summit',
        venue: 'Bengaluru Palace Grounds',
        category: 'Technology',
        ticketPrice: 499.5,
        seatsAvailable: 100,
      });

      const dbEvent = await Event.findById(res.body.data.event.id);
      expect(dbEvent.ticketPrice).toBe(49950);
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'USER-TRY-01',
          name: 'Blocked Event',
          venue: 'Pune',
          category: 'Music',
          dateTime: futureDate(5),
          ticketPrice: 500,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(403);
    });

    it('returns 400 when required fields are missing or invalid', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: '',
          ticketPrice: -50,
          seatsAvailable: -1,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('returns 409 when creating an event with a duplicate eventCode', async () => {
      const payload = {
        eventCode: 'DUP-CODE-1',
        name: 'First Show',
        venue: 'Mumbai',
        category: 'Music',
        dateTime: futureDate(7),
        ticketPrice: 750,
        seatsAvailable: 40,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, eventCode: 'dup-code-1', name: 'Second Show' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/events & GET /api/events/:id', () => {
    it('lists only upcoming events sorted chronologically and requires authentication', async () => {
      const unauth = await request(app).get('/api/events');
      expect(unauth.status).toBe(401);

      await Event.create([
        {
          eventCode: 'PAST-01',
          name: 'Past Concert',
          venue: 'Delhi',
          category: 'Music',
          dateTime: new Date(pastDate(2)),
          ticketPrice: 50000,
          seatsAvailable: 10,
        },
        {
          eventCode: 'UP-02',
          name: 'Later Conference',
          venue: 'Pune',
          category: 'Technology',
          dateTime: new Date(futureDate(15)),
          ticketPrice: 120000,
          seatsAvailable: 30,
        },
        {
          eventCode: 'UP-01',
          name: 'Sooner Workshop',
          venue: 'Bengaluru',
          category: 'Workshop',
          dateTime: new Date(futureDate(3)),
          ticketPrice: 30000,
          seatsAvailable: 20,
        },
      ]);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
      expect(res.body.data.events[0].eventCode).toBe('UP-01');
      expect(res.body.data.events[1].eventCode).toBe('UP-02');
      expect(res.body.data.events[0].ticketPrice).toBe(300);
    });

    it('returns 400 for invalid event ObjectId and 404 for unknown event ID', async () => {
      const badId = await request(app)
        .get('/api/events/not-an-object-id')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badId.status).toBe(400);

      const missing = await request(app)
        .get(`/api/events/${new mongoose.Types.ObjectId()}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(missing.status).toBe(404);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await Event.create([
        {
          eventCode: 'SRCH-1',
          name: 'Indie Rock Night',
          venue: 'Phoenix Marketcity, Bengaluru',
          category: 'Music',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 80000,
          seatsAvailable: 50,
        },
        {
          eventCode: 'SRCH-2',
          name: 'React & Node Craft Day',
          venue: 'Incubyte Hub, Pune',
          category: 'Technology',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 150000,
          seatsAvailable: 80,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Standup Comedy Special',
          venue: 'Canvas Laugh Club, Mumbai',
          category: 'Comedy',
          dateTime: new Date(futureDate(20)),
          ticketPrice: 45000,
          seatsAvailable: 35,
        },
        {
          eventCode: 'SRCH-PAST',
          name: 'Past Rock Night',
          venue: 'Phoenix Marketcity, Bengaluru',
          category: 'Music',
          dateTime: new Date(pastDate(3)),
          ticketPrice: 50000,
          seatsAvailable: 10,
        },
      ]);
    });

    it('filters by name and venue (case-insensitive)', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.data.events).toHaveLength(1);
      expect(byName.body.data.events[0].eventCode).toBe('SRCH-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=pune')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data.events).toHaveLength(1);
      expect(byVenue.body.data.events[0].eventCode).toBe('SRCH-2');
    });

    it('filters by category, date range, price range, and combined filters', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=comedy')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data.events).toHaveLength(1);
      expect(byCategory.body.data.events[0].eventCode).toBe('SRCH-3');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=500&maxPrice=1000')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.data.events).toHaveLength(1);
      expect(byPrice.body.data.events[0].eventCode).toBe('SRCH-1');

      const byDate = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureDate(10))}&endDate=${encodeURIComponent(
            futureDate(15)
          )}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.data.events).toHaveLength(1);
      expect(byDate.body.data.events[0].eventCode).toBe('SRCH-2');

      const combined = await request(app)
        .get('/api/events/search?category=Technology&venue=Incubyte&minPrice=1000&maxPrice=2000')
        .set('Authorization', `Bearer ${userToken}`);
      expect(combined.status).toBe(200);
      expect(combined.body.data.events).toHaveLength(1);
      expect(combined.body.data.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats', () => {
    let eventA;
    let eventB;

    beforeEach(async () => {
      const resA = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event Alpha',
          venue: 'Venue A',
          category: 'Technology',
          dateTime: futureDate(6),
          ticketPrice: 500,
          seatsAvailable: 20,
        });
      eventA = resA.body.data.event;

      const resB = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-B',
          name: 'Event Beta',
          venue: 'Venue B',
          category: 'Music',
          dateTime: futureDate(8),
          ticketPrice: 600,
          seatsAvailable: 30,
        });
      eventB = resB.body.data.event;
    });

    it('updates an event and prevents duplicate eventCode on update', async () => {
      const updated = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event Alpha Updated', ticketPrice: 650 });

      expect(updated.status).toBe(200);
      expect(updated.body.data.event.name).toBe('Event Alpha Updated');
      expect(updated.body.data.event.ticketPrice).toBe(650);

      const dupCode = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-B' });
      expect(dupCode.status).toBe(409);
    });

    it('adds seats for ADMIN only and validates positive integer seats', async () => {
      const userForbidden = await request(app)
        .post(`/api/events/${eventA.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(userForbidden.status).toBe(403);

      const invalidSeats = await request(app)
        .post(`/api/events/${eventA.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalidSeats.status).toBe(400);

      const added = await request(app)
        .post(`/api/events/${eventA.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 15 });
      expect(added.status).toBe(200);
      expect(added.body.data.event.seatsAvailable).toBe(35);
    });

    it('deletes an event for ADMIN only', async () => {
      const userForbidden = await request(app)
        .delete(`/api/events/${eventB.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userForbidden.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${eventB.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);

      const fetchDeleted = await request(app)
        .get(`/api/events/${eventB.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(fetchDeleted.status).toBe(404);
    });
  });
});
