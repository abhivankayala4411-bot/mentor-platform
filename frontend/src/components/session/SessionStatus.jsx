import { useState } from 'react';
import { Play, X, CheckCircle, Loader2, RefreshCw } from 'lucide-react';
import { api } from '@/services/api';

export default function SessionStatus({ session, onLeave }) {
  const [status, setStatus] = useState(session?.status || 'pending');
  const [updating, setUpdating] = useState(false);

  const statusConfig = {
    pending: { color: 'bg-amber-100 text-amber-700', icon: <Loader2 className="w-4 h-4" />, label: 'Pending' },
    accepted: { color: 'bg-blue-100 text-blue-700', icon: <CheckCircle className="w-4 h-4" />, label: 'Accepted' },
    completed: { color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-4 h-4" />, label: 'Completed' },
    rejected: { color: 'bg-red-100 text-red-700', icon: <X className="w-4 h-4" />, label: 'Rejected' },
    cancelled: { color: 'bg-gray-100 text-gray-700', icon: <X className="w-4 h-4" />, label: 'Cancelled' },
  };

  const config = statusConfig[status || 'pending'] || statusConfig.pending;

  const handleLeave = async () => {
    if (window.confirm('Are you sure you want to leave this session?')) {
      setUpdating(true);
      try {
        // Mark session as completed when leaving
        await api.post(`/sessions/${session.id}/status`, { status: 'completed' });
        setStatus('completed');
      } catch (err) {
        console.error('Failed to update session status:', err);
      } finally {
        setUpdating(false);
      }
    }
  };

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-white">Session Status</h3>
        <span className="text-xs font-medium text-gray-500">Room: {session?.room_id}</span>
      </div>
      
      <div className="flex items-center gap-3 mb-4">
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
          {config.icon} {config.label}
        </span>
        {updating && (
          <div className="w-3 h-3 border-2 border-current border-gray-700 rounded-full animate-spin"></div>
        )}
      </div>

      <div className="space-y-2">
        <button
          onClick={handleLeave}
          disabled={updating}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-700 bg-gray-900/50 text-white text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Leave Session
          </span>
        </button>
        
        <button
          onClick={() => window.location.reload()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-700 bg-gray-900/50 text-gray-300 text-sm font-medium hover:bg-gray-800 transition-colors"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </button>
      </div>
    </div>
  );
}
