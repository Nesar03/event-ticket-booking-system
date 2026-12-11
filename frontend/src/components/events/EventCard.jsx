import { Link } from 'react-router-dom';
import { Calendar, MapPin, Armchair, ArrowRight } from 'lucide-react';
import { formatEventDateTime, formatINR, isEventInPast } from '../../utils/formatters.js';

export function EventCard({ event }) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventInPast(event.dateTime);
  const lowSeats = !soldOut && event.seatsAvailable <= 5;

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2">
          {event.name}
        </h3>

        <dl className="mt-4 space-y-2.5 text-sm text-slate-600">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
            <dd className="line-clamp-1">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Armchair className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>
              {soldOut ? (
                <span className="font-semibold text-rose-600">Sold Out</span>
              ) : lowSeats ? (
                <span className="font-semibold text-amber-600">
                  Only {event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} left
                </span>
              ) : (
                <span className="font-medium text-emerald-700">
                  {event.seatsAvailable} seats available
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
        <div>
          <p className="text-xs text-slate-400">Ticket Price</p>
          <p className="text-xl font-bold text-slate-900">{formatINR(event.ticketPrice)}</p>
        </div>

        <Link
          to={`/events/${event.id}`}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
            soldOut || started
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
          }`}
        >
          {soldOut ? 'View Details' : started ? 'Event Started' : 'Book Tickets'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
