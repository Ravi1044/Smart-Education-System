import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  MapPin,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  Users
} from 'lucide-react';
import { campusCarnivalAPI } from '../../lib/api';

type EventStatus = 'Today' | 'Tomorrow' | 'This Week' | 'Upcoming';

interface CarnivalEvent {
  id: string;
  title: string;
  category: string;
  venue: string;
  description: string;
  startTime: string;
  endTime?: string;
  displayStatus: EventStatus;
  aiSummary?: string;
  targetAudience?: string;
}

interface CampusEventsResponse {
  success: boolean;
  data: CarnivalEvent[];
}

const quickHighlights = [
  'Daily upcoming event tracking for students',
  'Live admin-updated venue and timing overview',
  'Club, cultural, and career-focused carnival activities',
  'AI summaries for each featured event'
];

const statusStyles: Record<EventStatus, string> = {
  Today: 'bg-emerald-100 text-emerald-700',
  Tomorrow: 'bg-amber-100 text-amber-700',
  'This Week': 'bg-blue-100 text-blue-700',
  Upcoming: 'bg-violet-100 text-violet-700'
};

export default function CampusCarnival() {
  const [upcomingEvents, setUpcomingEvents] = useState<CarnivalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await campusCarnivalAPI.getAll();
        const payload = response.data as CampusEventsResponse;
        setUpcomingEvents(payload.data || []);
        setError('');
      } catch (fetchError: any) {
        console.error('Error fetching campus carnival events:', fetchError);
        setError(fetchError.response?.data?.message || 'Unable to load campus carnival events right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const todaysEvents = useMemo(
    () => upcomingEvents.filter((event) => event.displayStatus === 'Today').length,
    [upcomingEvents]
  );

  const formatTime = (value?: string) => {
    if (!value) return 'Time to be announced';
    return new Date(value).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-fuchsia-600 via-rose-500 to-orange-400 p-8 text-white shadow-lg">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur">
              <Sparkles className="h-4 w-4" />
              <span>Campus Carnival</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Daily upcoming events for student life on campus</h1>
            <p className="mt-3 text-sm text-rose-50 md:text-base">
              Stay on top of today&apos;s celebrations, club showcases, networking sessions, and cultural moments right from the student portal.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur">
              <p className="text-sm text-rose-100">Events Today</p>
              <p className="mt-2 text-3xl font-bold">{todaysEvents}</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur">
              <p className="text-sm text-rose-100">This Week</p>
              <p className="mt-2 text-3xl font-bold">{upcomingEvents.length}</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur col-span-2 sm:col-span-1">
              <p className="text-sm text-rose-100">Focus</p>
              <p className="mt-2 text-lg font-semibold">Culture + Career</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.8fr,1fr]">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Upcoming Carnival Schedule</h2>
              <p className="text-sm text-gray-600">A daily view of the next featured events on campus</p>
            </div>
            <CalendarDays className="h-5 w-5 text-rose-500" />
          </div>

          <div className="space-y-4">
            {upcomingEvents.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl border border-gray-100 bg-gradient-to-r from-white to-rose-50/50 p-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[event.displayStatus]}`}>
                        {event.displayStatus}
                      </span>
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        {event.category}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-gray-600">{event.description}</p>
                  </div>

                  <div className="min-w-48 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-rose-100">
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Clock className="h-4 w-4 text-rose-500" />
                      <span>{formatTime(event.startTime)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                      <MapPin className="h-4 w-4 text-rose-500" />
                      <span>{event.venue}</span>
                    </div>
                    {event.targetAudience && (
                      <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                        Audience: {event.targetAudience}
                      </div>
                    )}
                  </div>
                </div>

                {event.aiSummary && (
                  <div className="mt-4 rounded-2xl border border-violet-100 bg-violet-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-violet-900">
                      <Sparkles className="h-4 w-4" />
                      <span>AI Event Summary</span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-violet-900">{event.aiSummary}</p>
                  </div>
                )}
              </article>
            ))}

            {!error && upcomingEvents.length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center">
                <CalendarDays className="mx-auto mb-3 h-10 w-10 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900">No carnival events yet</h3>
                <p className="mt-1 text-sm text-gray-600">Upcoming events will appear here when the admin publishes them.</p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Star className="h-5 w-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-gray-900">Feature Highlights</h2>
            </div>
            <div className="space-y-3">
              {quickHighlights.map((highlight) => (
                <div key={highlight} className="flex items-start gap-3 rounded-xl bg-orange-50 px-4 py-3 text-sm text-gray-700">
                  <Ticket className="mt-0.5 h-4 w-4 flex-shrink-0 text-orange-500" />
                  <span>{highlight}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-slate-900 p-6 text-white shadow-sm">
            <h2 className="text-lg font-semibold">Student Tips</h2>
            <div className="mt-4 space-y-4 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 text-cyan-300" />
                <span>Plan your day around the events marked for today so you do not miss key sessions.</span>
              </div>
              <div className="flex items-start gap-3">
                <Trophy className="mt-0.5 h-4 w-4 text-amber-300" />
                <span>Use the networking and showcase sessions to build your portfolio and campus visibility.</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
