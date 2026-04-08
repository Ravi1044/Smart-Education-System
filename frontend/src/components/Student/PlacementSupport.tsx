import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Target, 
  BookOpen, 
  Users, 
  TrendingUp, 
  MessageCircle,
  Sparkles,
  ChevronRight,
  Lightbulb,
  Bell,
  Building2,
  CalendarClock,
  Clock3,
  MapPin,
  Briefcase,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI, jobsAPI } from '../../lib/api';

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
  salary_range?: string;
  type: 'on-campus' | 'off-campus';
  deadline: string;
  applicationDeadline: string;
  driveDate: string;
  driveEndDate?: string;
  interviewDate?: string;
  applicationLink?: string;
  application_link?: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  createdAt: string;
  updatedAt: string;
}

interface JobResponse {
  success: boolean;
  data: PlacementDrive[];
  serverTime?: string;
}

const POLLING_INTERVAL = 5000;

const statusStyles: Record<PlacementDrive['status'], string> = {
  upcoming: 'bg-amber-100 text-amber-800 border-amber-200',
  ongoing: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200'
};

const formatDateTime = (dateString?: string) => {
  if (!dateString) return 'Not scheduled';
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getTimeRemaining = (targetDate?: string) => {
  if (!targetDate) return 'Schedule pending';
  const distance = new Date(targetDate).getTime() - Date.now();

  if (distance <= 0) {
    return 'Started';
  }

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((distance / (1000 * 60)) % 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  return `${hours}h ${minutes}m`;
};

export default function PlacementSupport() {
  const { user } = useAuth();
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [guidance, setGuidance] = useState('');
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [placementDrives, setPlacementDrives] = useState<PlacementDrive[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [notification, setNotification] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | PlacementDrive['status']>('all');
  const [selectedDrive, setSelectedDrive] = useState<PlacementDrive | null>(null);
  const [tick, setTick] = useState(Date.now());
  const previousDrivesRef = useRef<Map<string, string>>(new Map());

  const interestOptions = [
    'Software Development',
    'Data Science',
    'Machine Learning',
    'Web Development',
    'Mobile App Development',
    'Cybersecurity',
    'Cloud Computing',
    'DevOps',
    'UI/UX Design',
    'Project Management',
    'Business Analysis',
    'Quality Assurance',
    'Research & Development',
    'Consulting',
    'Entrepreneurship'
  ];

  const resources = [
    {
      title: 'Resume Building Workshop',
      description: 'Learn to create compelling resumes that stand out to recruiters',
      icon: BookOpen,
      color: 'blue'
    },
    {
      title: 'Interview Skills Training',
      description: 'Master both technical and behavioral interview techniques',
      icon: MessageCircle,
      color: 'green'
    },
    {
      title: 'Networking Events',
      description: 'Connect with industry professionals and alumni',
      icon: Users,
      color: 'purple'
    },
    {
      title: 'Industry Insights',
      description: 'Stay updated with the latest industry trends and requirements',
      icon: TrendingUp,
      color: 'orange'
    }
  ];

  const departmentSpecificTips = {
    'Computer Science': [
      'Build a strong portfolio with diverse projects',
      'Contribute to open source projects',
      'Learn popular frameworks and libraries',
      'Practice coding problems regularly'
    ],
    'Information Technology': [
      'Gain hands-on experience with enterprise technologies',
      'Obtain relevant certifications (AWS, Azure, etc.)',
      'Understand business processes and IT solutions',
      'Develop problem-solving skills'
    ],
    'Electronics & Communication': [
      'Stay updated with emerging technologies like IoT and 5G',
      'Develop both hardware and software skills',
      'Work on practical projects and prototypes',
      'Consider specializing in a specific domain'
    ],
    'Mechanical Engineering': [
      'Learn CAD/CAM software proficiently',
      'Understand manufacturing processes',
      'Gain experience with automation and robotics',
      'Develop project management skills'
    ]
  };

  const handleInterestToggle = (interest: string) => {
    setSelectedInterests(prev =>
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleGetGuidance = async () => {
    if (selectedInterests.length === 0) {
      alert('Please select at least one interest area');
      return;
    }

    setLoadingGuidance(true);
    try {
      const response = await authAPI.getCareerGuidance(selectedInterests);
      setGuidance(response.data.guidance || 'No guidance is available right now.');
      setShowGuidance(true);
    } catch (error) {
      console.error('Error generating guidance:', error);
      alert('Failed to generate guidance. Please try again.');
    } finally {
      setLoadingGuidance(false);
    }
  };

  const currentDepartmentTips = departmentSpecificTips[user?.department as keyof typeof departmentSpecificTips] || [];
  const upcomingCount = placementDrives.filter((drive) => drive.status === 'upcoming').length;
  const ongoingCount = placementDrives.filter((drive) => drive.status === 'ongoing').length;

  useEffect(() => {
    if (!user) return undefined;

    let isMounted = true;

    const fetchPlacementDrives = async (showLoader = false) => {
      if (showLoader) {
        setJobsLoading(true);
      }

      try {
        const response = await jobsAPI.getAll();
        const payload = response.data as JobResponse;
        const drives = payload.data || [];

        if (!isMounted) return;

        const previousDrives = previousDrivesRef.current;
        const isInitialLoad = previousDrives.size === 0;
        const newIds = drives
          .filter((drive) => !previousDrives.has(drive.id))
          .map((drive) => drive.id);
        const updatedIds = drives
          .filter((drive) => {
            const previousUpdatedAt = previousDrives.get(drive.id);
            return previousUpdatedAt && previousUpdatedAt !== drive.updatedAt;
          })
          .map((drive) => drive.id);

        previousDrivesRef.current = new Map(
          drives.map((drive) => [drive.id, drive.updatedAt] as const)
        );
        setPlacementDrives(drives);
        setJobsError('');

        if (!isInitialLoad && newIds.length > 0) {
          setNotification(
            `${newIds.length} new placement ${newIds.length === 1 ? 'drive has' : 'drives have'} been posted.`
          );
        } else if (!isInitialLoad && updatedIds.length > 0) {
          setNotification(
            `${updatedIds.length} placement ${updatedIds.length === 1 ? 'drive was' : 'drives were'} updated live.`
          );
        }
      } catch (error) {
        console.error('Error fetching placement drives:', error);
        if (isMounted) {
          setJobsError('Live placement updates are unavailable right now. Please try again shortly.');
        }
      } finally {
        if (isMounted) {
          setJobsLoading(false);
        }
      }
    };

    fetchPlacementDrives(true);
    const poller = window.setInterval(() => {
      fetchPlacementDrives();
    }, POLLING_INTERVAL);

    return () => {
      isMounted = false;
      window.clearInterval(poller);
    };
  }, [user]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick(Date.now());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  const visibleDrives = useMemo(() => {
    void tick;

    if (selectedStatus === 'all') {
      return placementDrives;
    }

    return placementDrives.filter((drive) => drive.status === selectedStatus);
  }, [placementDrives, selectedStatus, tick]);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Placement Support</h1>
        <p className="text-indigo-100">
          Get personalized guidance for your career journey in {user?.department}
        </p>
      </div>

      {notification && (
        <div className="flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-medium text-emerald-900">New placement notification</p>
              <p className="text-sm text-emerald-800">{notification}</p>
            </div>
          </div>
          <button
            onClick={() => setNotification('')}
            className="text-emerald-700 transition-colors hover:text-emerald-900"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center text-xl font-semibold text-gray-900">
              <Briefcase className="mr-3 h-6 w-6 text-indigo-600" />
              Live Placement Sessions
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Track upcoming placement drives, interview timelines, and latest posting activity in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <div className="rounded-lg bg-amber-50 px-4 py-2 text-amber-800">
              Upcoming: <span className="font-semibold">{upcomingCount}</span>
            </div>
            <div className="rounded-lg bg-emerald-50 px-4 py-2 text-emerald-800">
              Ongoing: <span className="font-semibold">{ongoingCount}</span>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-2 text-slate-700">
              Refresh: <span className="font-semibold">every 5s</span>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {['all', 'upcoming', 'ongoing', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status as 'all' | PlacementDrive['status'])}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                selectedStatus === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status === 'all' ? 'All drives' : `${status[0].toUpperCase()}${status.slice(1)}`}
            </button>
          ))}
        </div>

        {jobsLoading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-indigo-600" />
          </div>
        ) : jobsError ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {jobsError}
          </div>
        ) : visibleDrives.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
            <CalendarClock className="mx-auto mb-3 h-10 w-10 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900">No placement drives to show</h3>
            <p className="mt-1 text-sm text-gray-600">
              Live placement sessions will appear here once the admin posts them.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {visibleDrives.map((drive) => (
              <div key={drive.id} className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-indigo-50 p-5 shadow-sm">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900">{drive.position}</h3>
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${statusStyles[drive.status]}`}>
                        {drive.status}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center text-sm text-gray-600">
                      <Building2 className="mr-2 h-4 w-4 text-indigo-500" />
                      {drive.company_name}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm">
                    {drive.type}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm text-gray-700 md:grid-cols-2">
                  <div className="rounded-xl bg-white p-3">
                    <p className="mb-1 flex items-center font-medium text-gray-900">
                      <MapPin className="mr-2 h-4 w-4 text-rose-500" />
                      Location
                    </p>
                    <p>{drive.location}</p>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <p className="mb-1 flex items-center font-medium text-gray-900">
                      <Clock3 className="mr-2 h-4 w-4 text-amber-500" />
                      Application deadline
                    </p>
                    <p>{formatDateTime(drive.applicationDeadline)}</p>
                    <p className="mt-1 text-xs text-amber-700">
                      Countdown: {getTimeRemaining(drive.applicationDeadline)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <p className="mb-1 flex items-center font-medium text-gray-900">
                      <CalendarClock className="mr-2 h-4 w-4 text-emerald-500" />
                      Drive starts
                    </p>
                    <p>{formatDateTime(drive.driveDate)}</p>
                    <p className="mt-1 text-xs text-emerald-700">
                      Starts in: {getTimeRemaining(drive.driveDate)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <p className="mb-1 flex items-center font-medium text-gray-900">
                      <Users className="mr-2 h-4 w-4 text-sky-500" />
                      Interview slot
                    </p>
                    <p>{formatDateTime(drive.interviewDate)}</p>
                    <p className="mt-1 text-xs text-sky-700">
                      Interview countdown: {getTimeRemaining(drive.interviewDate)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-white p-4">
                  <p className="mb-2 font-medium text-gray-900">Eligibility</p>
                  <p className="text-sm text-gray-700">{drive.eligibility}</p>
                  {drive.departments?.length > 0 && (
                    <p className="mt-2 text-xs text-gray-500">
                      Eligible departments: {drive.departments.join(', ')}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">
                    Last updated {formatDateTime(drive.updatedAt)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedDrive(drive)}
                      className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
                    >
                      View company details
                    </button>
                    {(drive.applicationLink || drive.application_link) && (
                      <a
                        href={drive.applicationLink || drive.application_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                      >
                        Apply now
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI-Powered Guidance Section */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center mb-4">
          <Sparkles className="w-6 h-6 text-purple-600 mr-3" />
          <h2 className="text-xl font-semibold text-gray-900">AI-Powered Career Guidance</h2>
        </div>
        
        <p className="text-gray-600 mb-6">
          Select your areas of interest to get personalized career guidance and recommendations.
        </p>

        <div className="mb-6">
          <h3 className="font-medium text-gray-900 mb-3">Select Your Interests:</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {interestOptions.map(interest => (
              <button
                key={interest}
                onClick={() => handleInterestToggle(interest)}
                className={`p-3 text-sm rounded-lg border transition-all ${
                  selectedInterests.includes(interest)
                    ? 'bg-purple-50 border-purple-200 text-purple-700'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleGetGuidance}
          disabled={loadingGuidance || selectedInterests.length === 0}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          <Sparkles className="w-4 h-4" />
          <span>{loadingGuidance ? 'Generating Guidance...' : 'Get AI Guidance'}</span>
        </button>

        {showGuidance && guidance && (
          <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-100">
            <h4 className="font-medium text-gray-900 mb-3 flex items-center">
              <Lightbulb className="w-4 h-4 text-purple-600 mr-2" />
              Personalized Career Guidance
            </h4>
            <div className="text-gray-700 whitespace-pre-line text-sm leading-relaxed">
              {guidance}
            </div>
          </div>
        )}
      </div>

      {/* Department-Specific Tips */}
      {currentDepartmentTips.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <Target className="w-6 h-6 text-blue-600 mr-3" />
            {user?.department} Career Tips
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentDepartmentTips.map((tip, index) => (
              <div key={index} className="flex items-start space-x-3 p-4 bg-blue-50 rounded-lg">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-sm font-medium">{index + 1}</span>
                </div>
                <p className="text-sm text-gray-700">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {resources.map((resource, index) => {
          const Icon = resource.icon;
          const colorClasses = {
            blue: 'bg-blue-100 text-blue-600',
            green: 'bg-green-100 text-green-600',
            purple: 'bg-purple-100 text-purple-600',
            orange: 'bg-orange-100 text-orange-600'
          };

          return (
            <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg ${colorClasses[resource.color as keyof typeof colorClasses]}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{resource.title}</h3>
              <p className="text-gray-600 text-sm">{resource.description}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-6 border border-green-100">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center space-x-3 p-4 bg-white rounded-lg border border-green-200 hover:border-green-300 transition-colors">
            <BookOpen className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-gray-900">Download Resume Template</span>
          </button>
          <button className="flex items-center space-x-3 p-4 bg-white rounded-lg border border-blue-200 hover:border-blue-300 transition-colors">
            <Users className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-medium text-gray-900">Join Alumni Network</span>
          </button>
          <button className="flex items-center space-x-3 p-4 bg-white rounded-lg border border-purple-200 hover:border-purple-300 transition-colors">
            <MessageCircle className="w-5 h-5 text-purple-600" />
            <span className="text-sm font-medium text-gray-900">Book 1:1 Counseling</span>
          </button>
        </div>
      </div>

      {selectedDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white">
            <div className="p-6">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{selectedDrive.position}</h2>
                  <p className="mt-1 text-gray-600">{selectedDrive.company_name}</p>
                </div>
                <button
                  onClick={() => setSelectedDrive(null)}
                  className="text-gray-400 transition-colors hover:text-gray-600"
                  aria-label="Close placement drive details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-gray-900">Company details</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">
                    {selectedDrive.companyDetails || selectedDrive.description || 'Company details will be shared soon.'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-gray-900">Eligibility and requirements</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">{selectedDrive.eligibility}</p>
                  {selectedDrive.requirements && selectedDrive.requirements !== selectedDrive.eligibility && (
                    <p className="mt-2 text-sm leading-relaxed text-gray-700">{selectedDrive.requirements}</p>
                  )}
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-gray-900">Timeline</p>
                  <div className="mt-2 space-y-2 text-sm text-gray-700">
                    <p>Application deadline: {formatDateTime(selectedDrive.applicationDeadline)}</p>
                    <p>Drive start: {formatDateTime(selectedDrive.driveDate)}</p>
                    <p>Interview: {formatDateTime(selectedDrive.interviewDate)}</p>
                    <p>Status: <span className="capitalize">{selectedDrive.status}</span></p>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-gray-900">Compensation and location</p>
                  <div className="mt-2 space-y-2 text-sm text-gray-700">
                    <p>Location: {selectedDrive.location}</p>
                    <p>Salary: {selectedDrive.salary || selectedDrive.salary_range || 'Not specified'}</p>
                    <p>Mode: {selectedDrive.type}</p>
                    <p>Departments: {selectedDrive.departments?.length ? selectedDrive.departments.join(', ') : 'Open to all'}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  onClick={() => setSelectedDrive(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Close
                </button>
                {(selectedDrive.applicationLink || selectedDrive.application_link) && (
                  <a
                    href={selectedDrive.applicationLink || selectedDrive.application_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                  >
                    Apply for interview
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
