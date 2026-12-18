import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Mail, Clock, ArrowRight } from 'lucide-react';
import { api } from '@/services/api';
import Card from '@/components/common/Card';

export default function MentorProfile() {
  const { id } = useParams();
  const [mentor, setMentor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMentor = async () => {
      try {
        const response = await api.get(`/mentors/${id}`);
        setMentor(response.data);
      } catch (err) {
        setError('Failed to load mentor profile. Please try again later.');
        console.error('Fetch mentor error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMentor();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (error || !mentor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600">{error || 'Mentor not found.'}</p>
          <Link to="/mentors" className="btn-primary mt-4">Back to Mentors</Link>
        </div>
      </div>
    );
  }

  const imageUrl = mentor.profile_image || `https://ui-avatars.com/api/?name=${mentor.name}&background=random`;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/mentors" className="text-sm text-brand-600 hover:text-brand-700 font-medium mb-4 inline-block">
          <ArrowRight className="w-4 h-4 inline mr-1" /> Back to mentors
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <Card className="mb-6">
              <div className="p-6 text-center">
                <img src={imageUrl} alt={mentor.name} className="w-24 h-24 rounded-full mx-auto mb-4 object-cover border-4 border-white shadow-lg" />
                <h2 className="text-xl font-bold text-gray-900">{mentor.name}</h2>
                <p className="text-brand-600 font-medium mb-2">{mentor.email}</p>
                <div className="flex items-center justify-center gap-1 text-sm text-yellow-600 mb-4">
                  <span>★ {(mentor.rating || 4.9).toFixed(1)}</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mb-6">
                  <span>{mentor.experience || 0} years experience</span>
                </div>
                <Link to="/book" className="btn-primary w-full py-2">Book a Session</Link>
              </div>
            </Card>

            <Card>
              <div className="p-6">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Availability</h3>
                <p className="text-gray-600 mb-4">{mentor.availability || 'Not specified'}</p>
                <div className="flex items-center gap-3 mb-4">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{mentor.email}</span>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="Card">
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">About</h3>
                <p className="text-gray-600 leading-relaxed mb-6">{mentor.description || 'No description available.'}</p>
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3">Skills & Expertise</h4>
                <div className="flex flex-wrap gap-2">
                  {(mentor.expertise || []).map((skill) => (
                    <span key={skill} className="px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 text-sm font-medium border border-brand-100">{skill}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="Card">
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Session Experience</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <div className="text-2xl font-bold text-gray-900">0</div>
                    <div className="text-xs text-gray-500 uppercase">Total Sessions</div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <div className="text-2xl font-bold text-gray-900">{parseFloat(mentor.rating || 4.9).toFixed(1)}</div>
                    <div className="text-xs text-gray-500 uppercase">Avg Rating</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
