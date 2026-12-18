
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, GraduationCap, Briefcase } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';

const ROLES = [
  {
    value: 'student',
    label: 'Student',
    icon: <GraduationCap className="w-5 h-5" />,
    desc: 'Learn from expert mentors',
  },
  {
    value: 'mentor',
    label: 'Mentor',
    icon: <Briefcase className="w-5 h-5" />,
    desc: 'Share your knowledge',
  },
];

export default function Register() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('student');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const result = await signup(
        formData.name,
        formData.email,
        formData.password,
        selectedRole
      );

      if (result?.needsEmailConfirmation) {
        setSuccess(
          'Account created successfully! Please check your email and confirm your account before logging in.'
        );
        return;
      }

      navigate('/dashboard');
    } catch (err) {
      setError(
        err.message || 'Registration failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="max-w-2xl w-full">

        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-lg">M</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Create your account
          </h2>

          <p className="text-gray-600">
            Join as a student or mentor
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {ROLES.map((role) => (
            <button
              key={role.value}
              type="button"
              onClick={() => {
                setSelectedRole(role.value);
                setFormData({
                  ...formData,
                  role: role.value,
                });
              }}
              className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                selectedRole === role.value
                  ? 'bg-brand-50 border-brand-600'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  selectedRole === role.value
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100'
                }`}
              >
                {role.icon}
              </div>

              <div className="text-left">
                <div className="font-semibold text-gray-900">
                  {role.label}
                </div>

                <div className="text-xs text-gray-500">
                  {role.desc}
                </div>
              </div>
            </button>
          ))}
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="p-6">

            <Input
              label="Full name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <Input
              label="Email address"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <Input
              label="Password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-600 mb-6 border border-gray-200 flex items-center">
              <BadgeCheck className="w-4 h-4 mr-2 text-green-600 shrink-0" />
              Secure authentication powered by Supabase
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm mb-4">
                {success}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>

            <p className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                Sign in
              </Link>
            </p>

          </form>
        </Card>
      </div>
    </div>
  );
}
