import { useState } from 'react';
import { Armchair, X } from 'lucide-react';

export function AddSeatsModal({ event, loading = false, onConfirm, onClose }) {
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState('');

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(seats);
    if (!Number.isInteger(numeric) || numeric < 1) {
      setError('Enter a positive whole number of seats (at least 1)');
      return;
    }
    setError('');
    onConfirm(event.id, numeric);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <h2 id="add-seats-title" className="text-lg font-semibold text-slate-900">
                Add Available Seats
              </h2>
              <p className="text-xs text-slate-500">{event.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Current seats available:{' '}
            <strong className="text-slate-900">{event.seatsAvailable}</strong>
          </div>

          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-medium text-slate-700 mb-1.5">
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min="1"
              step="1"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? 'Updating...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
