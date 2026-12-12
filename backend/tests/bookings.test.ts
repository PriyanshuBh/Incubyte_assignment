import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createTestApp } from './helpers/testApp';
import { EventRecord } from '../src/domain/types';

describe('Bookings API (/api/events/:id/book & /api/bookings)', () => {
  let currentNow: Date;
  let ctx: ReturnType<typeof createTestApp>;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEvent: EventRecord;
  let pastEvent: EventRecord;

  async function seedUser(email: string, role: 'USER' | 'ADMIN') {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);
    await ctx.userRepo.create({
      name: email.split('@')[0],
      email,
      passwordHash,
      role,
    });
    const loginRes = await request(ctx.app).post('/api/auth/login').send({ email, password });
    return loginRes.body.token as string;
  }

  beforeEach(async () => {
    currentNow = new Date('2026-12-13T10:00:00.000Z');
    ctx = createTestApp(() => currentNow);

    adminToken = await seedUser('admin@eventbook.local', 'ADMIN');
    aliceToken = await seedUser('alice@example.com', 'USER');
    bobToken = await seedUser('bob@example.com', 'USER');

    upcomingEvent = await ctx.eventRepo.create({
      eventCode: 'UP-100',
      name: 'Symphony Gala',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: new Date('2026-12-20T19:00:00.000Z'),
      ticketPrice: 75,
      seatsAvailable: 10,
    });

    pastEvent = await ctx.eventRepo.create({
      eventCode: 'PAST-100',
      name: 'Yesterday Show',
      venue: 'Old Theatre',
      category: 'theatre',
      dateTime: new Date('2026-12-12T19:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 20,
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores status confirmed, and decreases seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventId: upcomingEvent.id,
        tickets: 3,
        totalPrice: 225,
        status: 'confirmed',
      });
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await ctx.eventRepo.findById(upcomingEvent.id);
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('preserves booked totalPrice even if the event ticketPrice is updated later', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      expect(bookRes.body.totalPrice).toBe(150);

      await request(ctx.app)
        .put(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body[0].totalPrice).toBe(150);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seatsAvailable', async () => {
      for (const badPayload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, {}]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send(badPayload);
        expect(res.status).toBe(400);
      }

      const unchanged = await ctx.eventRepo.findById(upcomingEvent.id);
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than available without changing seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seat/i);

      const unchanged = await ctx.eventRepo.findById(upcomingEvent.id);
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event without changing seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past/i);

      const unchanged = await ctx.eventRepo.findById(pastEvent.id);
      expect(unchanged?.seatsAvailable).toBe(20);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceRes = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body).toHaveLength(1);
      expect(aliceRes.body[0].tickets).toBe(2);
      expect(aliceRes.body[0].event.eventCode).toBe('UP-100');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking by its owner, restores seats, and rejects double cancellation', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.id as string;

      expect((await ctx.eventRepo.findById(upcomingEvent.id))?.seatsAvailable).toBe(6);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');
      expect((await ctx.eventRepo.findById(upcomingEvent.id))?.seatsAvailable).toBe(10);

      const doubleCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(doubleCancel.status).toBe(400);
      expect((await ctx.eventRepo.findById(upcomingEvent.id))?.seatsAvailable).toBe(10);
    });

    it('forbids another user from cancelling someone else booking', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.id as string;

      const res = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);

      expect(res.status).toBe(403);
      expect((await ctx.eventRepo.findById(upcomingEvent.id))?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.id as string;

      // Advance clock past event start time
      currentNow = new Date('2026-12-20T19:05:00.000Z');

      const res = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started/i);
      expect((await ctx.eventRepo.findById(upcomingEvent.id))?.seatsAvailable).toBe(8);
    });
  });
});
