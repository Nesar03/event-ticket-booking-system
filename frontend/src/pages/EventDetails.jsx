import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Armchair,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { eventService } from '../services/eventService.js';
import { bookingService } from '../services/bookingService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { formatEventDateTime, formatINR, isEventInPast } from '../utils/formatters.js';

export default function EventDetails() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventService.getEventById(id);
      setEvent(data);
      setTickets((prev) => (data.seatsAvailable > 0 ? Math.min(prev, data.seatsAvailable) : 1));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load event details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 animate-pulse space-y-4">
        <div className="h-5 w-32 rounded bg-slate-200" />
        <div className="h-8 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-1/2 rounded bg-slate-100" />
        <div className="h-40 rounded-xl bg-slate-100 mt-6" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-base font-semibold text-rose-800">{error || 'Event not found'}</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const soldOut = event.seatsAvailable <= 0;
  const started = isEventInPast(event.dateTime);
  const bookingDisabled = soldOut || started || submitting;
  const totalPrice = event.ticketPrice * (Number.isInteger(tickets) && tickets > 0 ? tickets : 0);

  const handleQuantityChange = (nextQty) => {
    setBookingError('');
    if (nextQty === '') {
      setTickets('');
      return;
    }
    const parsed = Number(nextQty);
    if (!Number.isInteger(parsed)) return;
    setTickets(Math.max(1, Math.min(parsed, Math.max(1, event.seatsAvailable))));
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setBookingError('');

    const qty = Number(tickets);
    if (!Number.isInteger(qty) || qty < 1) {
      setBookingError('Please select at least 1 whole ticket');
      return;
    }

    setSubmitting(true);
    try {
      const result = await bookingService.bookTickets(event.id, qty);
      setEvent(result.event);
      setConfirmedBooking(result.booking);
      setTickets(result.event.seatsAvailable > 0 ? 1 : 0);
      showToast(`Confirmed ${result.booking.tickets} ticket(s) for ${event.name}!`, 'success');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Booking failed');
      setBookingError(msg);
      showToast(msg, 'error');
      await loadEvent();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      {confirmedBooking && (
        <section
          aria-label="Booking confirmation"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="text-lg font-bold text-emerald-900">Booking Confirmed!</h2>
              <p className="mt-1 text-sm text-emerald-800">
                Your tickets for <strong>{event.name}</strong> are reserved.
              </p>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-white/80 p-4 text-sm border border-emerald-200/70">
                <div>
                  <p className="text-xs text-slate-500">Booking ID</p>
                  <p className="font-mono font-semibold text-slate-900">
                    {confirmedBooking.id.slice(-8).toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tickets</p>
                  <p className="font-semibold text-slate-900">{confirmedBooking.tickets}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Price</p>
                  <p className="font-semibold text-slate-900">
                    {formatINR(confirmedBooking.unitPriceAtBooking)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Paid</p>
                  <p className="font-bold text-emerald-700">
                    {formatINR(confirmedBooking.totalPrice)}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/my-bookings"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  View My Bookings
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {event.category}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-mono text-slate-600">
              Code: {event.eventCode}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{event.name}</h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <Calendar className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Date &amp; Time</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatEventDateTime(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <MapPin className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Venue</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <Ticket className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Price per Ticket</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatINR(event.ticketPrice)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <Armchair className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Availability</p>
                <p
                  className={`mt-0.5 text-sm font-semibold ${
                    soldOut ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {soldOut ? 'Sold Out (0 seats left)' : `${event.seatsAvailable} seats available`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Protected by atomic MongoDB transactions. Seats are guaranteed once confirmed and can be cancelled any time before the event starts.
            </span>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs h-fit">
          <h2 className="text-lg font-bold text-slate-900">Reserve Tickets</h2>

          {bookingError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {bookingError}
            </div>
          )}

          {started ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
              This event has already started. Ticket booking is closed.
            </div>
          ) : soldOut ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
              This event is currently sold out.
            </div>
          ) : (
            <form onSubmit={handleBook} className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="ticket-quantity"
                  className="block text-sm font-medium text-slate-700 mb-2"
                >
                  Number of Tickets
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(Math.max(1, Number(tickets || 1) - 1))}
                    disabled={Number(tickets) <= 1 || submitting}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Decrease tickets"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="ticket-quantity"
                    type="number"
                    min="1"
                    max={event.seatsAvailable}
                    step="1"
                    value={tickets}
                    onChange={(e) => handleQuantityChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleQuantityChange(Math.min(event.seatsAvailable, Number(tickets || 0) + 1))
                    }
                    disabled={Number(tickets) >= event.seatsAvailable || submitting}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    aria-label="Increase tickets"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 space-y-2 border border-slate-100">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Price per ticket</span>
                  <span>{formatINR(event.ticketPrice)}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Quantity</span>
                  <span>× {tickets || 0}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">Total Price</span>
                  <span className="text-xl font-bold text-indigo-600" data-testid="total-price">
                    {formatINR(totalPrice)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={bookingDisabled}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Confirming Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
