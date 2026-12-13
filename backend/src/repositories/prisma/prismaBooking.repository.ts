import { Prisma, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors';
import { BookingWithEvent } from '../../domain/types';
import { IBookingRepository } from '../interfaces';
import { mapBookingWithEvent } from './mappers';

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      // Atomic conditional decrement prevents overselling under concurrent requests.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (updated.count === 0) {
        if (event.dateTime.getTime() <= now.getTime()) {
          throw new BadRequestError('Cannot book tickets for a past event');
        }
        throw new BadRequestError(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
        );
      }

      const totalPrice = new Prisma.Decimal(Number(event.ticketPrice) * tickets);
      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          bookedAt: now,
          status: 'confirmed',
        },
        include: { event: true },
      });

      return mapBookingWithEvent(booking);
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map(mapBookingWithEvent);
  }

  async cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }
      if (booking.status === 'cancelled') {
        throw new BadRequestError('Booking has already been cancelled');
      }
      if (booking.event.dateTime.getTime() <= now.getTime()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      // Guard status='confirmed' inside transaction to avoid double-refunds on concurrent cancels.
      const transition = await tx.booking.updateMany({
        where: { id: bookingId, status: 'confirmed' },
        data: { status: 'cancelled' },
      });

      if (transition.count === 0) {
        throw new BadRequestError('Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      const updated = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      return mapBookingWithEvent(updated);
    });
  }
}
