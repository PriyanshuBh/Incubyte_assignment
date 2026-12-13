import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CalendarX2,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { EventFormInput, EventItem } from '../types/api';
import { EventCard } from '../components/EventCard';
import { EventFormModal } from '../components/EventFormModal';
import { AddSeatsModal } from '../components/AddSeatsModal';

const QUICK_CATEGORIES = [
  { label: 'All Events', value: '' },
  { label: 'Concert', value: 'concert' },
  { label: 'Conference', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
];

export function EventsDashboardPage() {
  const { token, isAdmin } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Search filters
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Admin modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await apiClient.getEvents(token);
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const executeSearch = async (overrideCategory?: string) => {
    if (!token) return;
    const activeCategory = overrideCategory !== undefined ? overrideCategory : category;
    setLoading(true);
    setError(null);
    try {
      const hasAnyFilter = Boolean(
        name.trim() ||
          venue.trim() ||
          activeCategory ||
          startDate ||
          endDate ||
          minPrice ||
          maxPrice,
      );
      const list = hasAnyFilter
        ? await apiClient.searchEvents(token, {
            name: name.trim() || undefined,
            venue: venue.trim() || undefined,
            category: activeCategory || undefined,
            startDate: startDate ? new Date(startDate).toISOString() : undefined,
            endDate: endDate
              ? new Date(`${endDate}T23:59:59`).toISOString()
              : undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
          })
        : await apiClient.getEvents(token);
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    await executeSearch();
  };

  const handleCategoryChip = async (value: string) => {
    setCategory(value);
    await executeSearch(value);
  };

  const handleReset = () => {
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    void loadUpcoming();
  };

  const handleBook = async (eventId: string, tickets: number) => {
    if (!token) return;
    setError(null);
    setFeedback(null);
    try {
      const booking = await apiClient.bookTickets(token, eventId, tickets);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? { ...ev, seatsAvailable: booking.event.seatsAvailable }
            : ev,
        ),
      );
      setFeedback(
        `Booked ${booking.tickets} ticket(s) for ${booking.event.name} (Total: ₹${Number(
          booking.totalPrice,
        ).toFixed(2)}).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    }
  };

  const handleSaveEvent = async (payload: EventFormInput, existingId?: string) => {
    if (!token) return;
    setFeedback(null);
    if (existingId) {
      const updated = await apiClient.updateEvent(token, existingId, payload);
      setEvents((prev) => prev.map((ev) => (ev.id === existingId ? updated : ev)));
      setFeedback(`Updated event "${updated.name}".`);
    } else {
      const created = await apiClient.createEvent(token, payload);
      setEvents((prev) => [...prev, created]);
      setFeedback(`Created event "${created.name}".`);
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return;
    const updated = await apiClient.addSeats(token, eventId, seats);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
    setFeedback(`Added ${seats} seat(s) to ${updated.name}.`);
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!token) return;
    setError(null);
    try {
      await apiClient.deleteEvent(token, event.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id));
      setFeedback(`Deleted event "${event.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const totalSeatsLeft = events.reduce((acc, ev) => acc + ev.seatsAvailable, 0);
  const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">
            Box Office Listings
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Upcoming Events
          </h1>
          <p className="text-muted mt-1 text-sm">
            Browse live concerts, conferences, sports fixtures, and stage theatre.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
            className="skeuo-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        )}
      </div>

      {/* Interactive Box-Office Summary Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="skeuo-card texture-grain flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="skeuo-stamp text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="text-muted block text-xs font-medium">
                Active Listings
              </span>
              <span className="text-ink font-mono text-lg font-bold">
                {events.length} event{events.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-muted block text-xs font-medium">
              Open Seats
            </span>
            <span className="font-mono text-lg font-bold text-emerald-600">
              {totalSeatsLeft}
            </span>
          </div>
        </div>

        <div className="skeuo-card texture-grain flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="text-muted flex items-center gap-2 text-xs font-medium">
            <SlidersHorizontal className="text-accent h-4 w-4" />
            Quick Category Filter
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CATEGORIES.map((item) => {
              const active = category === item.value;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void handleCategoryChip(item.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active ? 'skeuo-btn-primary' : 'skeuo-btn-secondary text-muted'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {isAdmin && soldOutCount > 0 && (
            <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-red-600">
              {soldOutCount} sold out
            </span>
          )}
        </div>
      </div>

      {/* Skeuomorphic Search Console */}
      <form onSubmit={handleSearch} className="skeuo-card texture-grain mb-8 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="search-name"
              className="text-ink mb-1 block text-xs font-medium"
            >
              Event Name
            </label>
            <input
              id="search-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Search by event name..."
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="search-venue"
              className="text-ink mb-1 block text-xs font-medium"
            >
              Venue
            </label>
            <input
              id="search-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Filter by venue..."
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="search-category"
              className="text-ink mb-1 block text-xs font-medium"
            >
              Category
            </label>
            <select
              id="search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category filter"
              className="skeuo-input w-full px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="search-min-price"
                className="text-ink mb-1 block text-xs font-medium"
              >
                Min ₹
              </label>
              <input
                id="search-min-price"
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="skeuo-input w-full px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="search-max-price"
                className="text-ink mb-1 block text-xs font-medium"
              >
                Max ₹
              </label>
              <input
                id="search-max-price"
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="skeuo-input w-full px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="search-start-date"
              className="text-ink mb-1 block text-xs font-medium"
            >
              From Date
            </label>
            <input
              id="search-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="search-end-date"
              className="text-ink mb-1 block text-xs font-medium"
            >
              To Date
            </label>
            <input
              id="search-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="skeuo-btn-primary inline-flex flex-1 items-center justify-center gap-2 px-4 py-2 text-sm"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="skeuo-btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      {/* Floating Tactile Toast */}
      {feedback && (
        <div
          role="status"
          className="skeuo-card animate-card-enter text-ink fixed right-6 bottom-6 z-[500] flex max-w-md items-center gap-3 border-emerald-600/45 px-4 py-3 text-sm font-medium shadow-2xl"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="flex-1">{feedback}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="text-muted rounded p-1 hover:bg-black/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="skeuo-alert mb-6 rounded-lg px-4 py-3 text-sm font-medium"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeuo-card skeuo-skeleton h-72 rounded-lg" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="skeuo-card texture-grain flex flex-col items-center p-12 text-center">
          <div className="skeuo-stamp text-muted mb-4 flex h-14 w-14 items-center justify-center rounded-xl">
            <CalendarX2 className="h-7 w-7" />
          </div>
          <p className="text-ink text-lg font-bold">
            No matching upcoming events found
          </p>
          <p className="text-muted mt-1 max-w-md text-sm">
            Clear your search criteria or switch category filters to see all available
            box-office listings.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="skeuo-btn-secondary mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Show All Upcoming Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {events.map((ev, idx) => (
            <EventCard
              key={ev.id}
              event={ev}
              index={idx}
              isAdmin={isAdmin}
              onBook={handleBook}
              onEdit={(item) => {
                setEditingEvent(item);
                setFormOpen(true);
              }}
              onAddSeats={(item) => setSeatsEvent(item)}
              onDelete={handleDeleteEvent}
            />
          ))}
        </div>
      )}

      {formOpen && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSaveEvent}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </section>
  );
}
