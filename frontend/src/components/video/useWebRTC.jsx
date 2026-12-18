import { useState, useEffect, useRef, useCallback } from 'react';

export default function useWebRTC({
  roomId,
  userId,
  userName,
  userRole,
  signalingUrl,
  onRemoteStream,
  onConnectionStateChange,
  onError,
}) {
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const signalingWsRef = useRef(null);
  const iceCandidatesRef = useRef([]);
  const remoteDescriptionRef = useRef(null);
  const isInitiatorRef = useRef(false);
  const [connectionState, setConnectionState] = useState('new');
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Get STUN/TURN servers from config
  const getIceServers = useCallback(() => {
    const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    return iceServers;
  }, []);

  // Initialize local media stream
  const initLocalStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error('Error accessing media devices:', err);
      onError?.(err);
      throw err;
    }
  }, [onError]);

  // Create peer connection
  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({
      iceServers: getIceServers(),
      iceCandidatePoolSize: 10,
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        iceCandidatesRef.current.push(event.candidate);
        // Send ICE candidate via signaling
        if (signalingWsRef.current && signalingWsRef.current.readyState === WebSocket.OPEN) {
          signalingWsRef.current.send(JSON.stringify({
            type: 'ice-candidate',
            candidate: event.candidate,
            senderId: userId,
            roomId,
          }));
        }
      }
    };

    pc.onconnectionstatechange = () => {
      setConnectionState(pc.connectionState);
      setIsConnected(pc.connectionState === 'connected');
      onConnectionStateChange?.(pc.connectionState);
    };

    pc.ontrack = (event) => {
      if (event.track && event.streams[0]) {
        remoteStreamRef.current = event.streams[0];
        setRemoteStream(event.streams[0]);
        onRemoteStream?.(event.streams[0]);
      }
    };

    return pc;
  }, [getIceServers, userId, roomId, onRemoteStream, onConnectionStateChange]);

  // Connect signaling WebSocket
  const connectSignaling = useCallback(() => {
    if (signalingWsRef.current) {
      signalingWsRef.current.close();
    }

    const ws = new WebSocket(signalingUrl);
    signalingWsRef.current = ws;

    ws.onopen = () => {
      console.log('Signaling WebSocket connected');
      // Create peer connection after signaling is ready
      const pc = createPeerConnection();
      peerConnectionRef.current = pc;

      // Add local stream tracks to peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      // If we're the initiator, create and send offer
      if (isInitiatorRef.current) {
        createOffer();
      }
    };

    ws.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'offer' && data.senderId !== userId) {
          // Remote peer sent offer - we're the answerer
          isInitiatorRef.current = false;
          const pc = peerConnectionRef.current;
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            ws.send(JSON.stringify({
              type: 'answer',
              sdp: answer.sdp,
              senderId: userId,
              roomId,
            }));
          }
        } else if (data.type === 'answer' && data.senderId !== userId) {
          // Remote peer sent answer - we're the initiator
          const pc = peerConnectionRef.current;
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          }
        } else if (data.type === 'ice-candidate' && data.senderId !== userId) {
          // Remote ICE candidate
          const pc = peerConnectionRef.current;
          if (pc && data.candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (err) {
              console.error('Error adding ICE candidate:', err);
            }
          }
        }
      } catch (err) {
        console.error('Error processing signaling message:', err);
      }
    };

    ws.onclose = () => {
      console.log('Signaling WebSocket closed');
      setIsConnected(false);
    };

    ws.onerror = (err) => {
      console.error('Signaling WebSocket error:', err);
      onError?.(err);
    };

    return ws;
  }, [signalingUrl, userId, roomId, createPeerConnection, onError]);

  // Create and send SDP offer
  const createOffer = useCallback(async () => {
    const pc = peerConnectionRef.current;
    if (!pc) return;

    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);

      if (signalingWsRef.current && signalingWsRef.current.readyState === WebSocket.OPEN) {
        signalingWsRef.current.send(JSON.stringify({
          type: 'offer',
          sdp: offer.sdp,
          senderId: userId,
          roomId,
        }));
      }
    } catch (err) {
      console.error('Error creating offer:', err);
      onError?.(err);
    }
  }, [userId, roomId, onError]);

  // Send ICE candidates after remote description is set
  const sendIceCandidates = useCallback(() => {
    const pc = peerConnectionRef.current;
    const ws = signalingWsRef.current;

    if (!pc || !ws || ws.readyState !== WebSocket.OPEN) return;

    const sendCandidate = (candidate) => {
      ws.send(JSON.stringify({
        type: 'ice-candidate',
        candidate,
        senderId: userId,
        roomId,
      }));
    };

    // Send any queued ICE candidates
    iceCandidatesRef.current.forEach(sendCandidate);
    iceCandidatesRef.current = [];
  }, [userId, roomId]);

  // Initialize everything
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        await initLocalStream();
        signalingWsRef.current = connectSignaling();
      } catch (err) {
        console.error('Failed to initialize WebRTC:', err);
      }
    };

    init();

    return () => {
      mounted = false;
      cleanup();
    };
  }, [roomId, userId, initLocalStream, connectSignaling]);

  // Cleanup
  const cleanup = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (signalingWsRef.current) {
      signalingWsRef.current.close();
      signalingWsRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    setRemoteStream(null);
    setIsConnected(false);
    setConnectionState('new');
  }, []);

  // Toggle microphone
  const toggleMicrophone = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return null;
  }, []);

  // Toggle camera
  const toggleCamera = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return null;
  }, []);

  return {
    localStream,
    remoteStream,
    connectionState,
    isConnected,
    peerConnection: peerConnectionRef.current,
    toggleMicrophone,
    toggleCamera,
    cleanup,
    createOffer,
    sendIceCandidates,
  };
}
