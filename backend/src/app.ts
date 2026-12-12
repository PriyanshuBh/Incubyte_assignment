import express from 'express';
import cors from 'cors';
import { AuthService } from './services/auth.service';
import { EventService } from './services/event.service';
import { BookingService } from './services/booking.service';
import { createAuthRouter } from './routes/auth.routes';
import { createEventRouter } from './routes/event.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createAuthMiddleware } from './middleware/auth.middleware';
import { errorHandler } from './middleware/error.middleware';

export interface AppDependencies {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  corsOrigin: string;
}

/**
 * Builds the Express application with injected services for testability and clean separation.
 */
export function createApp(deps: AppDependencies) {
  const app = express();
  app.use(cors({ origin: deps.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(deps.authService));

  const authenticate = createAuthMiddleware(deps.authService);
  app.use('/api/events', authenticate, createEventRouter(deps.eventService, deps.bookingService));
  app.use('/api/bookings', authenticate, createBookingRouter(deps.bookingService));

  app.use(errorHandler);

  return app;
}
