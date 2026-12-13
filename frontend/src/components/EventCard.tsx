import { useState } from 'react';
import {
  Calendar,
  MapPin,
  Minus,
  Pencil,
  Plus,
  PlusCircle,
  Trash2,
  Users,
} from 'lucide-react';
import { EventItem } from '../types/api';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  index?: number;
  onBook: (eventId: string, tickets: number) => Promise<void>;
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'border-purple-600/35 bg-purple-500/15 text-purple-700',
  conference: 'border-sky-600/35 bg-sky-500/15 text-sky-700',
  sports: 'border-emerald-600/35 bg-emerald-500/15 text-emerald-700',
  theatre: 'border-amber-600/35 bg-amber-500/15 text-amber-700',
};

export function EventCard({
  event,
  isAdmin,
  index = 0,
  onBook,
  onEdit,
  onAddSeats,
  onDelete,
}: EventCardProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const bookingDisabled = hasStarted || isSoldOut || submitting;

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ??
    'border-[#0066FF]/30 bg-[#0066FF]/12 text-[#0066FF]';

  const seatGaugePercent = isSoldOut
    ? 0
    : Math.min(100, Math.max(8, Math.round((event.seatsAvailable / 200) * 100)));

  const subtotal = (Number(event.ticketPrice) * tickets).toFixed(2);

  const adjustTickets = (delta: number) => {
    setTickets((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (event.seatsAvailable > 0 && next > event.seatsAvailable) {
        return event.seatsAvailable;
      }
      return next;
    });
  };

  const handleBook = async () => {
    if (bookingDisabled) return;
    setSubmitting(true);
    try {
      await onBook(event.id, tickets);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article
      className="skeuo-card skeuo-card-interactive texture-grain animate-card-enter relative flex flex-col justify-between p-5"
      style={{ animationDelay: `${Math.min(index, 6) * 120}ms` }}
    >
      {/* Ticket side perforation notches */}
      <span
        aria-hidden="true"
        className="bg-notch border-seam pointer-events-none absolute top-[54%] -left-2.5 h-5 w-5 rounded-full border-r shadow-[inset_-2px_0_3px_rgba(26,26,26,0.14)]"
      />
      <span
        aria-hidden="true"
        className="bg-notch border-seam pointer-events-none absolute top-[54%] -right-2.5 h-5 w-5 rounded-full border-l shadow-[inset_2px_0_3px_rgba(26,26,26,0.14)]"
      />

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="skeuo-stamp rounded px-2.5 py-0.5 font-mono text-xs font-semibold">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-ink text-xl font-bold tracking-tight">
          {event.name}
        </h3>

        <div className="text-muted mt-3 space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="text-accent h-4 w-4 shrink-0" />
            <span className="text-ink font-medium">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="text-accent h-4 w-4 shrink-0" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <Users className="text-accent h-4 w-4 shrink-0" />
              <span
                className={
                  hasStarted
                    ? 'font-semibold text-amber-600'
                    : isSoldOut
                      ? 'font-semibold text-red-600'
                      : 'font-semibold text-emerald-600'
                }
              >
                {hasStarted
                  ? 'Event Started'
                  : isSoldOut
                    ? 'Sold Out'
                    : `${event.seatsAvailable} seats left`}
              </span>
            </div>
          </div>

          {/* Recessed Seat Availability Gauge */}
          <div
            aria-hidden="true"
            className="skeuo-recessed h-2 w-full overflow-hidden rounded-full p-[1px]"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hasStarted
                  ? 'bg-amber-500'
                  : isSoldOut
                    ? 'bg-red-500'
                    : 'bg-gradient-to-r from-[#0066FF] to-emerald-500'
              }`}
              style={{ width: `${seatGaugePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Perforated ticket stub divider */}
      <div className="border-seam mt-5 border-t-2 border-dashed pt-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-muted block text-[11px] font-medium tracking-wider uppercase">
              Ticket Price
            </span>
            <span className="text-ink font-mono text-xl font-bold">
              ₹{Number(event.ticketPrice).toFixed(2)}
            </span>
          </div>
          {!hasStarted && !isSoldOut && (
            <div className="text-right">
              <span className="text-muted block text-[11px] font-medium tracking-wider uppercase">
                Subtotal
              </span>
              <span className="text-accent font-mono text-sm font-bold">
                ₹{subtotal}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="skeuo-recessed flex items-center rounded-lg p-0.5">
            <button
              type="button"
              aria-label={`Decrease tickets for ${event.name}`}
              disabled={hasStarted || isSoldOut || tickets <= 1}
              onClick={() => adjustTickets(-1)}
              className="text-ink rounded-md p-2 transition hover:bg-black/10 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              min={1}
              max={Math.max(1, event.seatsAvailable)}
              value={tickets}
              aria-label={`Tickets for ${event.name}`}
              disabled={hasStarted || isSoldOut}
              onChange={(e) => setTickets(Math.max(1, Number(e.target.value) || 1))}
              className="text-ink w-12 bg-transparent py-1 text-center font-mono text-sm font-bold focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              aria-label={`Increase tickets for ${event.name}`}
              disabled={
                hasStarted || isSoldOut || tickets >= event.seatsAvailable
              }
              onClick={() => adjustTickets(1)}
              className="text-ink rounded-md p-2 transition hover:bg-black/10 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={bookingDisabled}
            onClick={handleBook}
            className="skeuo-btn-primary flex-1 px-4 py-2 text-sm"
          >
            {submitting ? 'Booking...' : 'Book'}
          </button>
        </div>

        {isAdmin && (
          <div className="border-seam mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="skeuo-btn-secondary inline-flex flex-1 items-center justify-center gap-1 px-2.5 py-1.5 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-600/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/25 active:translate-y-[1px]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-600/35 bg-red-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 active:translate-y-[1px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
