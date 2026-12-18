import { User, Clock, Calendar, ShieldCheck, Link } from 'lucide-react';

export default function SessionHeader({ session }) {
  const {
    room_id,
    status,
    scheduled_at,
    mentor,
    student,
  } = session;

  const statusConfig = {
    pending: { color: 'bg-amber-100 text-amber-700', label: 'Pending' },
    accepted: { color: 'bg-blue-100 text-blue-700', label: 'Accepted' },
    completed: { color: 'bg-green-100 text-green-700', label: 'Completed' },
    rejected: { color: 'bg-red-100 text-red-700', label: 'Rejected' },
    cancelled: { color: 'bg-gray-100 text-gray-700', label: 'Cancelled' },
  };

  const config = statusConfig[status || 'pending'] || statusConfig.pending;
  const scheduledDate = scheduled_at
    ? new Date(scheduled_at).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Not scheduled';

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-4">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 bg-gray-900/50 p-4 rounded-lg border border-gray-700/50">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-4 h-4 text-blue-400" />
              <h3 className="font-semibold text-white">Mentor</h3>
            </div>
            <p className="text-gray-300 text-sm font-medium">{mentor?.name || 'Mentor'}</p>
            <p className="text-xs text-gray-500">{mentor?.expertise?.join(', ') || 'Expertise not specified'}</p>
          </div>
          <div className="flex-1 bg-gray-900/50 p-4 rounded-lg border border-gray-700/50">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-4 h-4 text-brand-400" />
              <h3 className="font-semibold text-white">Student</h3>
            </div>
            <p className="text-gray-300 text-sm font-medium">{student?.name || 'Student'}</p>
            <p className="text-xs text-gray-500">{student?.education || 'Education not specified'}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 bg-gray-900/50 p-3 rounded-lg border border-gray-700/50">
            <Calendar className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500 uppercase">Scheduled</p>
              <p className="text-sm font-medium text-gray-300">{scheduledDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-900/50 p-3 rounded-lg border border-gray-700/50">
            <ShieldCheck className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500 uppercase">Room ID</p>
              <p className="text-xs font-mono text-gray-300">{room_id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-700/50">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
              {config.label}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
