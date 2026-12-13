import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { BookingItem } from '../types/api';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await apiClient.getMyBookings(token);
      setBookings(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    if (!token) return;
    setCancellingId(bookingId);
    setError(null);
    try {
      const updated = await apiClient.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancellingId(null);
    }
  };

  const visibleBookings = bookings.filter((b) =>
    filter === 'all' ? true : b.status === filter,
  );

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">
            Ticket Passbook
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            My Bookings
          </h1>
          <p className="text-muted mt-1 text-sm">
            Review your ticket stubs or cancel upcoming reservations before doors open.
          </p>
        </div>

        <div className="skeuo-recessed flex items-center gap-1 rounded-lg p-1">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filter === tab ? 'skeuo-btn-primary' : 'text-muted hover:text-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="skeuo-alert mb-6 rounded-lg px-4 py-3 text-sm font-medium"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="skeuo-card skeuo-skeleton h-36 rounded-lg" />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="skeuo-card texture-grain flex flex-col items-center p-12 text-center">
          <div className="skeuo-stamp text-muted mb-4 flex h-14 w-14 items-center justify-center rounded-xl">
            <Ticket className="h-7 w-7" />
          </div>
          <p className="text-ink text-lg font-bold">
            {bookings.length === 0
              ? "You haven't booked any tickets yet."
              : `No ${filter} bookings found.`}
          </p>
          <p className="text-muted mt-1 text-sm">
            Browse upcoming events to reserve seats for your next show.
          </p>
          <Link
            to="/"
            className="skeuo-btn-primary mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            Browse Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking, idx) => {
            const eventStarted =
              new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="skeuo-card texture-grain animate-card-enter flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                style={{ animationDelay: `${Math.min(idx, 6) * 120}ms` }}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="skeuo-stamp rounded px-2.5 py-0.5 font-mono text-xs font-semibold">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-600/35 bg-emerald-500/15 text-emerald-700'
                          : 'border-slate-500/30 bg-slate-500/15 text-muted'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-ink text-xl font-bold">
                    {booking.event.name}
                  </h2>

                  <div className="text-muted flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="text-accent h-4 w-4" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="text-accent h-4 w-4" />
                      {new Date(booking.event.dateTime).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-muted text-xs">
                    Booked on {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                </div>

                <div className="border-seam flex flex-col items-start gap-3 border-t-2 border-dashed pt-3 sm:items-end sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-6">
                  <div className="text-left sm:text-right">
                    <p className="text-muted text-sm font-medium">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-ink font-mono text-2xl font-bold">
                      ₹{Number(booking.totalPrice).toFixed(2)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-lg border border-red-600/35 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 active:translate-y-[1px] disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
