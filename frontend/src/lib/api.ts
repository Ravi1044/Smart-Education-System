import axios from 'axios';
import { API_BASE_URL, ASSET_BASE_URL } from './config';

export const toAbsoluteAssetUrl = (fileUrl: string) =>
  fileUrl.startsWith('http') ? fileUrl : `${ASSET_BASE_URL}${fileUrl}`;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Study Materials API
export const studyMaterialsAPI = {
  getAll: (params?: { department?: string; subject?: string; search?: string }) =>
    api.get('/study-materials', { params }),
  
  getById: (id: string) =>
    api.get(`/study-materials/${id}`),
  
  upload: (formData: FormData) =>
    api.post('/study-materials', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  generateSummary: (id: string) =>
    api.post(`/study-materials/${id}/summary`),
  
  update: (id: string, data: any) =>
    api.put(`/study-materials/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/study-materials/${id}`),
  
  getSubjects: (department: string) =>
    api.get(`/study-materials/subjects/${department}`)
};

// Auth API
export const authAPI = {
  register: (data: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'admin';
    department?: string;
  }) => api.post('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  
  getCurrentUser: () =>
    api.get('/auth/me'),

  updateProfile: (data: { fullName: string; department?: string }) =>
    api.put('/auth/me', data),

  getCareerGuidance: (interests: string[]) =>
    api.post('/auth/career-guidance', { interests })
};

// Jobs API
export const jobsAPI = {
  getAll: (params?: { type?: string; status?: string }) =>
    api.get('/jobs', { params }),

  getById: (id: string) =>
    api.get(`/jobs/${id}`),

  create: (data: {
    title: string;
    company: string;
    companyDetails?: string;
    description: string;
    requirements: string;
    eligibility?: string;
    departments?: string[] | string;
    location: string;
    salary: string;
    type: 'on-campus' | 'off-campus';
    applicationDeadline: string;
    driveDate: string;
    driveEndDate?: string;
    interviewDate?: string;
    contactEmail: string;
    applicationLink?: string;
    isActive?: boolean;
  }) => api.post('/jobs', data),

  update: (id: string, data: {
    title?: string;
    company?: string;
    companyDetails?: string;
    description?: string;
    requirements?: string;
    eligibility?: string;
    departments?: string[] | string;
    location?: string;
    salary?: string;
    type?: 'on-campus' | 'off-campus';
    applicationDeadline?: string;
    driveDate?: string;
    driveEndDate?: string;
    interviewDate?: string;
    contactEmail?: string;
    applicationLink?: string;
    isActive?: boolean;
  }) => api.put(`/jobs/${id}`, data),

  delete: (id: string) =>
    api.delete(`/jobs/${id}`),

  apply: (id: string, data: {
    studentName?: string;
    studentEmail?: string;
    studentPhone?: string;
    resume?: string;
    coverLetter?: string;
  }) => api.post(`/jobs/${id}/apply`, data)
};

export const campusCarnivalAPI = {
  getAll: (includeInactive = false) =>
    api.get('/campus-carnival', { params: includeInactive ? { includeInactive: 'true' } : undefined }),

  create: (data: {
    title: string;
    category: string;
    venue: string;
    description: string;
    startTime: string;
    endTime?: string;
    organizer?: string;
    targetAudience?: string;
    isActive?: boolean;
  }) => api.post('/campus-carnival', data),

  update: (id: string, data: {
    title?: string;
    category?: string;
    venue?: string;
    description?: string;
    startTime?: string;
    endTime?: string;
    organizer?: string;
    targetAudience?: string;
    isActive?: boolean;
  }) => api.put(`/campus-carnival/${id}`, data),

  delete: (id: string) => api.delete(`/campus-carnival/${id}`),

  generateSummary: (id: string) => api.post(`/campus-carnival/${id}/summary`)
};

export default api;
