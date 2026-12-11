import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventService } from '../services/eventService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { EventForm } from '../components/admin/EventForm.jsx';

export default function CreateEvent() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const created = await eventService.createEvent(payload);
      showToast(`Created event "${created.name}"`, 'success');
      navigate('/admin');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to create event'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish a new event with a unique event code and initial seat inventory.
        </p>
      </div>

      <EventForm
        submitLabel="Create Event"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
