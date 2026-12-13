import crypto from 'crypto';
import {
  BookingRecord,
  BookingWithEvent,
  EventRecord,
  EventSearchFilters,
  UserRecord,
} from '../../src/domain/types';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../src/domain/errors';
import {
  CreateEventInput,
  CreateUserInput,
  IBookingRepository,
  IEventRepository,
  IUserRepository,
  UpdateEventInput,
} from '../../src/repositories/interfaces';

export class InMemoryUserRepository implements IUserRepository {
  public users: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: CreateUserInput): Promise<UserRecord> {
    const existing = await this.findByEmail(data.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }
    const user: UserRecord = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash: data.passwordHash,
      role: data.role ?? 'USER',
      createdAt: new Date(),
    };
    this.users.push(user);
    return { ...user };
  }
}

export class InMemoryEventRepository implements IEventRepository {
  public events: EventRecord[] = [];

  async create(data: CreateEventInput): Promise<EventRecord> {
    const duplicate = await this.findByCode(data.eventCode);
    if (duplicate) {
      throw new ConflictError(`Event code '${data.eventCode}' already exists`);
    }
    const now = new Date();
    const event: EventRecord = {
      id: crypto.randomUUID(),
      eventCode: data.eventCode,
      name: data.name,
      venue: data.venue,
      category: data.category,
      dateTime: data.dateTime,
      ticketPrice: data.ticketPrice,
      seatsAvailable: data.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(event);
    return { ...event };
  }

  async findById(id: string): Promise<EventRecord | null> {
    const found = this.events.find((e) => e.id === id);
    return found ? { ...found } : null;
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    const found = this.events.find(
      (e) => e.eventCode.toLowerCase() === eventCode.toLowerCase(),
    );
    return found ? { ...found } : null;
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    return this.events
      .filter((e) => e.dateTime.getTime() > now.getTime())
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime())
      .map((e) => ({ ...e }));
  }

  async findAll(): Promise<EventRecord[]> {
    return this.events
      .slice()
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime())
      .map((e) => ({ ...e }));
  }

  async search(filters: EventSearchFilters, now: Date): Promise<EventRecord[]> {
    return this.events
      .filter((e) => {
        if (!filters.includePast && !filters.startDate && e.dateTime.getTime() <= now.getTime()) {
          return false;
        }
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) {
          return false;
        }
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
          return false;
        }
        if (
          filters.category &&
          e.category.toLowerCase() !== filters.category.toLowerCase()
        ) {
          return false;
        }
        if (filters.startDate && e.dateTime.getTime() < filters.startDate.getTime()) {
          return false;
        }
        if (filters.endDate && e.dateTime.getTime() > filters.endDate.getTime()) {
          return false;
        }
        if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime())
      .map((e) => ({ ...e }));
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord | null> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;

    if (data.eventCode !== undefined) {
      const conflict = this.events.find(
        (e) =>
          e.id !== id && e.eventCode.toLowerCase() === data.eventCode!.toLowerCase(),
      );
      if (conflict) {
        throw new ConflictError(`Event code '${data.eventCode}' already exists`);
      }
    }

    const updated: EventRecord = {
      ...this.events[idx],
      ...data,
      updatedAt: new Date(),
    };
    this.events[idx] = updated;
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.events.splice(idx, 1);
    return true;
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.events[idx] = {
      ...this.events[idx],
      seatsAvailable: this.events[idx].seatsAvailable + seats,
      updatedAt: new Date(),
    };
    return { ...this.events[idx] };
  }
}

export class InMemoryBookingRepository implements IBookingRepository {
  public bookings: BookingRecord[] = [];

  constructor(private readonly eventRepo: InMemoryEventRepository) {}

  async bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent> {
    const event = this.eventRepo.events.find((e) => e.id === eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (event.dateTime.getTime() <= now.getTime()) {
      throw new BadRequestError('Cannot book tickets for a past event');
    }
    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Only ${event.seatsAvailable} seat(s) available for this event`,
      );
    }

    event.seatsAvailable -= tickets;
    event.updatedAt = new Date();

    const booking: BookingRecord = {
      id: crypto.randomUUID(),
      userId,
      eventId,
      tickets,
      totalPrice: Number((event.ticketPrice * tickets).toFixed(2)),
      bookedAt: new Date(now),
      status: 'confirmed',
    };
    this.bookings.push(booking);

    return {
      ...booking,
      event: { ...event },
    };
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .map((b) => {
        const event = this.eventRepo.events.find((e) => e.id === b.eventId)!;
        return {
          ...b,
          event: { ...event },
        };
      });
  }

  async cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<BookingWithEvent> {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }
    if (booking.status === 'cancelled') {
      throw new BadRequestError('Booking has already been cancelled');
    }

    const event = this.eventRepo.events.find((e) => e.id === booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }
    if (event.dateTime.getTime() <= now.getTime()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    booking.status = 'cancelled';
    event.seatsAvailable += booking.tickets;
    event.updatedAt = new Date();

    return {
      ...booking,
      event: { ...event },
    };
  }
}
