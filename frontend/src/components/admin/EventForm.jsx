import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { toDateTimeLocalValue } from '../../utils/formatters.js';

const CATEGORIES = [
  'Technology',
  'Music',
  'Workshop',
  'Comedy',
  'Sports',
  'Arts',
  'Business',
];

export function EventForm({
  initialValues,
  submitLabel = 'Save Event',
  submitting = false,
  serverError = '',
  onSubmit,
}) {
  const [form, setForm] = useState({
    eventCode: initialValues?.eventCode || '',
    name: initialValues?.name || '',
    venue: initialValues?.venue || '',
    category: initialValues?.category || 'Technology',
    dateTime: initialValues?.dateTime ? toDateTimeLocalValue(initialValues.dateTime) : '',
    ticketPrice: initialValues?.ticketPrice !== undefined ? String(initialValues.ticketPrice) : '',
    seatsAvailable:
      initialValues?.seatsAvailable !== undefined ? String(initialValues.seatsAvailable) : '',
  });
  const [errors, setErrors] = useState({});

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const validate = () => {
    const next = {};
    if (form.eventCode.trim().length < 2) next.eventCode = 'Event code is required (min 2 chars)';
    if (form.name.trim().length < 2) next.name = 'Event name is required (min 2 chars)';
    if (form.venue.trim().length < 2) next.venue = 'Venue is required (min 2 chars)';
    if (!form.category.trim()) next.category = 'Category is required';

    const parsedDate = new Date(form.dateTime);
    if (!form.dateTime || Number.isNaN(parsedDate.getTime())) {
      next.dateTime = 'Valid event date and time are required';
    }

    const price = Number(form.ticketPrice);
    if (!Number.isFinite(price) || price <= 0) {
      next.ticketPrice = 'Ticket price must be greater than 0';
    } else if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) {
      next.ticketPrice = 'Ticket price can have at most 2 decimal places';
    }

    const seats = Number(form.seatsAvailable);
    if (form.seatsAvailable === '' || !Number.isInteger(seats) || seats < 0) {
      next.seatsAvailable = 'Seats available must be a whole number (0 or more)';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      eventCode: form.eventCode.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
      {serverError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="event-code" className="block text-sm font-medium text-slate-700 mb-1.5">
              Event Code
            </label>
            <input
              id="event-code"
              type="text"
              value={form.eventCode}
              onChange={updateField('eventCode')}
              placeholder="e.g. TECH-2027-01"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.eventCode && <p className="mt-1 text-xs text-rose-600">{errors.eventCode}</p>}
          </div>

          <div>
            <label htmlFor="event-category" className="block text-sm font-medium text-slate-700 mb-1.5">
              Category
            </label>
            <select
              id="event-category"
              value={form.category}
              onChange={updateField('category')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="event-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            Event Name
          </label>
          <input
            id="event-name"
            type="text"
            value={form.name}
            onChange={updateField('name')}
            placeholder="e.g. Incubyte Software Craftsmanship Summit"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="event-venue" className="block text-sm font-medium text-slate-700 mb-1.5">
            Venue
          </label>
          <input
            id="event-venue"
            type="text"
            value={form.venue}
            onChange={updateField('venue')}
            placeholder="e.g. Bengaluru International Exhibition Centre"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label htmlFor="event-datetime" className="block text-sm font-medium text-slate-700 mb-1.5">
              Date &amp; Time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              value={form.dateTime}
              onChange={updateField('dateTime')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.dateTime && <p className="mt-1 text-xs text-rose-600">{errors.dateTime}</p>}
          </div>

          <div>
            <label htmlFor="event-price" className="block text-sm font-medium text-slate-700 mb-1.5">
              Ticket Price (₹ INR)
            </label>
            <input
              id="event-price"
              type="number"
              min="1"
              step="0.01"
              value={form.ticketPrice}
              onChange={updateField('ticketPrice')}
              placeholder="499"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.ticketPrice && (
              <p className="mt-1 text-xs text-rose-600">{errors.ticketPrice}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-seats" className="block text-sm font-medium text-slate-700 mb-1.5">
              Available Seats
            </label>
            <input
              id="event-seats"
              type="number"
              min="0"
              step="1"
              value={form.seatsAvailable}
              onChange={updateField('seatsAvailable')}
              placeholder="100"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.seatsAvailable && (
              <p className="mt-1 text-xs text-rose-600">{errors.seatsAvailable}</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Admin
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
