import request from 'supertest';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import User from '../../src/models/User.js';
import Event from '../../src/models/Event.js';
import Booking from '../../src/models/Booking.js';
import { seedAdmin } from '../../scripts/seedAdmin.js';

const futureDate = (daysFromNow) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
const pastDate = (daysAgo) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Ticket Booking & Cancellation API (TDD)', () => {
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let userOneId;
  let upcomingEvent;
  let pastEvent;

  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Booking.deleteMany({});
    await Event.deleteMany({});
    await User.deleteMany({});

    await seedAdmin({
      name: 'Booking Admin',
      email: 'admin@bookings.test',
      password: 'AdminPassword123!',
    });

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@bookings.test',
      password: 'AdminPassword123!',
    });
    adminToken = adminRes.body.data.token;

    const u1 = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@bookings.test',
      password: 'Password123!',
    });
    userOneToken = u1.body.data.token;
    userOneId = u1.body.data.user.id;

    const u2 = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@bookings.test',
      password: 'Password123!',
    });
    userTwoToken = u2.body.data.token;

    const createdUpcoming = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-EVT-1',
        name: 'Future Tech Conference',
        venue: 'Hyderabad HITEC',
        category: 'Technology',
        dateTime: futureDate(7),
        ticketPrice: 499.5,
        seatsAvailable: 10,
      });
    upcomingEvent = createdUpcoming.body.data.event;

    pastEvent = await Event.create({
      eventCode: 'PAST-EVT-1',
      name: 'Yesterday Concert',
      venue: 'Delhi',
      category: 'Music',
      dateTime: new Date(pastDate(1)),
      ticketPrice: 50000,
      seatsAvailable: 10,
    });
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets transactionally, computes exact totalPrice, snapshots unitPriceAtBooking, and decrements seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        userId: userOneId,
        eventId: upcomingEvent.id,
        tickets: 3,
        unitPriceAtBooking: 499.5,
        totalPrice: 1498.5,
        status: 'CONFIRMED',
      });
      expect(res.body.data.booking.bookedAt).toBeTruthy();
      expect(res.body.data.event.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT alter historical booking snapshot
      await request(app)
        .put(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 999 });

      const history = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(history.body.data.bookings[0].unitPriceAtBooking).toBe(499.5);
      expect(history.body.data.bookings[0].totalPrice).toBe(1498.5);
    });

    it('rejects 0, negative, non-integer, and invalid ticket quantities without changing seatsAvailable', async () => {
      for (const badTickets of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const eventAfter = await Event.findById(upcomingEvent.id);
      expect(eventAfter.seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without modifying inventory', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);

      const eventAfter = await Event.findById(upcomingEvent.id);
      expect(eventAfter.seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking a past event without modifying seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const pastAfter = await Event.findById(pastEvent._id);
      expect(pastAfter.seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('prevents overselling under simultaneous concurrent booking requests (5 seats left, two users request 4 each)', async () => {
      await Event.findByIdAndUpdate(upcomingEvent.id, { seatsAvailable: 5 });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${userTwoToken}`)
          .send({ tickets: 4 }),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const eventAfter = await Event.findById(upcomingEvent.id);
      expect(eventAfter.seatsAvailable).toBe(1);
      expect(await Booking.countDocuments({ eventId: upcomingEvent.id, status: 'CONFIRMED' })).toBe(1);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the authenticated user bookings', async () => {
      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 3 });

      const res1 = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(res1.status).toBe(200);
      expect(res1.body.data.bookings).toHaveLength(1);
      expect(res1.body.data.bookings[0].tickets).toBe(2);
      expect(res1.body.data.bookings[0].event.eventCode).toBe('BOOK-EVT-1');

      const res2 = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userTwoToken}`);
      expect(res2.status).toBe(200);
      expect(res2.body.data.bookings).toHaveLength(1);
      expect(res2.body.data.bookings[0].tickets).toBe(3);
    });

    it('cancels a booking before event starts, restores exact seats, and enforces ownership', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.booking.id;

      // Another user cannot cancel
      const nonOwnerRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);
      expect(nonOwnerRes.status).toBe(403);

      let eventDoc = await Event.findById(upcomingEvent.id);
      expect(eventDoc.seatsAvailable).toBe(6);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
      expect(cancelRes.body.data.event.seatsAvailable).toBe(10);

      eventDoc = await Event.findById(upcomingEvent.id);
      expect(eventDoc.seatsAvailable).toBe(10);
    });

    it('prevents double cancellation (sequential and concurrent) and never restores seats twice', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.booking.id;

      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
      ]);

      const okCount = [c1.status, c2.status].filter((s) => s === 200).length;
      expect(okCount).toBe(1);

      const thirdAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect([400, 409]).toContain(thirdAttempt.status);

      const eventDoc = await Event.findById(upcomingEvent.id);
      expect(eventDoc.seatsAvailable).toBe(10);
    });

    it('rejects cancellation after event has already started without restoring seats', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.data.booking.id;

      // Move event start time into the past
      await Event.findByIdAndUpdate(upcomingEvent.id, {
        dateTime: new Date(pastDate(1)),
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(cancelRes.status).toBe(400);

      const eventDoc = await Event.findById(upcomingEvent.id);
      expect(eventDoc.seatsAvailable).toBe(7);

      const bookingDoc = await Booking.findById(bookingId);
      expect(bookingDoc.status).toBe('CONFIRMED');
    });

    it('blocks deleting an event that has confirmed bookings and allows deletion after cancellation', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.data.booking.id;

      const blockedDelete = await request(app)
        .delete(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(blockedDelete.status).toBe(409);

      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      const allowedDelete = await request(app)
        .delete(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(allowedDelete.status).toBe(200);
    });
  });
});
