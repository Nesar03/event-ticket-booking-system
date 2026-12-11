import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarX2, Sparkles, RefreshCw } from 'lucide-react';
import { eventService } from '../services/eventService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { EventCard } from '../components/events/EventCard.jsx';
import { EventFilters } from '../components/events/EventFilters.jsx';
import { EventGridSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function Home() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedFilters = useDebounce(filters, 300);

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((value) => String(value).trim() !== ''),
    [filters]
  );

  const fetchEvents = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const hasParams = Object.values(activeFilters).some((v) => String(v).trim() !== '');
      const data = hasParams
        ? await eventService.searchEvents(activeFilters)
        : await eventService.listUpcoming();
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load upcoming events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(debouncedFilters);
  }, [debouncedFilters, fetchEvents]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-7 sm:p-9 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Live Seat Inventory
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Discover Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-indigo-100 max-w-2xl">
              Browse conferences, concerts, comedy shows, and workshops with instant transactional seat reservation.
            </p>
          </div>
          {!loading && !error && (
            <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-xs text-center shrink-0">
              <p className="text-2xl font-bold">{events.length}</p>
              <p className="text-xs text-indigo-100">
                {events.length === 1 ? 'Upcoming Event' : 'Upcoming Events'}
              </p>
            </div>
          )}
        </div>
      </section>

      <EventFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {loading ? (
        <EventGridSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => fetchEvents(debouncedFilters)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title={hasActiveFilters ? 'No matching events found' : 'No upcoming events scheduled'}
          description={
            hasActiveFilters
              ? 'Try clearing or widening your search keywords, date range, or price filters.'
              : 'New events will appear here as soon as an administrator publishes them.'
          }
          action={
            hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Show All Upcoming Events
              </button>
            )
          }
        />
      ) : (
        <section aria-label="Upcoming events list">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
