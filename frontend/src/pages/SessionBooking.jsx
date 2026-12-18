
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';

export default function SessionBooking() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mentors, setMentors] = useState([]);
  const [formData, setFormData] = useState({
    mentorId: '',
    date: '',
    time: '',
    topic: '',
  });

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mentorsLoading, setMentorsLoading] = useState(true);

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        const response = await api.get('/mentors');
        setMentors(response.data.mentors || []);
      } catch (err) {
        console.error('Fetch mentors error:', err);
      } finally {
        setMentorsLoading(false);
      }
    };

    fetchMentors();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.mentorId || !formData.date || !formData.time || !formData.topic) {
      setError('Please fill in all fields.');
      return;
    }

    if (!user?.id) {
      setError('Please login before booking a session.');
      return;
    }

    setIsLoading(true);

    try {
      const scheduledAt = new Date(
        `${formData.date}T${formData.time}:00`
      ).toISOString();

      const response = await api.post('/sessions', {
        mentor_id: formData.mentorId,
        student_id: user.id,
        scheduled_at: scheduledAt,
      });

      if (!response.data?.room_id) {
        throw new Error('Session was created, but no room ID was returned.');
      }

      navigate(`/session/${response.data.room_id}`);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Failed to send session request. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (mentorsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Book a Session
          </h1>
          <p className="text-gray-600">
            Schedule a one-on-one mentoring session with your chosen mentor.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit}>
            <div className="p-6">

              <Input
                label="Select Mentor"
                type="text"
                placeholder="Choose a mentor"
                value={formData.mentorId}
                onChange={handleChange}
                name="mentorId"
                required
                list="mentor-list"
              />

              <datalist id="mentor-list">
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} - {(m.expertise || []).join(', ')}
                  </option>
                ))}
              </datalist>

              <div className="grid md:grid-cols-2 gap-4">
                <Input
                  label="Date"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                />

                <Input
                  label="Time"
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  required
                />
              </div>

              <Input
                label="Session Topic / Goals"
                type="text"
                placeholder="e.g., Help with Python debugging, React project review"
                name="topic"
                value={formData.topic}
                onChange={handleChange}
                required
              />

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mt-6">
                <div className="flex items-start gap-3">
                  <Play className="w-5 h-5 text-brand-600 mt-0.5" />

                  <div>
                    <p className="font-medium text-gray-900">
                      What happens next?
                    </p>

                    <p className="text-sm text-gray-600 mt-1">
                      Your request will be sent to the mentor. Once they
                      accept, a unique session room will be available where
                      you can collaborate on code, chat, and video call.
                    </p>
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full mt-6"
                disabled={isLoading}
              >
                {isLoading ? 'Sending request...' : 'Send Session Request'}
              </Button>

            </div>
          </form>
        </Card>

      </div>
    </div>
  );
}
