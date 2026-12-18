import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle, XCircle, User, Play, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import Button from '@/components/common/Button';
import Card from '@/components/common/Card';

const STATUS_CONFIG = {
  Pending: { color: 'bg-amber-100 text-amber-700', icon: <Clock className="w-4 h-4" /> },
  Accepted: { color: 'bg-blue-100 text-blue-700', icon: <CheckCircle className="w-4 h-4" /> },
  Completed: { color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-4 h-4" /> },
  Rejected: { color: 'bg-red-100 text-red-700', icon: <XCircle className="w-4 h-4" /> },
  Cancelled: { color: 'bg-gray-100 text-gray-700', icon: <XCircle className="w-4 h-4" /> },
};

export default function SessionManagement() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSessions = async () => {
    try {
      const response = await api.get('/sessions');
      setSessions(response.data || []);
    } catch (err) {
      setError('Failed to load sessions. Please try again later.');
      console.error('Fetch sessions error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const acceptSession = async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId}/accept`);
      fetchSessions();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to accept session.');
    }
  };

  const rejectSession = async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId}/reject`);
      fetchSessions();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to reject session.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Session Management</h1>
            <p className="text-gray-600">View and manage your mentoring session requests.</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        <Card className="mb-8">
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-3 text-sm font-semibold text-gray-500">Student</th>
                    <th className="pb-3 text-sm font-semibold text-gray-500">Topic</th>
                    <th className="pb-3 text-sm font-semibold text-gray-500">Date & Time</th>
                    <th className="pb-3 text-sm font-semibold text-gray-500">Status</th>
                    <th className="pb-3 text-sm font-semibold text-gray-500 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => {
                    const config = STATUS_CONFIG[s.status] || STATUS_CONFIG.Pending;
                    const mentorName = s.student_name || s.student?.name || 'Unknown';
                    return (
                      <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">
                              {mentorName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{mentorName}</p>
                              <p className="text-xs text-gray-500">{s.room_id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 text-gray-900 font-medium">{s.topic || 'N/A'}</td>
                        <td className="py-4 text-gray-600">
                          {s.scheduled_at ? new Date(s.scheduled_at).toLocaleDateString() : 'N/A'} •
                          {s.scheduled_at ? new Date(s.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                        </td>
                        <td className="py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                            {config.icon} {s.status}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          {s.status === 'Pending' && (
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => acceptSession(s.id)}>
                                Accept
                              </Button>
                              <Button variant="danger" size="sm" onClick={() => rejectSession(s.id)}>
                                Reject
                              </Button>
                            </div>
                          )}
                          {s.status === 'Accepted' && (
                            <Link to={`/session/${s.room_id}`}>
                              <Button variant="primary" size="sm">Join Session</Button>
                            </Link>
                          )}
                          {s.status === 'Completed' && (
                            <Button variant="ghost" size="sm">View Details</Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {sessions.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-gray-500">
                        No sessions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
