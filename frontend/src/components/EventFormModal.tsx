import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { EventFormInput, EventItem } from '../types/api';

interface EventFormModalProps {
  initialEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventFormInput, existingId?: string) => Promise<void>;
}

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) {
    const nextWeek = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    return nextWeek.toISOString().slice(0, 16);
  }
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function EventFormModal({
  initialEvent,
  onClose,
  onSubmit,
}: EventFormModalProps) {
  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(() =>
    toLocalDateTimeInput(initialEvent?.dateTime),
  );
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : '499',
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : '100',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await onSubmit(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category: category.trim(),
          dateTime: new Date(dateTime).toISOString(),
          ticketPrice: Number(ticketPrice),
          seatsAvailable: Number(seatsAvailable),
        },
        initialEvent?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save event');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1A1A1A]/60 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="skeuo-card texture-grain animate-card-enter z-[300] w-full max-w-lg p-6"
      >
        <div className="border-seam mb-5 flex items-center justify-between border-b border-dashed pb-3">
          <h2 className="text-ink text-xl font-bold">
            {initialEvent ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="skeuo-btn-secondary text-muted p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="skeuo-alert mb-4 rounded-lg px-4 py-2.5 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-ink mb-1 block text-xs font-medium">
                Event Code
              </label>
              <input
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="CON-2027-10"
                className="skeuo-input w-full px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-ink mb-1 block text-xs font-medium">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="skeuo-input w-full px-3 py-2 text-sm"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-ink mb-1 block text-xs font-medium">
              Event Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Indie Acoustic Night"
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-ink mb-1 block text-xs font-medium">
              Venue
            </label>
            <input
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Grand Arena, Pune"
              className="skeuo-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="text-ink mb-1 block text-xs font-medium">
                Date & Time
              </label>
              <input
                required
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="skeuo-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-ink mb-1 block text-xs font-medium">
                Ticket Price (₹)
              </label>
              <input
                required
                type="number"
                min={0}
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="skeuo-input w-full px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-ink mb-1 block text-xs font-medium">
                Seats Available
              </label>
              <input
                required
                type="number"
                min={0}
                step={1}
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="skeuo-input w-full px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="skeuo-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="skeuo-btn-primary px-5 py-2 text-sm"
            >
              {saving ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
