import { useEffect, useState } from 'react';
import { User, Mail, Shield, Save, Edit } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI } from '../../lib/api';

export default function AdminProfile() {
  const { user, setCurrentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || ''
  });

  useEffect(() => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || ''
    });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authAPI.updateProfile({
        fullName: formData.fullName
      });

      setCurrentUser(response.data.user);
      setIsEditing(false);
      alert('Admin profile updated successfully.');
    } catch (error) {
      console.error('Error updating admin profile:', error);
      alert('Failed to update admin profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-slate-800 to-blue-900 p-8 text-white">
        <h1 className="mb-2 text-3xl font-bold">Admin Profile</h1>
        <p className="text-slate-200">Keep your account details up to date.</p>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Profile Information</h2>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2 rounded-lg border border-blue-200 px-4 py-2 text-blue-600 transition-colors hover:bg-blue-50"
            >
              <Edit className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  disabled
                  className="w-full cursor-not-allowed rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 text-gray-500"
                />
                <p className="mt-1 text-xs text-gray-500">Email cannot be changed.</p>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setFormData({
                    fullName: user?.fullName || '',
                    email: user?.email || ''
                  });
                }}
                className="rounded-lg border border-gray-200 px-6 py-2 text-gray-600 transition-colors hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center space-x-2 rounded-lg bg-blue-600 px-6 py-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{loading ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="flex items-center space-x-4">
                <div className="rounded-lg bg-blue-100 p-3">
                  <User className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Full Name</p>
                  <p className="text-lg font-medium text-gray-900">{user?.fullName}</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="rounded-lg bg-green-100 p-3">
                  <Mail className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email Address</p>
                  <p className="text-lg font-medium text-gray-900">{user?.email}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center space-x-4">
                <div className="rounded-lg bg-slate-100 p-3">
                  <Shield className="h-6 w-6 text-slate-700" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Access Level</p>
                  <p className="text-lg font-medium text-gray-900 capitalize">{user?.role}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
