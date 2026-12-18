import { useState, useEffect, useCallback } from 'react';
import LocalVideo from './LocalVideo';
import RemoteVideo from './RemoteVideo';
import useWebRTC from './useWebRTC';

export default function VideoCall({
  roomId,
  userId,
  userName,
  userRole,
  signalingUrl = 'ws://localhost:8000/api/sessions/ws/signaling',
}) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitiator, setIsInitiator] = useState(false);
  const [initError, setInitError] = useState(null);

  const {
    localStream,
    remoteStream,
    connectionState,
    isConnected,
    toggleMicrophone,
    toggleCamera,
    cleanup,
    createOffer,
    sendIceCandidates,
  } = useWebRTC({
    roomId,
    userId,
    userName,
    userRole,
    signalingUrl,
    onRemoteStream: (stream) => {
      // Remote stream is handled by useWebRTC state
    },
    onConnectionStateChange: (state) => {
      console.log('WebRTC connection state:', state);
    },
    onError: (err) => {
      console.error('WebRTC error:', err);
      setInitError(err.message);
    },
  });

  // Determine if this user is the initiator (mentor creates offer, student answers)
  // In a 1-on-1 session, we can use userRole to decide
  useEffect(() => {
    if (userRole === 'mentor') {
      setIsInitiator(true);
    }
  }, [userRole]);

  // Handle initialization
  useEffect(() => {
    if (localStream && !isInitialized) {
      setIsInitialized(true);
      setInitError(null);
    }
  }, [localStream, isInitialized]);

  // If we're the initiator and peer connection is ready, create offer
  useEffect(() => {
    if (isInitiator && isInitialized && remoteStream === null) {
      const timer = setTimeout(() => {
        createOffer();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isInitiator, isInitialized, remoteStream, createOffer]);

  // Handle ICE candidates after remote description
  useEffect(() => {
    if (isConnected) {
      sendIceCandidates();
    }
  }, [isConnected, sendIceCandidates]);

  if (initError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-400 p-4">
        <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <h3 className="text-sm font-semibold">WebRTC Error</h3>
        <p className="text-xs text-red-300 max-w-[200px] text-center">{initError}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors"
        >
          Refresh Page
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Local Video - small, bottom left */}
      <div className="relative w-48 h-36 bg-gray-900 rounded-lg overflow-hidden shadow-lg ring-1 ring-gray-700 mt-auto mb-4">
        {localStream ? (
          <LocalVideo stream={localStream} onToggle={toggleCamera} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <svg className="w-8 h-8 mb-1 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17l5 5.002M15 17l5-5.002M15 17l-5 5.002M15 17l-5-5.002M15 17l5-5.002M15 17l5.002-5.002M15 17l-5.002 5.002M15 17l5.002-5.002M15 17l5.002 5.002M15 17l-5.002-5.002" />
            </svg>
            <p className="text-[10px]">Initializing camera...</p>
          </div>
        )}
      </div>

      {/* Remote Video - large, center */}
      <div className="relative flex-1 bg-gray-900 rounded-lg overflow-hidden shadow-lg ring-1 ring-gray-700 flex items-center justify-center">
        {remoteStream ? (
          <RemoteVideo stream={remoteStream} userName={userName || 'Remote User'} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <svg className="w-16 h-16 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17l5 5.002M15 17l5-5.002M15 17l-5 5.002M15 17l-5-5.002M15 17l5-5.002M15 17l5.002-5.002M15 17l-5.002 5.002M15 17l5.002-5.002M15 17l5.002 5.002M15 17l-5.002-5.002" />
            </svg>
            <p className="text-sm font-medium">Waiting for remote participant...</p>
            <p className="text-xs text-gray-600 mt-1">
              {connectionState === 'connecting' ? 'Establishing connection...' : 'Click Join to start call'}
            </p>
          </div>
        )}
      </div>

      {/* Connection status */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800/50 rounded-lg">
        <span className="text-xs font-medium text-gray-300">Connection</span>
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${
            isConnected ? 'bg-green-500' : connectionState === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'
          }`}></span>
          <span className="text-[10px] font-medium text-gray-300 uppercase">
            {isConnected ? 'Connected' : connectionState === 'connecting' ? 'Connecting...' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800/50 rounded-b-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMicrophone}
            className={`p-2 rounded-full transition-colors ${localStream && localStream.getAudioTracks()[0]?.enabled !== false ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}`}
            title="Toggle microphone"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
          <button
            onClick={toggleCamera}
            className={`p-2 rounded-full transition-colors ${localStream && localStream.getVideoTracks()[0]?.enabled !== false ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}`}
            title="Toggle camera"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>
          <button
            onClick={() => window.location.reload()}
            className="p-2 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
            title="Leave call"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
