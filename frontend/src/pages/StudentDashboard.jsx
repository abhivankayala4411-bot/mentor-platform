import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Users, Clock, CheckCircle, Loader2, Play, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import Button from '@/components/common/Button';
import Card, { CardHeader, CardBody, CardFooter } from '@/components/common/Card';

export default function StudentDashboard() {
  const { user, isStudent } = useAuth();
  const [stats, setStats] = useState({ mentors: 0, upcoming: 0, pending: 0, completed: 0 });
  const [recentMentors, setRecentMentors] = useState([]);
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch mentors
        const mentorsResponse = await api.get('/mentors');
        const mentors = mentorsResponse.data.mentors || [];
        setRecentMentors(mentors.slice(0, 3));
        setStats((prev) => ({ ...prev, mentors: mentors.length }));

        // Fetch sessions
        const sessionsResponse = await api.get('/sessions');
        const sessions = sessionsResponse.data || [];
        const accepted = sessions.filter((s) => s.status === 'accepted');
        const pending = sessions.filter((s) => s.status === 'pending');
        const completed = sessions.filter((s) => s.status === 'completed');

        setUpcomingSessions(accepted.slice(0, 2));
        setStats((prev) => ({
          ...prev,
          upcoming: accepted.length,
          pending: pending.length,
          completed: completed.length,
        }));
      } catch (err) {
        setError('Failed to load dashboard data. Please try again later.');
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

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
            <p className="text-gray-600">Here's what's happening with your mentoring sessions.</p>
          </div>
          <Link to="/mentors" className="btn-primary flex items-center gap-2">
            Browse Mentors <ArrowRight className="w-4 h-4" />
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
              mentors: { label: 'Available Mentors', icon: <Users className="w-5 h-5 text-brand-600" />, color: 'bg-brand-50' },
              upcoming: { label: 'Upcoming Sessions', icon: <Clock className="w-5 h-5 text-blue-600" />, color: 'bg-blue-50' },
              pending: { label: 'Pending Requests', icon: <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />, color: 'bg-amber-50' },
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
            <div className="Card">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Recommended Mentors</h2>
                <Link to="/mentors" className="text-sm text-brand-600 hover:text-brand-700 font-medium">View all</Link>
              </CardHeader>
              <CardBody className="p-0">
                <div className="divide-y divide-gray-100">
                  {recentMentors.map((m) => (
                    <div key={m.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors cursor-pointer">
                      <img src={m.profile_image || `https://ui-avatars.com/api/?name=${m.name}&background=random`} alt={m.name} className="w-10 h-10 rounded-full object-cover" />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{m.name}</p>
                        <p className="text-sm text-gray-500">{(m.expertise || []).join(', ')}</p>
                        <p className="text-xs text-gray-400">{m.experience || 0} years experience</p>
                      </div>
                      <Link to={`/mentors/${m.id}`} className="text-brand-600 text-sm font-medium">View profile</Link>
                    </div>
                  ))}
                  {recentMentors.length === 0 && (
                    <div className="p-4 text-center text-gray-500 text-sm">
                      No mentors available.
                    </div>
                  )}
                </div>
              </CardBody>
            </div>

            <div className="Card">
              <CardHeader>
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Sessions</h2>
              </CardHeader>
              <CardBody className="p-0">
                <div className="divide-y divide-gray-100">
                  {upcomingSessions.map((s) => (
                    <div key={s.id} className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <Play className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{s.topic || 'Session'}</p>
                        <p className="text-sm text-gray-500">with {s.student_name || s.mentor_name || 'Mentor'}</p>
                        <p className="text-xs text-gray-400">
                          {s.scheduled_at ? new Date(s.scheduled_at).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {s.status}
                      </span>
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
                <h2 className="text-lg font-semibold text-gray-900">Quick Access</h2>
              </CardHeader>
              <CardBody>
                <div className="space-y-3">
                  <Button onClick={() => navigate('/mentors')} className="w-full flex items-center justify-between">
                    <span>Browse Available Mentors</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/profile')} className="w-full flex items-center justify-between">
                    <span>Update Profile</span>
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
