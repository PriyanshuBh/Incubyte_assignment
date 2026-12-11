import { PrismaClient } from '@prisma/client';
import { UserRecord } from '../../domain/types';
import { CreateUserInput, IUserRepository } from '../interfaces';
import { mapUser } from './mappers';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    return row ? mapUser(row) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? mapUser(row) : null;
  }

  async create(data: CreateUserInput): Promise<UserRecord> {
    const row = await this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        role: data.role ?? 'USER',
      },
    });
    return mapUser(row);
  }
}
