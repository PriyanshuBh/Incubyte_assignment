import { Prisma, PrismaClient } from '@prisma/client';
import { EventRecord, EventSearchFilters } from '../../domain/types';
import {
  CreateEventInput,
  IEventRepository,
  UpdateEventInput,
} from '../interfaces';
import { mapEvent } from './mappers';

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateEventInput): Promise<EventRecord> {
    const row = await this.prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        venue: data.venue,
        category: data.category,
        dateTime: data.dateTime,
        ticketPrice: new Prisma.Decimal(data.ticketPrice),
        seatsAvailable: data.seatsAvailable,
      },
    });
    return mapEvent(row);
  }

  async findById(id: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? mapEvent(row) : null;
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findFirst({
      where: { eventCode: { equals: eventCode, mode: 'insensitive' } },
    });
    return row ? mapEvent(row) : null;
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
    return rows.map(mapEvent);
  }

  async findAll(): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      orderBy: { dateTime: 'asc' },
    });
    return rows.map(mapEvent);
  }

  async search(filters: EventSearchFilters, now: Date): Promise<EventRecord[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = { equals: filters.category, mode: 'insensitive' };
    }

    const dateFilter: Prisma.DateTimeFilter = {};
    if (filters.startDate) {
      dateFilter.gte = filters.startDate;
    } else if (!filters.includePast) {
      dateFilter.gt = now;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) {
      priceFilter.gte = new Prisma.Decimal(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = new Prisma.Decimal(filters.maxPrice);
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    const rows = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
    return rows.map(mapEvent);
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord | null> {
    const existing = await this.prisma.event.findUnique({ where: { id } });
    if (!existing) return null;

    const row = await this.prisma.event.update({
      where: { id },
      data: {
        eventCode: data.eventCode,
        name: data.name,
        venue: data.venue,
        category: data.category,
        dateTime: data.dateTime,
        ticketPrice:
          data.ticketPrice !== undefined
            ? new Prisma.Decimal(data.ticketPrice)
            : undefined,
        seatsAvailable: data.seatsAvailable,
      },
    });
    return mapEvent(row);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.event.deleteMany({ where: { id } });
    return result.count > 0;
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const existing = await this.prisma.event.findUnique({ where: { id } });
    if (!existing) return null;

    const row = await this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
    return mapEvent(row);
  }
}
