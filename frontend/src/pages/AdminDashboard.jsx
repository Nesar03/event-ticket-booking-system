import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Armchair, Calendar, Layers, Ticket } from 'lucide-react';
import { eventService } from '../services/eventService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { formatEventDateTime, formatINR, isEventInPast } from '../utils/formatters.js';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { AddSeatsModal } from '../components/admin/AddSeatsModal.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';

export default function AdminDashboard() {
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seatTarget, setSeatTarget] = useState(null);
  const [addingSeats, setAddingSeats] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventService.listUpcoming(true);
      setEvents(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load event inventory'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const stats = useMemo(() => {
    const upcoming = events.filter((e) => !isEventInPast(e.dateTime));
    const totalSeats = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const soldOut = upcoming.filter((e) => e.seatsAvailable === 0).length;
    return {
      totalEvents: events.length,
      upcomingCount: upcoming.length,
      totalSeats,
      soldOut,
    };
  }, [events]);

  const handleAddSeats = async (eventId, seats) => {
    setAddingSeats(true);
    try {
      const updated = await eventService.addSeats(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      showToast(`Added ${seats} seat(s) to ${updated.name}`, 'success');
      setSeatTarget(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add seats'), 'error');
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteEvent(deleteTarget.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      showToast(`Deleted event "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete event'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage event listings, pricing, and real-time seat inventory.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Inventory overview">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Events</span>
            <Layers className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalEvents}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Upcoming Events</span>
            <Calendar className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.upcomingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Available Seats</span>
            <Armchair className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Sold Out Upcoming</span>
            <Ticket className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.soldOut}</p>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 animate-pulse space-y-4">
          <div className="h-6 w-48 rounded bg-slate-200" />
          <div className="h-12 w-full rounded bg-slate-100" />
          <div className="h-12 w-full rounded bg-slate-100" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800">
          {error}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events created yet"
          description="Create your first event to start accepting ticket bookings."
          action={
            <Link
              to="/admin/events/new"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => {
                  const past = isEventInPast(event.dateTime);
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{event.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{event.eventCode}</span> • {event.venue}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          {event.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                        <div>{formatEventDateTime(event.dateTime)}</div>
                        {past && (
                          <span className="text-[11px] font-semibold text-amber-600">Past Event</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900 whitespace-nowrap">
                        {formatINR(event.ticketPrice)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            event.seatsAvailable === 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {event.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatTarget(event)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Armchair className="h-3.5 w-3.5 text-indigo-600" />
                            Add Seats
                          </button>
                          <Link
                            to={`/admin/events/${event.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddSeatsModal
        event={seatTarget}
        loading={addingSeats}
        onConfirm={handleAddSeats}
        onClose={() => !addingSeats && setSeatTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.eventCode})? Events with confirmed bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={handleDeleteEvent}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
