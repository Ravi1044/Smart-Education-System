import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../Layout/Sidebar.tsx';

// Admin Components
import AdminDashboard from './Dashboard.tsx';
import ManageMaterials from './ManageMaterials.tsx';
import AdminAnalytics from './Analytics.tsx';
import ManageJobs from './ManageJobs.tsx';
import ManageCampusCarnival from './ManageCampusCarnival.tsx';
import AdminProfile from './Profile.tsx';

export default function AdminPortal() {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar />
      <div className="flex-1 p-8">
        <Routes>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/materials" element={<ManageMaterials />} />
          <Route path="/analytics" element={<AdminAnalytics />} />
          <Route path="/jobs" element={<ManageJobs />} />
          <Route path="/campus-carnival" element={<ManageCampusCarnival />} />
          <Route path="/students" element={
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Manage Students</h2>
              <p className="text-gray-600">Student management functionality coming soon...</p>
            </div>
          } />
          <Route path="/profile" element={<AdminProfile />} />
        </Routes>
      </div>
    </div>
  );
}
