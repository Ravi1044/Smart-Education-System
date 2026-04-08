import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Pencil,
  Plus,
  Save,
  Trash2,
  X
} from 'lucide-react';
import { jobsAPI } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

interface PlacementDrive {
  id: string;
  title: string;
  position: string;
  company: string;
  company_name: string;
  companyDetails?: string;
  description?: string;
  requirements?: string;
  eligibility: string;
  departments: string[];
  location: string;
  salary?: string;
  type: 'on-campus' | 'off-campus';
  applicationDeadline: string;
  driveDate: string;
  driveEndDate?: string;
  interviewDate?: string;
  contactEmail: string;
  applicationLink?: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface JobsResponse {
  success: boolean;
  data: PlacementDrive[];
}

interface JobFormState {
  title: string;
  company: string;
  companyDetails: string;
  description: string;
  requirements: string;
  eligibility: string;
  departments: string;
  location: string;
  salary: string;
  type: 'on-campus' | 'off-campus';
  applicationDeadline: string;
  driveDate: string;
  driveEndDate: string;
  interviewDate: string;
  contactEmail: string;
  applicationLink: string;
  isActive: boolean;
}

const POLLING_INTERVAL = 5000;

const emptyForm: JobFormState = {
  title: '',
  company: '',
  companyDetails: '',
  description: '',
  requirements: '',
  eligibility: '',
  departments: '',
  location: '',
  salary: '',
  type: 'on-campus',
  applicationDeadline: '',
  driveDate: '',
  driveEndDate: '',
  interviewDate: '',
  contactEmail: '',
  applicationLink: '',
  isActive: true
};

const statusClasses: Record<PlacementDrive['status'], string> = {
  upcoming: 'bg-amber-100 text-amber-800 border-amber-200',
  ongoing: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200'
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
  const localDate = new Date(date.getTime() - offset * 60000);
  return localDate.toISOString().slice(0, 16);
};

const getCountdown = (value?: string) => {
  if (!value) return 'Pending';
  const distance = new Date(value).getTime() - Date.now();
  if (distance <= 0) return 'Started';
  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((distance / (1000 * 60)) % 60);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  return `${hours}h ${minutes}m`;
};

export default function ManageJobs() {
  const { user, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<PlacementDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [notification, setNotification] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | PlacementDrive['status']>('all');
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [formState, setFormState] = useState<JobFormState>(emptyForm);
  const [tick, setTick] = useState(Date.now());
  const previousJobsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    if (authLoading || user?.role !== 'admin') {
      return undefined;
    }

    let isMounted = true;

    const fetchJobs = async (showLoader = false) => {
      if (showLoader) {
        setLoading(true);
      }

      try {
        const response = await jobsAPI.getAll();
        const payload = response.data as JobsResponse;
        const nextJobs = payload.data || [];

        if (!isMounted) {
          return;
        }

        const previousJobs = previousJobsRef.current;
        const isInitialLoad = previousJobs.size === 0;
        const newJobs = nextJobs.filter((job) => !previousJobs.has(job.id));
        const updatedJobs = nextJobs.filter((job) => {
          const previousUpdatedAt = previousJobs.get(job.id);
          return previousUpdatedAt && previousUpdatedAt !== job.updatedAt;
        });

        previousJobsRef.current = new Map(
          nextJobs.map((job) => [job.id, job.updatedAt] as const)
        );
        setJobs(nextJobs);
        setError('');

        if (!isInitialLoad && newJobs.length > 0) {
          setNotification(
            `${newJobs.length} new placement ${newJobs.length === 1 ? 'drive was' : 'drives were'} added to the live feed.`
          );
        } else if (!isInitialLoad && updatedJobs.length > 0) {
          setNotification(
            `${updatedJobs.length} placement ${updatedJobs.length === 1 ? 'drive was' : 'drives were'} updated in the live feed.`
          );
        }
      } catch (fetchError) {
        console.error('Error fetching jobs:', fetchError);
        if (isMounted) {
          const message =
            (fetchError as any)?.response?.data?.message ||
            ((fetchError as any)?.code === 'ERR_NETWORK'
              ? 'Unable to reach the backend server on http://localhost:5000/api.'
              : 'Unable to load placement drives right now.');
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchJobs(true);
    const poller = window.setInterval(() => fetchJobs(), POLLING_INTERVAL);

    return () => {
      isMounted = false;
      window.clearInterval(poller);
    };
  }, [authLoading, user?.role]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick(Date.now());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  const visibleJobs = useMemo(() => {
    void tick;

    if (selectedStatus === 'all') {
      return jobs;
    }

    return jobs.filter((job) => job.status === selectedStatus);
  }, [jobs, selectedStatus, tick]);

  const stats = useMemo(() => ({
    total: jobs.length,
    upcoming: jobs.filter((job) => job.status === 'upcoming').length,
    ongoing: jobs.filter((job) => job.status === 'ongoing').length,
    completed: jobs.filter((job) => job.status === 'completed').length
  }), [jobs]);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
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
    setEditingJobId(null);
  };

  const startEdit = (job: PlacementDrive) => {
    setEditingJobId(job.id);
    setFormState({
      title: job.title || job.position,
      company: job.company || job.company_name,
      companyDetails: job.companyDetails || '',
      description: job.description || '',
      requirements: job.requirements || '',
      eligibility: job.eligibility || '',
      departments: (job.departments || []).join(', '),
      location: job.location || '',
      salary: job.salary || '',
      type: job.type,
      applicationDeadline: formatDateTimeLocal(job.applicationDeadline),
      driveDate: formatDateTimeLocal(job.driveDate),
      driveEndDate: formatDateTimeLocal(job.driveEndDate),
      interviewDate: formatDateTimeLocal(job.interviewDate),
      contactEmail: job.contactEmail || '',
      applicationLink: job.applicationLink || '',
      isActive: job.isActive ?? true
    });
    setSuccess('');
    setError('');
  };

  const buildPayload = () => ({
    title: formState.title.trim(),
    company: formState.company.trim(),
    companyDetails: formState.companyDetails.trim(),
    description: formState.description.trim(),
    requirements: formState.requirements.trim(),
    eligibility: formState.eligibility.trim() || formState.requirements.trim(),
    departments: formState.departments,
    location: formState.location.trim(),
    salary: formState.salary.trim(),
    type: formState.type,
    applicationDeadline: formState.applicationDeadline,
    driveDate: formState.driveDate,
    driveEndDate: formState.driveEndDate || undefined,
    interviewDate: formState.interviewDate || undefined,
    contactEmail: formState.contactEmail.trim(),
    applicationLink: formState.applicationLink.trim(),
    isActive: formState.isActive
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = buildPayload();

      if (editingJobId) {
        await jobsAPI.update(editingJobId, payload);
        setSuccess('Placement drive updated successfully.');
      } else {
        await jobsAPI.create(payload);
        setSuccess('Placement drive published successfully.');
      }

      resetForm();
      const response = await jobsAPI.getAll();
      const payloadResponse = response.data as JobsResponse;
      setJobs(payloadResponse.data || []);
      previousJobsRef.current = new Map(
        (payloadResponse.data || []).map((job) => [job.id, job.updatedAt] as const)
      );
    } catch (submitError: any) {
      console.error('Error saving job:', submitError);
      setError(
        submitError.response?.data?.message ||
        (submitError.code === 'ERR_NETWORK'
          ? 'Unable to reach the backend server on http://localhost:5000/api.'
          : 'Failed to save placement drive.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Delete this placement drive? This will remove it from the live student feed.');
    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await jobsAPI.delete(id);
      setJobs((prev) => prev.filter((job) => job.id !== id));
      previousJobsRef.current = new Map(
        Array.from(previousJobsRef.current.entries()).filter(([jobId]) => jobId !== id)
      );
      if (editingJobId === id) {
        resetForm();
      }
      setSuccess('Placement drive deleted successfully.');
    } catch (deleteError: any) {
      console.error('Error deleting job:', deleteError);
      setError(
        deleteError.response?.data?.message ||
        (deleteError.code === 'ERR_NETWORK'
          ? 'Unable to reach the backend server on http://localhost:5000/api.'
          : 'Failed to delete placement drive.')
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-800 p-8 text-white">
        <h1 className="text-3xl font-bold">Manage Live Placement Drives</h1>
        <p className="mt-2 text-blue-100">
          Publish upcoming placement sessions, interview timelines, eligibility, and company details to the student live feed.
        </p>
      </div>

      {notification && (
        <div className="flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-medium text-emerald-900">Live feed update</p>
              <p className="text-sm text-emerald-800">{notification}</p>
            </div>
          </div>
          <button
            onClick={() => setNotification('')}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Dismiss live update"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total drives</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-5 shadow-sm">
          <p className="text-sm text-amber-700">Upcoming</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{stats.upcoming}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5 shadow-sm">
          <p className="text-sm text-emerald-700">Ongoing</p>
          <p className="mt-2 text-3xl font-bold text-emerald-900">{stats.ongoing}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-5 shadow-sm">
          <p className="text-sm text-slate-600">Completed</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{stats.completed}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_1.4fr]">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {editingJobId ? 'Edit Placement Drive' : 'Publish Placement Drive'}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                This updates the live placement session feed students see in Placement Support.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Reset
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Role / position</span>
                <input name="title" value={formState.title} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Company</span>
                <input name="company" value={formState.company} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Company details</span>
              <textarea name="companyDetails" value={formState.companyDetails} onChange={handleChange} rows={3} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Placement drive overview</span>
              <textarea name="description" value={formState.description} onChange={handleChange} rows={3} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
            </label>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Eligibility</span>
                <textarea name="eligibility" value={formState.eligibility} onChange={handleChange} rows={3} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Requirements</span>
                <textarea name="requirements" value={formState.requirements} onChange={handleChange} rows={3} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Eligible departments</span>
                <input name="departments" value={formState.departments} onChange={handleChange} placeholder="Computer Science, IT, ECE" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Type</span>
                <select name="type" value={formState.type} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200">
                  <option value="on-campus">On-campus</option>
                  <option value="off-campus">Off-campus</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Location</span>
                <input name="location" value={formState.location} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Salary / package</span>
                <input name="salary" value={formState.salary} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Application deadline</span>
                <input type="datetime-local" name="applicationDeadline" value={formState.applicationDeadline} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Drive start time</span>
                <input type="datetime-local" name="driveDate" value={formState.driveDate} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Drive end time</span>
                <input type="datetime-local" name="driveEndDate" value={formState.driveEndDate} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Interview time</span>
                <input type="datetime-local" name="interviewDate" value={formState.interviewDate} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Contact email</span>
                <input type="email" name="contactEmail" value={formState.contactEmail} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Application link</span>
                <input type="url" name="applicationLink" value={formState.applicationLink} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </label>
            </div>

            <label className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3">
              <input type="checkbox" name="isActive" checked={formState.isActive} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">Keep this placement drive active in the live student feed</span>
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button type="submit" disabled={submitting} className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                {editingJobId ? <Save className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                {submitting ? 'Saving...' : editingJobId ? 'Update drive' : 'Publish drive'}
              </button>
              {editingJobId && (
                <button type="button" onClick={resetForm} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel edit
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Live placement feed</h2>
              <p className="mt-1 text-sm text-gray-600">Polling refreshes every 5 seconds so admin changes reach the student placement dashboard quickly.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', 'upcoming', 'ongoing', 'completed'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status as 'all' | PlacementDrive['status'])}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${
                    selectedStatus === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status === 'all' ? 'All drives' : `${status[0].toUpperCase()}${status.slice(1)}`}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
              <Briefcase className="mx-auto mb-3 h-10 w-10 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900">No placement drives yet</h3>
              <p className="mt-1 text-sm text-gray-600">Create your first drive to push it live to the student portal.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleJobs.map((job) => (
                <div key={job.id} className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-slate-50 p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900">{job.position}</h3>
                        <span className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${statusClasses[job.status]}`}>
                          {job.status}
                        </span>
                        {job.isActive === false && (
                          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center text-sm text-gray-600">
                        <Building2 className="mr-2 h-4 w-4 text-blue-500" />
                        {job.company_name}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => startEdit(job)} className="inline-flex items-center rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(job.id)} className="inline-flex items-center rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    <div className="rounded-xl bg-white p-3">
                      <p className="flex items-center text-sm font-medium text-gray-900">
                        <CalendarClock className="mr-2 h-4 w-4 text-amber-500" />
                        Deadline
                      </p>
                      <p className="mt-1 text-sm text-gray-700">{formatDateTime(job.applicationDeadline)}</p>
                      <p className="mt-1 text-xs text-amber-700">Countdown: {getCountdown(job.applicationDeadline)}</p>
                    </div>
                    <div className="rounded-xl bg-white p-3">
                      <p className="flex items-center text-sm font-medium text-gray-900">
                        <Clock3 className="mr-2 h-4 w-4 text-emerald-500" />
                        Drive start
                      </p>
                      <p className="mt-1 text-sm text-gray-700">{formatDateTime(job.driveDate)}</p>
                      <p className="mt-1 text-xs text-emerald-700">Starts in: {getCountdown(job.driveDate)}</p>
                    </div>
                    <div className="rounded-xl bg-white p-3">
                      <p className="flex items-center text-sm font-medium text-gray-900">
                        <CheckCircle2 className="mr-2 h-4 w-4 text-sky-500" />
                        Interview
                      </p>
                      <p className="mt-1 text-sm text-gray-700">{formatDateTime(job.interviewDate)}</p>
                      <p className="mt-1 text-xs text-sky-700">Countdown: {getCountdown(job.interviewDate)}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-sm font-medium text-gray-900">Eligibility</p>
                      <p className="mt-2 text-sm leading-relaxed text-gray-700">{job.eligibility}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-sm font-medium text-gray-900">Company details</p>
                      <p className="mt-2 text-sm leading-relaxed text-gray-700">
                        {job.companyDetails || job.description || 'Company details not added yet.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
                    <span>Departments: {job.departments?.length ? job.departments.join(', ') : 'Open to all'}</span>
                    <span>Last updated: {formatDateTime(job.updatedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
