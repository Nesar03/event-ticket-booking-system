import { Calendar, MapPin, Ticket, Clock, XCircle } from 'lucide-react';
import { formatEventDateTime, formatINR, isEventInPast } from '../../utils/formatters.js';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function BookingCard({ booking, onRequestCancel }) {
  const event = booking.event;
  const eventStarted = event ? isEventInPast(event.dateTime) : true;
  const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={booking.status} />
            {event?.eventCode && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-600">
                {event.eventCode}
              </span>
            )}
            <span className="text-xs text-slate-400">
              Booking ID: <span className="font-mono">{booking.id.slice(-8).toUpperCase()}</span>
            </span>
          </div>

          <h3 className="text-lg font-bold text-slate-900">
            {event ? event.name : 'Event Unavailable'}
          </h3>

          {event && (
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                {formatEventDateTime(event.dateTime)}
              </span>
            </div>
          )}
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-xs text-slate-500">Total Paid</p>
          <p className="text-2xl font-bold text-slate-900">{formatINR(booking.totalPrice)}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} ×{' '}
            {formatINR(booking.unitPriceAtBooking)}
          </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Ticket className="h-3.5 w-3.5 text-slate-400" />
            Quantity: <strong className="text-slate-700">{booking.tickets}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            Booked on {formatEventDateTime(booking.bookedAt)}
          </span>
        </div>

        {canCancel ? (
          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <XCircle className="h-4 w-4" />
            Cancel Booking
          </button>
        ) : booking.status === 'CONFIRMED' && eventStarted ? (
          <span className="text-xs font-medium text-slate-400">
            Cancellation closed (event started)
          </span>
        ) : null}
      </div>
    </article>
  );
}
