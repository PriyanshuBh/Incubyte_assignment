import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/error.middleware';
import { AppError } from '../src/domain/errors';
import { loadEnv } from '../src/config/env';

function mockRes() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response;
}

describe('Middleware & Config', () => {
  it('handles AppError, ZodError, Prisma P2002, and unknown errors', () => {
    const req = {} as Request;
    const next = vi.fn();

    const res1 = mockRes();
    errorHandler(new AppError(422, 'Unprocessable'), req, res1, next);
    expect(res1.status).toHaveBeenCalledWith(422);
    expect(res1.json).toHaveBeenCalledWith({ error: 'Unprocessable' });

    const res2 = mockRes();
    const parsed = z.object({ count: z.number() }).safeParse({ count: 'abc' });
    if (!parsed.success) {
      errorHandler(parsed.error, req, res2, next);
    }
    expect(res2.status).toHaveBeenCalledWith(400);

    const res3 = mockRes();
    errorHandler({ code: 'P2002' }, req, res3, next);
    expect(res3.status).toHaveBeenCalledWith(409);

    const res4 = mockRes();
    errorHandler(new Error('Unexpected crash'), req, res4, next);
    expect(res4.status).toHaveBeenCalledWith(500);
  });

  it('validates required env vars in loadEnv', () => {
    const prevDb = process.env.DATABASE_URL;
    const prevSecret = process.env.JWT_SECRET;

    delete process.env.DATABASE_URL;
    expect(() => loadEnv()).toThrow(/DATABASE_URL/);

    process.env.DATABASE_URL = 'postgresql://localhost/test';
    delete process.env.JWT_SECRET;
    expect(() => loadEnv()).toThrow(/JWT_SECRET/);

    process.env.JWT_SECRET = 'secret';
    const env = loadEnv();
    expect(env.databaseUrl).toBe('postgresql://localhost/test');
    expect(env.jwtSecret).toBe('secret');

    process.env.DATABASE_URL = prevDb;
    process.env.JWT_SECRET = prevSecret;
  });
});
