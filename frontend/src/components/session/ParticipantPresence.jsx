import { useEffect, useState } from 'react';
import { User, Clock } from 'lucide-react';

export default function ParticipantPresence({ participants = [] }) {
  const [connectedUsers, setConnectedUsers] = useState([]);

  // Listen for Yjs awareness updates from window (set by YjsMonacoEditor)
  useEffect(() => {
    const handleAwarenessUpdate = (event) => {
      setConnectedUsers(event.detail || []);
    };

    window.addEventListener('yjs-awareness-update', handleAwarenessUpdate);
    return () => {
      window.removeEventListener('yjs-awareness-update', handleAwarenessUpdate);
    };
  }, []);

  const allUsers = [
    { id: 'local', name: 'You', role: 'student', connected: true },
    ...connectedUsers,
  ];

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-gray-400" />
        <h3 className="font-semibold text-white">Participants</h3>
        <span className="ml-auto text-xs font-medium text-gray-500">
          {allUsers.filter(u => u.connected).length} online
        </span>
      </div>
      <div className="space-y-2">
        {allUsers.map((user) => (
          <div
            key={user.id}
            className="flex items-center gap-3 p-2.5 bg-gray-900/50 rounded-lg border border-gray-700/50"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {user.connected ? 'bg-brand-500' : 'bg-gray-600'}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-200">{user.name}</p>
              <p className="text-xs text-gray-500">
                {user.role?.charAt(0).toUpperCase() + user.role.slice(1)}
              </p>
            </div>
            <div className={`
              w-2 h-2 rounded-full transition-colors ${user.connected ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}
            `}></div>
          </div>
        ))}
      </div>
    </div>
  );
}
