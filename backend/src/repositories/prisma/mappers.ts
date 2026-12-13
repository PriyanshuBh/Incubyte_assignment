import { Booking, Event, User } from '@prisma/client';
import { BookingWithEvent, EventRecord, UserRecord } from '../../domain/types';

export function mapUser(row: User): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt,
  };
}

export function mapEvent(row: Event): EventRecord {
  return {
    id: row.id,
    eventCode: row.eventCode,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.dateTime,
    ticketPrice: Number(row.ticketPrice),
    seatsAvailable: row.seatsAvailable,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function mapBookingWithEvent(row: Booking & { event: Event }): BookingWithEvent {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    totalPrice: Number(row.totalPrice),
    bookedAt: row.bookedAt,
    status: row.status,
    event: mapEvent(row.event),
  };
}
