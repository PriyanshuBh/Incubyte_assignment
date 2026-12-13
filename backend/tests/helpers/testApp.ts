import { createApp } from '../../src/app';
import { AuthService } from '../../src/services/auth.service';
import { EventService } from '../../src/services/event.service';
import { BookingService } from '../../src/services/booking.service';
import {
  InMemoryBookingRepository,
  InMemoryEventRepository,
  InMemoryUserRepository,
} from './inMemoryRepos';

export function createTestApp(nowProvider: () => Date = () => new Date()) {
  const userRepo = new InMemoryUserRepository();
  const eventRepo = new InMemoryEventRepository();
  const bookingRepo = new InMemoryBookingRepository(eventRepo);

  const authService = new AuthService(userRepo, 'test-jwt-secret-key', '1h');
  const eventService = new EventService(eventRepo, nowProvider);
  const bookingService = new BookingService(bookingRepo, nowProvider);

  const app = createApp({
    authService,
    eventService,
    bookingService,
    corsOrigin: '*',
  });

  return {
    app,
    userRepo,
    eventRepo,
    bookingRepo,
    authService,
    eventService,
    bookingService,
  };
}
