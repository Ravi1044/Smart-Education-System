import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Download, Upload } from 'lucide-react';
import { studyMaterialsAPI } from '../../lib/api';

interface StudyMaterial {
  _id: string;
  title: string;
  subject: string;
  department: string;
  downloadCount: number;
  createdAt: string;
}

export default function AdminAnalytics() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const response = await studyMaterialsAPI.getAll();
        setMaterials(response.data.data || []);
      } catch (error) {
        console.error('Error fetching analytics data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMaterials();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totalMaterials = materials.length;
  const totalDownloads = materials.reduce((sum, material) => sum + material.downloadCount, 0);
  const recentUploads = materials.filter((material) => {
    const uploadDate = new Date(material.createdAt);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return uploadDate > weekAgo;
  }).length;

  const topMaterials = [...materials]
    .sort((a, b) => b.downloadCount - a.downloadCount)
    .slice(0, 5);

  const departmentStats = Object.entries(
    materials.reduce<Record<string, number>>((acc, material) => {
      acc[material.department] = (acc[material.department] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Material Analytics</h1>
        <p className="text-gray-600">Track uploads, downloads, and department-level activity.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Materials</p>
              <p className="text-2xl font-bold text-gray-900">{totalMaterials}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Download className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Downloads</p>
              <p className="text-2xl font-bold text-gray-900">{totalDownloads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Upload className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Uploads This Week</p>
              <p className="text-2xl font-bold text-gray-900">{recentUploads}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Top Downloaded Materials</h2>
            <BarChart3 className="w-5 h-5 text-gray-400" />
          </div>

          {topMaterials.length > 0 ? (
            <div className="space-y-4">
              {topMaterials.map((material, index) => (
                <div key={material._id} className="flex items-center justify-between border border-gray-100 rounded-lg p-4">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {index + 1}. {material.title}
                    </p>
                    <p className="text-sm text-gray-600">
                      {material.subject} - {material.department}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-blue-700">
                    {material.downloadCount} downloads
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 py-6 text-center">No material analytics available yet.</p>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Department Distribution</h2>

          {departmentStats.length > 0 ? (
            <div className="space-y-4">
              {departmentStats.map(([department, count]) => {
                const width = totalMaterials > 0 ? Math.max((count / totalMaterials) * 100, 8) : 0;

                return (
                  <div key={department}>
                    <div className="flex items-center justify-between mb-2 text-sm">
                      <span className="font-medium text-gray-700">{department}</span>
                      <span className="text-gray-500">{count}</span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 py-6 text-center">Upload materials to see department analytics.</p>
          )}
        </div>
      </div>
    </div>
  );
}
