import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createTestApp } from './helpers/testApp';

describe('Edge Cases & Validation', () => {
  let ctx: ReturnType<typeof createTestApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestApp(() => new Date('2026-12-13T10:00:00.000Z'));
    const hash = await bcrypt.hash('Password123!', 10);
    await ctx.userRepo.create({
      name: 'Admin',
      email: 'admin@test.local',
      passwordHash: hash,
      role: 'ADMIN',
    });
    await ctx.userRepo.create({
      name: 'User',
      email: 'user@test.local',
      passwordHash: hash,
      role: 'USER',
    });

    adminToken = (
      await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'admin@test.local', password: 'Password123!' })
    ).body.token;
    userToken = (
      await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'user@test.local', password: 'Password123!' })
    ).body.token;
  });

  it('returns health status on /api/health', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns 400 for invalid search query date or price filters', async () => {
    const badDate = await request(ctx.app)
      .get('/api/events/search?startDate=not-a-date')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDate.status).toBe(400);

    const badPrice = await request(ctx.app)
      .get('/api/events/search?minPrice=-5')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPrice.status).toBe(400);
  });

  it('returns 404 when updating, adding seats to, booking, or cancelling missing records', async () => {
    const missingId = '00000000-0000-0000-0000-000000000000';

    const updateRes = await request(ctx.app)
      .put(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ghost' });
    expect(updateRes.status).toBe(404);

    const addSeatsRes = await request(ctx.app)
      .post(`/api/events/${missingId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeatsRes.status).toBe(404);

    const bookRes = await request(ctx.app)
      .post(`/api/events/${missingId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(bookRes.status).toBe(404);

    const cancelRes = await request(ctx.app)
      .post(`/api/bookings/${missingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(404);
  });
});
