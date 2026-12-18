import { useEffect, useRef } from 'react';

export default function RemoteVideo({ stream, userName }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative w-full h-full bg-gray-900 overflow-hidden flex items-center justify-center">
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-gray-500">
          <svg className="w-12 h-12 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17l5 5.002M15 17l5-5.002M15 17l-5 5.002M15 17l-5-5.002M15 17l5-5.002M15 17l5.002-5.002M15 17l-5.002 5.002M15 17l5.002-5.002M15 17l5.002 5.002M15 17l-5.002-5.002" />
          </svg>
          <p className="text-sm font-medium">{userName || 'Remote User'}</p>
          <p className="text-xs text-gray-600">Waiting for video...</p>
        </div>
      )}
      {stream && (
        <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
          {userName || 'Remote User'}
        </div>
      )}
    </div>
  );
}
