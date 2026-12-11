import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { eventService } from '../services/eventService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { EventForm } from '../components/admin/EventForm.jsx';

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await eventService.getEventById(id);
        if (active) setEvent(data);
      } catch (err) {
        if (active) setLoadError(getApiErrorMessage(err, 'Unable to load event'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const updated = await eventService.updateEvent(id, payload);
      showToast(`Updated event "${updated.name}"`, 'success');
      navigate('/admin');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to update event'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 animate-pulse space-y-4">
        <div className="h-7 w-48 rounded bg-slate-200" />
        <div className="h-12 w-full rounded bg-slate-100" />
        <div className="h-12 w-full rounded bg-slate-100" />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800">
        {loadError || 'Event not found'}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Edit Event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update details for <span className="font-mono font-semibold">{event.eventCode}</span>.
        </p>
      </div>

      <EventForm
        initialValues={event}
        submitLabel="Update Event"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
