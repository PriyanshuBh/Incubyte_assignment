import { NextFunction, Request, Response, Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import { EventService } from '../services/event.service';
import { BookingService } from '../services/booking.service';

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
): Router {
  const router = Router();

  router.get('/search', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const events = await eventService.searchEvents(req.query as Record<string, unknown>);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = await eventService.listUpcomingEvents(includePast);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await eventService.createEvent(req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
    try {
      const updated = await eventService.updateEvent(req.params.id, req.body);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
    try {
      await eventService.deleteEvent(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
      try {
        const updated = await eventService.addSeats(req.params.id, req.body);
        res.status(200).json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  router.post('/:id/book', async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
    try {
      const booking = await bookingService.bookTickets(
        req.user!.id,
        req.params.id,
        req.body,
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
