import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { EventItem } from '../types/api';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('20');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, Number(seats));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1A1A1A]/60 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="skeuo-card texture-grain animate-card-enter z-[300] w-full max-w-md p-6"
      >
        <div className="border-seam mb-4 flex items-center justify-between border-b border-dashed pb-3">
          <h2 className="text-ink text-lg font-bold">
            Add Seats — {event.name}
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

        <p className="text-muted mb-4 text-sm">
          Current seats available:{' '}
          <strong className="text-ink font-mono">{event.seatsAvailable}</strong>
        </p>

        {error && (
          <div className="skeuo-alert mb-4 rounded-lg px-4 py-2 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="additional-seats-input"
              className="text-ink mb-1.5 block text-xs font-medium"
            >
              Additional Seats
            </label>
            <input
              id="additional-seats-input"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="skeuo-input w-full px-3 py-2 font-mono text-sm"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="skeuo-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="skeuo-btn-primary px-4 py-2 text-sm"
            >
              {submitting ? 'Updating...' : 'Confirm Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
