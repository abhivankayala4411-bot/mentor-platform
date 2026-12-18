import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock } from 'lucide-react';
import { api } from '@/services/api';
import Card from '@/components/common/Card';

export default function MentorDiscovery() {
  const [mentors, setMentors] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        const response = await api.get('/mentors');
        setMentors(response.data.mentors || []);
      } catch (err) {
        setError('Failed to load mentors. Please try again later.');
        console.error('Fetch mentors error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMentors();
  }, []);

  const filtered = mentors.filter((m) => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
      (m.expertise || []).some((e) => e.toLowerCase().includes(search.toLowerCase()));
    const matchesFilter = filter === 'all' || (m.expertise || []).includes(filter);
    return matchesSearch && matchesFilter;
  });

  const expertiseOptions = [...new Set(mentors.flatMap((m) => (m.expertise || [])))];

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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Find a Mentor</h1>
          <p className="text-gray-600 mt-2">Browse expert mentors and book a one-on-one session.</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-4 mb-8 items-end">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-field"
          >
            <option value="all">All skills</option>
            {expertiseOptions.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((mentor) => (
            <Card key={mentor.id} className="hover:shadow-md transition-shadow group">
              <div className="relative h-48 overflow-hidden">
                <img src={mentor.profile_image || `https://ui-avatars.com/api/?name=${mentor.name}&background=random`} alt={mentor.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-md text-xs font-medium text-gray-700 shadow-sm">
                  ${(mentor.hourlyRate || 45)}/hr
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <img src={mentor.profile_image || `https://ui-avatars.com/api/?name=${mentor.name}&background=random`} alt={mentor.name} className="w-10 h-10 rounded-full object-cover border-2 border-white" />
                  <div>
                    <h3 className="font-semibold text-gray-900">{mentor.name}</h3>
                    <p className="text-sm text-gray-500">{mentor.email}</p>
                  </div>
                </div>
                <div className="flex gap-2 mb-3">
                  {(mentor.expertise || []).slice(0, 3).map((skill) => (
                    <span key={skill} className="px-2 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600">{skill}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-sm">
                    <span className="text-yellow-500">★ {(mentor.rating || 4.9).toFixed(1)}</span>
                    <span className="text-gray-500">({mentor.experience || 0} yrs)</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">${(mentor.hourlyRate || 45)}/hr</span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">{mentor.description || 'No description available.'}</p>
                <div className="flex items-center gap-1 text-xs text-gray-400 mb-4">
                  <Clock className="w-3 h-3" />
                  <span>{mentor.availability || 'Availability not specified'}</span>
                </div>
                <Link to={`/mentors/${mentor.id}`} className="btn-primary w-full text-center py-2">
                  View Profile
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
