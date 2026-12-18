import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Users, Clock, CheckCircle, Loader2, ArrowRight, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import Button from '@/components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '@/components/common/Card';

export default function MentorDashboard() {
  const { user, isMentor } = useAuth();
  const [stats, setStats] = useState({ students: 0, pending: 0, upcoming: 0, completed: 0 });
  const [pendingRequests, setPendingRequests] = useState([]);
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch pending requests (mentor only)
        const pendingResponse = await api.get('/sessions/pending');
        const pending = pendingResponse.data || [];
        setPendingRequests(pending);

        // Fetch all sessions for this mentor
        const sessionsResponse = await api.get('/sessions');
        const sessions = sessionsResponse.data || [];
        const accepted = sessions.filter((s) => s.status === 'accepted');
        const completed = sessions.filter((s) => s.status === 'completed');

        setUpcomingSessions(accepted.slice(0, 3));
        setStats({
          students: [...new Set(sessions.map((s) => s.student_id))].length,
          pending: pending.length,
          upcoming: accepted.length,
          completed: completed.length,
        });
      } catch (err) {
        setError('Failed to load dashboard data. Please try again later.');
        console.error('Mentor dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const acceptSession = async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId}/accept`);
      // Refresh data
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to accept session.');
    }
  };

  const rejectSession = async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId}/reject`);
      window.location.reload();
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome back, <span className="text-brand-600 capitalize">{user?.name}</span>!</h1>
            <p className="text-gray-600">Manage your mentoring sessions and student requests.</p>
          </div>
          <Link to="/profile" className="btn-primary flex items-center gap-2">
            Edit Profile <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {Object.entries(stats).map(([key, value]) => {
            const config = {
              students: { label: 'Total Students', icon: <Users className="w-5 h-5 text-brand-600" />, color: 'bg-brand-50' },
              pending: { label: 'Pending Requests', icon: <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />, color: 'bg-amber-50' },
              upcoming: { label: 'Upcoming Sessions', icon: <Clock className="w-5 h-5 text-blue-600" />, color: 'bg-blue-50' },
              completed: { label: 'Completed Sessions', icon: <CheckCircle className="w-5 h-5 text-green-600" />, color: 'bg-green-50' },
            }[key];
            return (
              <Card key={key} className="hover:shadow-md transition-shadow">
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{config.label}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${config.color}`}>
                    {config.icon}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {stats.pending > 0 && (
              <div className="Card">
                <CardHeader className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Pending Session Requests</h2>
                </CardHeader>
                <CardBody className="p-0">
                  <div className="divide-y divide-gray-100">
                    {pendingRequests.map((r) => (
                      <div key={r.id} className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                          <Mail className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{r.student_name || r.student?.name || 'Student'}</p>
                          <p className="text-sm text-gray-500">{r.topic || 'Session Request'}</p>
                          <p className="text-xs text-gray-400">
                            {r.scheduled_at ? new Date(r.scheduled_at).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => acceptSession(r.id)}>
                            Accept
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => rejectSession(r.id)}>
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardBody>
              </div>
            )}

            <div className="Card">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Sessions</h2>
                <Link to="/sessions" className="text-sm text-brand-600 hover:text-brand-700 font-medium">View all</Link>
              </CardHeader>
              <CardBody className="p-0">
                <div className="divide-y divide-gray-100">
                  {upcomingSessions.map((s) => (
                    <div key={s.id} className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                        <Play className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{s.topic || 'Session'}</p>
                        <p className="text-sm text-gray-500">with {s.student_name || s.student?.name || 'Student'}</p>
                        <p className="text-xs text-gray-400">
                          {s.scheduled_at ? new Date(s.scheduled_at).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        {s.status}
                      </span>
                      <Link to={`/session/${s.room_id}`} className="text-brand-600 text-sm font-medium ml-auto">Join</Link>
                    </div>
                  ))}
                  {upcomingSessions.length === 0 && (
                    <div className="p-4 text-center text-gray-500 text-sm">
                      No upcoming sessions.
                    </div>
                  )}
                </div>
              </CardBody>
            </div>
          </div>

          <div className="space-y-6">
            <div className="Card">
              <CardHeader>
                <h2 className="text-lg font-semibold text-gray-900">Mentor Tools</h2>
              </CardHeader>
              <CardBody>
                <div className="space-y-3">
                  <Button onClick={() => navigate('/profile')} className="w-full flex items-center justify-between">
                    <span>Manage Profile & Availability</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/sessions')} className="w-full flex items-center justify-between">
                    <span>Session Management</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardBody>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
