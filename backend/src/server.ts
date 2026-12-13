import { loadEnv } from './config/env';
import { prisma } from './config/prisma';
import { createApp } from './app';
import { PrismaUserRepository } from './repositories/prisma/prismaUser.repository';
import { PrismaEventRepository } from './repositories/prisma/prismaEvent.repository';
import { PrismaBookingRepository } from './repositories/prisma/prismaBooking.repository';
import { AuthService } from './services/auth.service';
import { EventService } from './services/event.service';
import { BookingService } from './services/booking.service';

const env = loadEnv();

const userRepo = new PrismaUserRepository(prisma);
const eventRepo = new PrismaEventRepository(prisma);
const bookingRepo = new PrismaBookingRepository(prisma);

const authService = new AuthService(userRepo, env.jwtSecret, env.jwtExpiresIn);
const eventService = new EventService(eventRepo);
const bookingService = new BookingService(bookingRepo);

const app = createApp({
  authService,
  eventService,
  bookingService,
  corsOrigin: env.corsOrigin,
});

app.listen(env.port, () => {
  console.log(`Event Ticket Booking API running on http://localhost:${env.port}`);
});
