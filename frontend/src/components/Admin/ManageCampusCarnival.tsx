import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CalendarDays,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2
} from 'lucide-react';
import { campusCarnivalAPI } from '../../lib/api';

interface CampusEvent {
  id: string;
  title: string;
  category: string;
  venue: string;
  description: string;
  startTime: string;
  endTime?: string;
  organizer?: string;
  targetAudience?: string;
  aiSummary?: string;
  displayStatus: 'Today' | 'Tomorrow' | 'This Week' | 'Upcoming';
  isActive: boolean;
  updatedAt: string;
}

interface CampusEventsResponse {
  success: boolean;
  data: CampusEvent[];
}

interface EventFormState {
  title: string;
  category: string;
  venue: string;
  description: string;
  startTime: string;
  endTime: string;
  organizer: string;
  targetAudience: string;
  isActive: boolean;
}

const emptyForm: EventFormState = {
  title: '',
  category: '',
  venue: '',
  description: '',
  startTime: '',
  endTime: '',
  organizer: '',
  targetAudience: '',
  isActive: true
};

const formatDateTime = (value?: string) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDateTimeLocal = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
};

export default function ManageCampusCarnival() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [summarizingId, setSummarizingId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [formState, setFormState] = useState<EventFormState>(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await campusCarnivalAPI.getAll(true);
      const payload = response.data as CampusEventsResponse;
      setEvents(payload.data || []);
      setError('');
    } catch (fetchError: any) {
      console.error('Error fetching campus carnival events:', fetchError);
      setError(fetchError.response?.data?.message || 'Unable to load campus carnival events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const stats = useMemo(() => ({
    total: events.length,
    active: events.filter((event) => event.isActive).length,
    withSummary: events.filter((event) => event.aiSummary).length
  }), [events]);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = event.target;
    const checked = 'checked' in event.target ? event.target.checked : false;

    setFormState((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const resetForm = () => {
    setFormState(emptyForm);
    setEditingEventId(null);
  };

  const startEdit = (event: CampusEvent) => {
    setEditingEventId(event.id);
    setFormState({
      title: event.title,
      category: event.category,
      venue: event.venue,
      description: event.description,
      startTime: formatDateTimeLocal(event.startTime),
      endTime: formatDateTimeLocal(event.endTime),
      organizer: event.organizer || '',
      targetAudience: event.targetAudience || '',
      isActive: event.isActive
    });
    setError('');
    setSuccess('');
  };

  const buildPayload = () => ({
    title: formState.title.trim(),
    category: formState.category.trim(),
    venue: formState.venue.trim(),
    description: formState.description.trim(),
    startTime: formState.startTime,
    endTime: formState.endTime || undefined,
    organizer: formState.organizer.trim(),
    targetAudience: formState.targetAudience.trim(),
    isActive: formState.isActive
  });

  const handleSubmit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = buildPayload();
      if (editingEventId) {
        await campusCarnivalAPI.update(editingEventId, payload);
        setSuccess('Campus carnival event updated successfully.');
      } else {
        await campusCarnivalAPI.create(payload);
        setSuccess('Campus carnival event published to the student portal.');
      }

      resetForm();
      await fetchEvents();
    } catch (submitError: any) {
      console.error('Error saving campus carnival event:', submitError);
      setError(submitError.response?.data?.message || 'Failed to save campus carnival event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Delete this campus carnival event from the student portal feed?');
    if (!confirmed) return;

    try {
      await campusCarnivalAPI.delete(id);
      if (editingEventId === id) {
        resetForm();
      }
      setSuccess('Campus carnival event deleted successfully.');
      await fetchEvents();
    } catch (deleteError: any) {
      console.error('Error deleting campus carnival event:', deleteError);
      setError(deleteError.response?.data?.message || 'Failed to delete campus carnival event.');
    }
  };

  const handleGenerateSummary = async (id: string) => {
    try {
      setSummarizingId(id);
      setError('');
      setSuccess('');
      await campusCarnivalAPI.generateSummary(id);
      setSuccess('AI summary generated for the selected campus carnival event.');
      await fetchEvents();
    } catch (summaryError: any) {
      console.error('Error generating AI summary:', summaryError);
      setError(summaryError.response?.data?.message || 'Failed to generate AI summary.');
    } finally {
      setSummarizingId(null);
    }
  };

  return (
    <section className="space-y-6 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Manage Campus Carnival</h2>
          <p className="mt-1 text-sm text-gray-600">
            Create daily upcoming events for students and generate AI summaries that appear in the Campus Carnival student portal.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <div className="rounded-lg bg-orange-50 px-4 py-2 text-orange-800">Total: <span className="font-semibold">{stats.total}</span></div>
          <div className="rounded-lg bg-emerald-50 px-4 py-2 text-emerald-800">Active: <span className="font-semibold">{stats.active}</span></div>
          <div className="rounded-lg bg-violet-50 px-4 py-2 text-violet-800">AI summarized: <span className="font-semibold">{stats.withSummary}</span></div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.05fr_1.4fr]">
        <div className="rounded-2xl border border-gray-100 bg-orange-50/40 p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {editingEventId ? 'Edit Campus Event' : 'Publish Campus Event'}
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                These events feed the student Campus Carnival screen directly.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Reset
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Event title</span>
              <input name="title" value={formState.title} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
            </label>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Category</span>
                <input name="category" value={formState.category} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Venue</span>
                <input name="venue" value={formState.venue} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Event description</span>
              <textarea name="description" value={formState.description} onChange={handleChange} rows={4} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
            </label>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Start time</span>
                <input type="datetime-local" name="startTime" value={formState.startTime} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">End time</span>
                <input type="datetime-local" name="endTime" value={formState.endTime} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Organizer</span>
                <input name="organizer" value={formState.organizer} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Target audience</span>
                <input name="targetAudience" value={formState.targetAudience} onChange={handleChange} placeholder="All students, Final years, Clubs" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              </label>
            </div>

            <label className="flex items-center gap-3 rounded-lg bg-white px-4 py-3">
              <input type="checkbox" name="isActive" checked={formState.isActive} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500" />
              <span className="text-sm text-gray-700">Show this event in the student portal</span>
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button type="submit" disabled={submitting} className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
                {editingEventId ? <Save className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                {submitting ? 'Saving...' : editingEventId ? 'Update event' : 'Publish event'}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Campus Carnival Live Feed</h3>
              <p className="mt-1 text-sm text-gray-600">Admin updates here flow into the student Campus Carnival page.</p>
            </div>
            <CalendarDays className="h-5 w-5 text-orange-500" />
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-orange-500" />
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
              <CalendarDays className="mx-auto mb-3 h-10 w-10 text-gray-400" />
              <h4 className="text-lg font-medium text-gray-900">No campus events yet</h4>
              <p className="mt-1 text-sm text-gray-600">Publish your first event to start the student carnival feed.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <article key={event.id} className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-orange-50/40 p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">{event.displayStatus}</span>
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{event.category}</span>
                        {!event.isActive && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Hidden from students</span>
                        )}
                      </div>
                      <h4 className="text-lg font-semibold text-gray-900">{event.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-gray-700">{event.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleGenerateSummary(event.id)} disabled={summarizingId === event.id} className="inline-flex items-center rounded-lg border border-violet-200 px-3 py-2 text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:opacity-50">
                        <Sparkles className="mr-2 h-4 w-4" />
                        {summarizingId === event.id ? 'Generating...' : 'AI Summary'}
                      </button>
                      <button type="button" onClick={() => startEdit(event)} className="inline-flex items-center rounded-lg border border-orange-200 px-3 py-2 text-sm font-medium text-orange-700 hover:bg-orange-50">
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(event.id)} className="inline-flex items-center rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-white p-4">
                      <p className="flex items-center text-sm font-medium text-gray-900">
                        <Clock3 className="mr-2 h-4 w-4 text-orange-500" />
                        Schedule
                      </p>
                      <p className="mt-1 text-sm text-gray-700">Start: {formatDateTime(event.startTime)}</p>
                      <p className="mt-1 text-sm text-gray-700">End: {formatDateTime(event.endTime)}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="flex items-center text-sm font-medium text-gray-900">
                        <MapPin className="mr-2 h-4 w-4 text-orange-500" />
                        Venue and audience
                      </p>
                      <p className="mt-1 text-sm text-gray-700">{event.venue}</p>
                      <p className="mt-1 text-sm text-gray-700">{event.targetAudience || 'Open to all students'}</p>
                    </div>
                  </div>

                  {event.aiSummary && (
                    <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50 p-4">
                      <p className="flex items-center text-sm font-medium text-violet-900">
                        <Sparkles className="mr-2 h-4 w-4" />
                        AI Event Summary
                      </p>
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-violet-900">{event.aiSummary}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
