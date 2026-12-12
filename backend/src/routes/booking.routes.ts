import { NextFunction, Request, Response, Router } from 'express';
import { BookingService } from '../services/booking.service';

export function createBookingRouter(bookingService: BookingService): Router {
  const router = Router();

  router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookings = await bookingService.getUserBookings(req.user!.id);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
    try {
      const cancelled = await bookingService.cancelBooking(req.params.id, req.user!.id);
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
