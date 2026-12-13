import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import {
  ConflictError,
  UnauthorizedError,
} from '../domain/errors';
import { PublicUser, Role, UserRecord } from '../domain/types';
import { IUserRepository } from '../repositories/interfaces';
import { parseOrThrow } from '../utils/validate';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export interface TokenPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn = '1d',
  ) {}

  async register(input: unknown): Promise<AuthResult> {
    const data = parseOrThrow(registerSchema, input, 'Invalid registration data');

    const email = data.email.toLowerCase();
    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    // Public registration always creates a standard USER regardless of extra payload fields.
    const created = await this.userRepo.create({
      name: data.name,
      email,
      passwordHash,
      role: 'USER',
    });

    return {
      token: this.signToken(created),
      user: this.toPublicUser(created),
    };
  }

  async login(input: unknown): Promise<AuthResult> {
    const data = parseOrThrow(loginSchema, input, 'Invalid login credentials');

    const email = data.email.toLowerCase();
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const matches = await bcrypt.compare(data.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }

  verifyToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as TokenPayload;
      if (!decoded?.sub || !decoded?.email || !decoded?.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(user: UserRecord): string {
    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const options: SignOptions = {
      expiresIn: this.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, this.jwtSecret, options);
  }

  private toPublicUser(user: UserRecord): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
