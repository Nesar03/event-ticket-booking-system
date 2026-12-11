import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkX, RefreshCw } from 'lucide-react';
import { bookingService } from '../services/bookingService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { BookingCard } from '../components/bookings/BookingCard.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';

export default function MyBookings() {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [targetBooking, setTargetBooking] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load your bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    if (filter === 'ALL') return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancelling(true);
    try {
      const result = await bookingService.cancelBooking(targetBooking.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === targetBooking.id ? result.booking : item))
      );
      showToast(
        `Booking cancelled. ${targetBooking.tickets} seat(s) restored to the event.`,
        'success'
      );
      setTargetBooking(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to cancel booking'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your confirmed tickets and cancellation history.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start">
          {['ALL', 'CONFIRMED', 'CANCELLED'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-3"
            >
              <div className="h-5 w-28 rounded-full bg-slate-200" />
              <div className="h-6 w-1/2 rounded bg-slate-200" />
              <div className="h-4 w-1/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadBookings}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={BookmarkX}
          title="No bookings found"
          description={
            filter === 'ALL'
              ? "You haven't booked any event tickets yet. Explore upcoming events to reserve seats."
              : `You have no ${filter.toLowerCase()} bookings.`
          }
          action={
            <Link
              to="/"
              className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onRequestCancel={setTargetBooking}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetBooking)}
        title="Cancel Booking?"
        description={
          targetBooking
            ? `Are you sure you want to cancel ${targetBooking.tickets} ticket(s) for "${
                targetBooking.event?.name || 'this event'
              }"? The seats will be returned to available inventory.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setTargetBooking(null)}
      />
    </div>
  );
}
