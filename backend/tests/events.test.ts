import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createTestApp } from './helpers/testApp';

describe('Events API (/api/events)', () => {
  const fixedNow = new Date('2026-12-13T10:00:00.000Z');
  let ctx: ReturnType<typeof createTestApp>;
  let adminToken: string;
  let userToken: string;

  async function seedUserAndGetToken(email: string, role: 'USER' | 'ADMIN') {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);
    await ctx.userRepo.create({
      name: role === 'ADMIN' ? 'Admin User' : 'Regular User',
      email,
      passwordHash,
      role,
    });
    const loginRes = await request(ctx.app).post('/api/auth/login').send({
      email,
      password,
    });
    return loginRes.body.token as string;
  }

  const sampleEventPayload = {
    eventCode: 'CON-2026-01',
    name: 'Indie Rock Night',
    venue: 'Blue Note Arena',
    category: 'concert',
    dateTime: '2026-12-20T19:00:00.000Z',
    ticketPrice: 49.5,
    seatsAvailable: 100,
  };

  beforeEach(async () => {
    ctx = createTestApp(() => fixedNow);
    adminToken = await seedUserAndGetToken('admin@eventbook.local', 'ADMIN');
    userToken = await seedUserAndGetToken('user@eventbook.local', 'USER');
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.id).toBeTypeOf('string');
      expect(res.body).toMatchObject({
        eventCode: 'CON-2026-01',
        name: 'Indie Rock Night',
        venue: 'Blue Note Arena',
        category: 'concert',
        ticketPrice: 49.5,
        seatsAvailable: 100,
      });
    });

    it('forbids non-admin user from creating an event with 403', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEventPayload);

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEventPayload);

      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEventPayload, name: 'Different Name' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects negative price or non-integer seats with 400 Bad Request', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEventPayload, ticketPrice: -10, seatsAvailable: 5.5 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events for authenticated users', async () => {
      await ctx.eventRepo.create({
        eventCode: 'PAST-01',
        name: 'Past Conference',
        venue: 'Old Hall',
        category: 'conference',
        dateTime: new Date('2026-12-10T10:00:00.000Z'),
        ticketPrice: 20,
        seatsAvailable: 50,
      });
      await ctx.eventRepo.create({
        eventCode: 'FUT-01',
        name: 'Future Tech Summit',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: new Date('2026-12-25T10:00:00.000Z'),
        ticketPrice: 120,
        seatsAvailable: 200,
      });

      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].eventCode).toBe('FUT-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await ctx.eventRepo.create({
        eventCode: 'EVT-1',
        name: 'Jazz Evening',
        venue: 'Symphony Hall',
        category: 'concert',
        dateTime: new Date('2026-12-18T18:00:00.000Z'),
        ticketPrice: 40,
        seatsAvailable: 80,
      });
      await ctx.eventRepo.create({
        eventCode: 'EVT-2',
        name: 'AI Developers Conference',
        venue: 'Tech Hub',
        category: 'conference',
        dateTime: new Date('2026-12-22T09:00:00.000Z'),
        ticketPrice: 150,
        seatsAvailable: 300,
      });
      await ctx.eventRepo.create({
        eventCode: 'EVT-3',
        name: 'Championship Finals',
        venue: 'City Stadium',
        category: 'sports',
        dateTime: new Date('2026-12-28T16:00:00.000Z'),
        ticketPrice: 90,
        seatsAvailable: 500,
      });
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('EVT-1');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('EVT-3');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('EVT-2');

      const byPrice = await request(ctx.app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.body).toHaveLength(1);
      expect(byPrice.body[0].eventCode).toBe('EVT-3');

      const byDate = await request(ctx.app)
        .get('/api/events/search?startDate=2026-12-20T00:00:00.000Z&endDate=2026-12-25T23:59:59.000Z')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.body).toHaveLength(1);
      expect(byDate.body[0].eventCode).toBe('EVT-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id & POST /api/events/:id/add-seats', () => {
    it('allows admin to update an event and rejects duplicate event codes on update', async () => {
      const first = await ctx.eventRepo.create({
        eventCode: 'CODE-A',
        name: 'Event A',
        venue: 'Venue A',
        category: 'theatre',
        dateTime: new Date('2026-12-20T18:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 60,
      });
      await ctx.eventRepo.create({
        eventCode: 'CODE-B',
        name: 'Event B',
        venue: 'Venue B',
        category: 'sports',
        dateTime: new Date('2026-12-21T18:00:00.000Z'),
        ticketPrice: 70,
        seatsAvailable: 40,
      });

      const conflictRes = await request(ctx.app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-B' });
      expect(conflictRes.status).toBe(409);

      const updateRes = await request(ctx.app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A', name: 'Event A Updated', ticketPrice: 65 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.name).toBe('Event A Updated');
      expect(updateRes.body.ticketPrice).toBe(65);
    });

    it('allows admin to add seats and rejects invalid seat amounts', async () => {
      const event = await ctx.eventRepo.create({
        eventCode: 'SEAT-01',
        name: 'Seat Test Event',
        venue: 'Main Hall',
        category: 'concert',
        dateTime: new Date('2026-12-20T18:00:00.000Z'),
        ticketPrice: 30,
        seatsAvailable: 10,
      });

      const invalidRes = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalidRes.status).toBe(400);

      const userForbidden = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userForbidden.status).toBe(403);

      const addRes = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(addRes.status).toBe(200);
      expect(addRes.body.seatsAvailable).toBe(60);
    });

    it('allows admin to delete an event and returns 404 when missing', async () => {
      const event = await ctx.eventRepo.create({
        eventCode: 'DEL-01',
        name: 'Delete Me',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-12-20T18:00:00.000Z'),
        ticketPrice: 25,
        seatsAvailable: 20,
      });

      const userRes = await request(ctx.app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(403);

      const delRes = await request(ctx.app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const missingRes = await request(ctx.app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingRes.status).toBe(404);
    });
  });
});
