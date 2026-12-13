import { z } from 'zod';
import { BookingWithEvent } from '../domain/types';
import { IBookingRepository } from '../repositories/interfaces';
import { parseOrThrow } from '../utils/validate';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket count must be a whole number' })
    .int('Ticket count must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

/**
 * Enforces ticket booking rules, user booking history retrieval, and safe cancellations.
 */
export class BookingService {
  constructor(
    private readonly bookingRepo: IBookingRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    input: unknown,
  ): Promise<BookingWithEvent> {
    const data = parseOrThrow(bookTicketsSchema, input, 'Invalid ticket booking request');

    return this.bookingRepo.bookTicketsAtomically(
      userId,
      eventId,
      data.tickets,
      this.nowProvider(),
    );
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepo.findByUserId(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingWithEvent> {
    return this.bookingRepo.cancelBookingAtomically(
      bookingId,
      userId,
      this.nowProvider(),
    );
  }
}
