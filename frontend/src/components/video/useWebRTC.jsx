import { useState, useEffect, useRef, useCallback } from 'react';

export default function useWebRTC({ roomId, userId, userRole, signalingUrl, onRemoteStream, onConnectionStateChange, onError }) {
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const signalingWsRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const [connectionState, setConnectionState] = useState('new');
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const getIceServers = useCallback(() => {
    const stunUrls = (import.meta.env.VITE_STUN_SERVERS || 'stun:stun.l.google.com:19302')
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean);
    const servers = stunUrls.map((url) => ({ urls: url }));
    const turnUrl = import.meta.env.VITE_TURN_SERVER;
    if (turnUrl) {
      servers.push({
        urls: turnUrl,
        username: import.meta.env.VITE_TURN_USERNAME || '',
        credential: import.meta.env.VITE_TURN_CREDENTIAL || '',
      });
    }
    return servers;
  }, []);

  const createOffer = useCallback(async () => {
    const pc = peerConnectionRef.current;
    if (!pc || pc.signalingState !== 'stable') return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (signalingWsRef.current?.readyState === WebSocket.OPEN) {
        signalingWsRef.current.send(JSON.stringify({ type: 'offer', sdp: pc.localDescription, roomId, senderId: userId }));
      }
    } catch (error) {
      onError?.(error);
    }
  }, [roomId, userId, onError]);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: getIceServers(), iceCandidatePoolSize: 10 });
    localStreamRef.current?.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current));
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && signalingWsRef.current?.readyState === WebSocket.OPEN) {
        signalingWsRef.current.send(JSON.stringify({ type: 'ice-candidate', candidate, roomId, senderId: userId }));
      }
    };
    pc.ontrack = event => {
      const stream = event.streams?.[0];
      if (stream) {
        remoteStreamRef.current = stream;
        setRemoteStream(stream);
        onRemoteStream?.(stream);
      }
    };
    pc.onconnectionstatechange = () => {
      setConnectionState(pc.connectionState);
      setIsConnected(pc.connectionState === 'connected');
      onConnectionStateChange?.(pc.connectionState);
    };
    peerConnectionRef.current = pc;
    return pc;
  }, [getIceServers, roomId, userId, onRemoteStream, onConnectionStateChange]);

  useEffect(() => {
    let disposed = false;
    let ws;
    const init = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera and microphone require HTTPS or localhost.');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (disposed) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);

        const token = localStorage.getItem('sb_access_token');
        if (!token) throw new Error('Please sign in again to start a video session.');
        const url = new URL(signalingUrl, window.location.href);
        url.searchParams.set('token', token);
        ws = new WebSocket(url.toString());
        signalingWsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'join', roomId, senderId: userId }));
        };
        ws.onmessage = async event => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'ready') {
              const pc = createPeerConnection();
              if (userRole === 'mentor') await createOffer();
            } else if (data.type === 'offer') {
              const pc = peerConnectionRef.current || createPeerConnection();
              await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              ws.send(JSON.stringify({ type: 'answer', sdp: pc.localDescription, roomId, senderId: userId }));
              for (const candidate of pendingCandidatesRef.current) await pc.addIceCandidate(candidate);
              pendingCandidatesRef.current = [];
            } else if (data.type === 'answer') {
              const pc = peerConnectionRef.current;
              if (pc) {
                await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
                for (const candidate of pendingCandidatesRef.current) await pc.addIceCandidate(candidate);
                pendingCandidatesRef.current = [];
              }
            } else if (data.type === 'ice-candidate' && data.candidate) {
              const candidate = new RTCIceCandidate(data.candidate);
              const pc = peerConnectionRef.current;
              if (pc?.remoteDescription) await pc.addIceCandidate(candidate);
              else pendingCandidatesRef.current.push(candidate);
            } else if (data.type === 'error') {
              throw new Error(data.message || 'Signaling server error');
            }
          } catch (error) {
            console.error('Signaling message error:', error);
            onError?.(error);
          }
        };
        ws.onerror = error => onError?.(error);
        ws.onclose = () => setIsConnected(false);
      } catch (error) {
        if (!disposed) {
          console.error('WebRTC initialization failed:', error);
          onError?.(error);
        }
      }
    };
    init();

    return () => {
      disposed = true;
      ws?.close();
      if (signalingWsRef.current === ws) signalingWsRef.current = null;
      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
      localStreamRef.current?.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
      remoteStreamRef.current = null;
      pendingCandidatesRef.current = [];
      setLocalStream(null);
      setRemoteStream(null);
      setIsConnected(false);
      setConnectionState('new');
    };
  }, [roomId, userId, userRole, signalingUrl, createPeerConnection, createOffer, onError]);

  const toggleMicrophone = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return null;
    track.enabled = !track.enabled;
    return track.enabled;
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return null;
    track.enabled = !track.enabled;
    return track.enabled;
  }, []);

  return { localStream, remoteStream, connectionState, isConnected, peerConnection: peerConnectionRef.current, toggleMicrophone, toggleCamera, cleanup: () => {}, createOffer, sendIceCandidates: () => {} };
}
