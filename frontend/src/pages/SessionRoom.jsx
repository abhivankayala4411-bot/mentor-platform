import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, Users, MessageCircle, Copy, RefreshCw, Trash2, Code2 } from 'lucide-react';
import Card from '@/components/common/Card';
import YjsMonacoEditor from '@/components/editor/YjsMonacoEditor';
import VideoCall from '@/components/video/VideoCall';
import SessionHeader from '@/components/session/SessionHeader';
import ParticipantPresence from '@/components/session/ParticipantPresence';
import SessionStatus from '@/components/session/SessionStatus';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';

export default function SessionRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [session, setSession] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [editorStatus, setEditorStatus] = useState('connecting');
  const [documentContent, setDocumentContent] = useState('');
  const [docSaved, setDocSaved] = useState(true);

  // Chat state
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [chatConnectionStatus, setChatConnectionStatus] = useState('connecting');
  const wsRef = useRef(null);
  const docSaveDebounceRef = useRef(null);

  const handleLeave = async () => {
    if (confirm('Are you sure you want to leave this session?')) {
      // Leaving the room must not complete a session on behalf of the student.
      if (user?.role === 'mentor' && session?.status === 'accepted') {
        try {
          await api.post(`/sessions/${session.id}/status`, { status: 'completed' });
        } catch (err) {
          console.error('Failed to update session status:', err);
        }
      }
      navigate('/dashboard');
    }
  };

  // Fetch session details and document content
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const sessionResp = await api.get(`/sessions/room/${roomId}`);
        const sessionData = sessionResp.data;
        const docResp = await api.get(`/sessions/${sessionData.id}/document`);

        setSession(sessionData);
        setDocumentContent(typeof docResp.data.document_content === 'string' ? docResp.data.document_content : '');
        setLanguage(docResp.data.language || 'javascript');
        setDocSaved(true);
      } catch (err) {
        console.error('Failed to fetch session data:', err);
      }
    };

    fetchSession();
  }, [roomId]);

  // Initialize WebSocket chat and fetch history
  useEffect(() => {
    if (!session) return;

    const fetchHistory = async () => {
      try {
        const response = await api.get(`/messages/${session.id}`);
        const history = response.data || [];
        setMessages(
          history.map((m) => ({
            id: m.id,
            senderId: m.sender_id,
            senderName: m.sender_name || 'User',
            senderRole: m.sender_role || 'student',
            message: m.message,
            messageType: m.message_type || 'text',
            timestamp: m.created_at,
          }))
        );
      } catch (err) {
        console.error('Failed to fetch chat history:', err);
      }
    };

    fetchHistory();

    // Connect WebSocket
    const token = localStorage.getItem('sb_access_token');
    if (!token) {
      setChatConnectionStatus('disconnected');
      return;
    }
    const apiBase = api.defaults.baseURL || window.location.origin;
    const wsBase = apiBase.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:').replace(/\/$/, '');
    const wsUrl = new URL(`${wsBase}/messages/ws/chat/${session.id}`);
    wsUrl.searchParams.set('token', token);
    const ws = new WebSocket(wsUrl.toString());
    wsRef.current = ws;

    ws.onopen = () => {
      setChatConnectionStatus('connected');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setMessages((prev) => [...prev, {
          id: data.id || Date.now(),
          senderId: data.sender_id,
          senderName: data.sender_name || 'User',
          senderRole: data.sender_role || 'student',
          message: data.message,
          messageType: data.message_type || 'text',
          timestamp: data.timestamp || new Date().toISOString(),
        }]);
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    ws.onclose = () => {
      setChatConnectionStatus('disconnected');
    };

    ws.onerror = () => {
      setChatConnectionStatus('disconnected');
    };

    return () => {
      ws.close();
    };
  }, [roomId, user, session]);

  // Save document content to backend when it changes (debounced)
  useEffect(() => {
    if (!docSaved && session) {
      if (docSaveDebounceRef.current) {
        clearTimeout(docSaveDebounceRef.current);
      }
      docSaveDebounceRef.current = setTimeout(async () => {
        try {
          await api.post(`/sessions/${session.id}/document`, {
            language,
            document_content: documentContent,
          });
          setDocSaved(true);
        } catch (err) {
          console.error('Failed to save document:', err);
        }
      }, 2000);
    }
  }, [documentContent, language, session, docSaved]);

  const handleEditorChange = useCallback((newValue) => {
    setDocumentContent(newValue);
    setDocSaved(false);
  }, []);

  const handleClear = useCallback(() => {
    if (confirm('Are you sure you want to clear the editor?')) {
      setDocumentContent('');
      setDocSaved(false);
    }
  }, []);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(documentContent).catch((err) => {
      console.error('Failed to copy:', err);
    });
  }, [documentContent]);

  const handleReset = useCallback(() => {
    const defaultContent = language === 'python'
      ? '# Welcome to the collaborative editor\\n# Start typing to write code\\n# Changes sync in real-time with your mentor\\n'
      : '// Welcome to the collaborative editor\\n// Start typing to write code\\n// Changes sync in real-time with your mentor\\n';
    setDocumentContent(defaultContent);
    setDocSaved(false);
  }, [language]);

  // Send chat message
  const sendMessage = useCallback((e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      alert('Chat connection not available. Please try again later.');
      return;
    }

    const messageData = {
      session_id: session.id,
      sender_id: user?.id,
      message: inputValue.trim(),
      message_type: 'text',
    };

    wsRef.current.send(JSON.stringify(messageData));
    setInputValue('');
  }, [inputValue, session, user]);

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage(e);
    }
  };

  const sendCodeSnippet = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      alert('Chat connection not available. Please try again later.');
      return;
    }
    const messageData = {
      session_id: session.id,
      sender_id: user?.id,
      message: documentContent || 'Code snippet shared',
      message_type: 'code',
    };

    wsRef.current.send(JSON.stringify(messageData));
  }, [documentContent, session, user]);

  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isOwnMessage = (senderId) => user?.id === senderId;

  const messageBubble = (msg) => {
    const isOwn = isOwnMessage(msg.senderId);
    const isSystem = msg.messageType === 'system';
    const isCode = msg.messageType === 'code';

    return (
      <div
        key={msg.id}
        className={`flex items-start gap-3 ${isOwn ? 'flex-row-reverse' : ''} mb-4`}
      >
        {!isSystem && (
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold ${
              isOwn ? 'bg-blue-500' : msg.senderRole === 'mentor' ? 'bg-purple-500' : 'bg-brand-500'
            }`}
          >
            {(msg.senderName || 'U').charAt(0).toUpperCase()}
          </div>
        )}
        <div
          className={`max-w-[80%] px-3 py-2 rounded-lg text-sm whitespace-pre-wrap ${
            isSystem
              ? 'text-gray-400 italic text-center mx-auto'
              : isOwn
                ? 'bg-brand-600 text-white rounded-tr-none'
                : isCode
                  ? 'bg-gray-700 text-gray-200 rounded-tl-none'
                  : 'bg-gray-600 text-white rounded-tr-none'
          }`}
        >
          {isCode ? (
            <div className="flex items-start gap-2 mb-1">
              <Code2 className="w-3 h-3 text-gray-400 mr-1" />
              <span className="text-xs text-gray-400 uppercase">Code snippet</span>
            </div>
          ) : null}
          {msg.message}
          <div className={`text-[10px] mt-1 ${
            isOwn ? 'text-right text-brand-300' : isSystem ? 'text-center text-gray-500' : 'text-left text-gray-400'
          }`}>
            {msg.senderName} • {formatTime(msg.timestamp)}
          </div>
        </div>
      </div>
    );
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-bold text-lg">Session Room</h1>
              <p className="text-xs text-gray-400">{roomId}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">In Session</span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* Session Header */}
        <SessionHeader session={session} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-20rem)]">
          {/* LEFT: Video & Participants */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <VideoCall
              roomId={roomId}
              userId={user?.id}
              userName={user?.name || 'User'}
              userRole={user?.role || 'student'}
              signalingUrl={`${(api.defaults.baseURL || window.location.origin).replace(/^http:/, 'ws:').replace(/^https:/, 'wss:').replace(/\/$/, '')}/sessions/ws/signaling`}
            />

            <ParticipantPresence
              participants={[
                { id: 'local', name: user?.name || 'You', role: user?.role || 'student', connected: true },
              ]}
            />

            <SessionStatus session={session} onLeave={handleLeave} />
          </div>

          {/* CENTER: Code Editor */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <Card className="flex-1 bg-gray-800 border-gray-700 flex flex-col">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                  <h3 className="font-semibold text-white">Collaborative Code Editor</h3>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value);
                      setDocSaved(false);
                    }}
                    className="bg-gray-900 border-gray-600 text-white text-sm px-2 py-1 rounded focus:outline-none focus:border-brand-500"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                  </select>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    editorStatus === 'connected' ? 'bg-green-900/50 text-green-400' :
                    editorStatus === 'connecting' ? 'bg-yellow-900/50 text-yellow-400 animate-pulse' :
                    'bg-red-900/50 text-red-400'
                  }`}>
                    {editorStatus === 'connected' ? 'Yjs: Synced' : editorStatus === 'connecting' ? 'Yjs: Connecting...' : 'Yjs: Disconnected'}
                  </span>
                  {!docSaved && (
                    <span className="px-2 py-1 rounded-full bg-amber-900/50 text-amber-400 text-xs font-medium">
                      Unsaved
                    </span>
                  )}
                </div>
              </div>
              <div className="flex-1 relative bg-black">
                <YjsMonacoEditor
                  roomId={roomId}
                  value={documentContent}
                  onContentChange={handleEditorChange}
                  onStatusChange={setEditorStatus}
                  language={language}
                  userName={user?.name || 'User'}
                  userColor="#0ea5e9"
                  height="100%"
                />
                <div className="absolute top-2 right-2 flex gap-2">
                  <button
                    onClick={handleClear}
                    className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs text-white border border-gray-600 transition-colors"
                    title="Clear editor"
                  >
                    <Trash2 className="w-3 h-3 mr-1" /> Clear
                  </button>
                  <button
                    onClick={handleCopy}
                    className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs text-white border border-gray-600 transition-colors"
                    title="Copy code"
                  >
                    <Copy className="w-3 h-3 mr-1" /> Copy
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs text-white border border-gray-600 transition-colors"
                    title="Reset content"
                  >
                    <RefreshCw className="w-3 h-3 mr-1" /> Reset
                  </button>
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT: Chat */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Card className="flex-1 bg-gray-800 border-gray-700 flex flex-col">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-white">Session Chat</h3>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    chatConnectionStatus === 'connected' ? 'bg-green-900/50 text-green-400' :
                    chatConnectionStatus === 'connecting' ? 'bg-yellow-900/50 text-yellow-400 animate-pulse' :
                    'bg-red-900/50 text-red-400'
                  }`}>
                    {chatConnectionStatus === 'connected' ? '● Live' : chatConnectionStatus === 'connecting' ? '● Connecting' : '● Disconnected'}
                  </span>
                </div>
                <Users className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 text-sm py-4">
                    No messages yet. Start the conversation!
                  </div>
                )}
                {messages.map(messageBubble)}
              </div>
              <div className="p-3 border-t border-gray-700 bg-gray-900/50">
                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={inputValue}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    disabled={chatConnectionStatus !== 'connected'}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!inputValue.trim() || chatConnectionStatus !== 'connected'}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={sendCodeSnippet}
                    className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={chatConnectionStatus !== 'connected'}
                    title="Send code snippet"
                  >
                    <Code2 className="w-4 h-4" />
                  </button>
                </form>
                </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
