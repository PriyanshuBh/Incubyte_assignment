import { z } from 'zod';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../domain/errors';
import { EventRecord, EventSearchFilters } from '../domain/types';
import { IEventRepository } from '../repositories/interfaces';
import { parseOrThrow } from '../utils/validate';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required'),
  name: z.string().trim().min(2, 'Event name is required'),
  venue: z.string().trim().min(2, 'Venue is required'),
  category: z.string().trim().min(2, 'Category is required'),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid event dateTime is required' }),
  ticketPrice: z.number().finite().min(0, 'Ticket price must be non-negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available must be non-negative'),
});

const updateEventSchema = createEventSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  'At least one field must be provided to update',
);

const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

/**
 * Coordinates event creation, validation, search, and inventory updates.
 */
export class EventService {
  constructor(
    private readonly eventRepo: IEventRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async createEvent(input: unknown): Promise<EventRecord> {
    const data = parseOrThrow(createEventSchema, input, 'Invalid event payload');

    const existing = await this.eventRepo.findByCode(data.eventCode);
    if (existing) {
      throw new ConflictError(`Event code '${data.eventCode}' already exists`);
    }

    return this.eventRepo.create(data);
  }

  async listUpcomingEvents(includePast = false): Promise<EventRecord[]> {
    if (includePast) {
      return this.eventRepo.findAll();
    }
    return this.eventRepo.findUpcoming(this.nowProvider());
  }

  async searchEvents(rawQuery: Record<string, unknown>): Promise<EventRecord[]> {
    const filters: EventSearchFilters = {};

    if (typeof rawQuery.name === 'string' && rawQuery.name.trim()) {
      filters.name = rawQuery.name.trim();
    }
    if (typeof rawQuery.venue === 'string' && rawQuery.venue.trim()) {
      filters.venue = rawQuery.venue.trim();
    }
    if (typeof rawQuery.category === 'string' && rawQuery.category.trim()) {
      filters.category = rawQuery.category.trim();
    }
    if (typeof rawQuery.startDate === 'string' && rawQuery.startDate.trim()) {
      const start = new Date(rawQuery.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new BadRequestError('Invalid startDate parameter');
      }
      filters.startDate = start;
    }
    if (typeof rawQuery.endDate === 'string' && rawQuery.endDate.trim()) {
      const end = new Date(rawQuery.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new BadRequestError('Invalid endDate parameter');
      }
      filters.endDate = end;
    }
    if (rawQuery.minPrice !== undefined && rawQuery.minPrice !== '') {
      const min = Number(rawQuery.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new BadRequestError('Invalid minPrice parameter');
      }
      filters.minPrice = min;
    }
    if (rawQuery.maxPrice !== undefined && rawQuery.maxPrice !== '') {
      const max = Number(rawQuery.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new BadRequestError('Invalid maxPrice parameter');
      }
      filters.maxPrice = max;
    }
    if (rawQuery.includePast === 'true') {
      filters.includePast = true;
    }

    return this.eventRepo.search(filters, this.nowProvider());
  }

  async updateEvent(id: string, input: unknown): Promise<EventRecord> {
    const data = parseOrThrow(updateEventSchema, input, 'Invalid update payload');

    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (data.eventCode) {
      const byCode = await this.eventRepo.findByCode(data.eventCode);
      if (byCode && byCode.id !== id) {
        throw new ConflictError(`Event code '${data.eventCode}' already exists`);
      }
    }

    const updated = await this.eventRepo.update(id, data);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const deleted = await this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  async addSeats(id: string, input: unknown): Promise<EventRecord> {
    const data = parseOrThrow(addSeatsSchema, input, 'Invalid seat count');

    const updated = await this.eventRepo.addSeats(id, data.seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }
}
