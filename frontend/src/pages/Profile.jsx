import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Edit, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';

export default function Profile() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    education: '',
    interests: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = (e) => {
    e.preventDefault();
    alert('Profile saved (Supabase integration in Phase 3).');
    setEditing(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-3">
          <Link to="/dashboard" className="text-brand-600 hover:text-brand-700 text-sm font-medium flex items-center gap-1">
            <ArrowRight className="w-4 h-4" /> Back to dashboard
          </Link>
        </div>

        <Card className="mb-8">
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-brand-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{user?.name || 'User'}</h2>
                  <p className="text-brand-600 font-medium capitalize">{user?.role || 'user'}</p>
                  <p className="text-sm text-gray-500">{user?.email}</p>
                </div>
              </div>
              <div className="flex gap-2 w-full lg:w-auto justify-end lg:ml-0">
                <Button variant="outline" onClick={() => setEditing(true)} className="flex items-center gap-2">
                  <Edit className="w-4 h-4" /> Edit Profile
                </Button>
              </div>
            </div>

            {!editing && (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Email</p>
                  <p className="text-gray-900">{user?.email}</p>
                </div>
                {user?.role === 'student' && (
                  <>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Education</p>
                      <p className="text-gray-600">{formData.education || 'Not specified'}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Interests</p>
                      <p className="text-gray-600">{formData.interests || 'Not specified'}</p>
                    </div>
                  </>
                )}
                {user?.role === 'mentor' && (
                  <>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Expertise</p>
                      <p className="text-gray-600">Python, Machine Learning, Data Science</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Experience</p>
                      <p className="text-gray-600">5 years</p>
                    </div>
                  </>
                )}
              </div>
            )}

            {editing && (
              <form onSubmit={handleSave} className="mt-6 space-y-4">
                <Input label="Full name" name="name" value={formData.name} onChange={handleChange} required />
                <Input label="Email" name="email" type="email" value={formData.email} onChange={handleChange} required />
                {user?.role === 'student' && (
                  <>
                    <Input label="Education" name="education" value={formData.education} onChange={handleChange} />
                    <Input label="Interests (comma-separated)" name="interests" value={formData.interests} onChange={handleChange} />
                  </>
                )}
                <div className="flex gap-3">
                  <Button type="submit" variant="primary">Save Changes</Button>
                  <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
