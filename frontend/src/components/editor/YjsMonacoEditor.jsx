import { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';
import { Awareness } from 'y-protocols/awareness';

export default function YjsMonacoEditor({
  roomId,
  language = 'javascript',
  userName = 'User',
  userColor = '#0ea5e9',
  height = '100%',
  value = '',
  onContentChange,
  onStatusChange,
}) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const providerRef = useRef(null);
  const docRef = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [connectedUsers, setConnectedUsers] = useState([]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create Yjs document
    const doc = new Y.Doc();
    docRef.current = doc;

    // Create shared text type
    const ytext = doc.getText('monaco');

    // Create awareness
    const awareness = new Awareness(doc);
    awareness.setLocalState({
      user: userName,
      color: userColor,
    });

    // Connect to WebSocket provider
    const provider = new WebsocketProvider(
      import.meta.env.VITE_YJS_WS_URL || 'ws://localhost:3001',
      roomId,
      doc,
      { awareness }
    );
    providerRef.current = provider;

    // Connection status handling
    provider.on('status', (event) => {
      setConnectionStatus(event.status);
    });

    // Awareness updates for connected users
    awareness.on('update', () => {
      const users = Array.from(awareness.getStates().entries())
        .filter(([clientId]) => clientId !== awareness.clientID)
        .map(([, state]) => state);
      setConnectedUsers(users);
    });

    const handleYTextChange = () => onContentChange?.(ytext.toString());
    ytext.observe(handleYTextChange);

    // Initialize Monaco Editor after Yjs is synced
    const initMonaco = async () => {
      await provider.synced;

      try {
        // Load Monaco only when a collaborative session editor is opened.
        // This keeps the multi-megabyte editor runtime out of the initial app bundle.
        const monaco = await import('monaco-editor');
        if (ytext.length === 0 && valueRef.current) ytext.insert(0, valueRef.current);
        const editor = monaco.editor.create(containerRef.current, {
          value: ytext.toString() || '',
          language,
          theme: 'vs-dark',
          automaticLayout: true,
          minimap: { enabled: true },
          lineNumbers: 'on',
          wordWrap: 'on',
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Consolas', 'Monaco', monospace",
          lineHeight: 1.6,
          tabSize: 2,
          insertSpaces: true,
          cursorBlinking: 'expand',
          cursorStyle: 'line',
          roundedSelection: false,
          scrollBeyondLastLine: false,
          contextmenu: true,
          quickSuggestions: true,
          parameterHints: { enabled: true },
          readOnly: false,
        });

        editorRef.current = editor;

        // Bind Y.Text to Monaco using MonacoBinding from y-monaco
        const monacoModel = editor.getModel();
        const binding = new MonacoBinding(ytext, monacoModel, new Set([editor]), awareness);
        editorRef.current._yMonacoBinding = binding;

        // Focus editor
        editor.focus();
      } catch (err) {
        console.error('Monaco Editor initialization error:', err);
      }
    };

    if (provider.synced) {
      initMonaco();
    } else {
      provider.once('synced', initMonaco);
    }

    // Cleanup
    return () => {
      ytext.unobserve(handleYTextChange);
      if (editorRef.current) {
        editorRef.current.dispose();
        editorRef.current = null;
      }
      if (providerRef.current) {
        providerRef.current.destroy();
        providerRef.current = null;
      }
      if (docRef.current) {
        docRef.current.destroy();
        docRef.current = null;
      }
    };
  }, [roomId, language, userName, userColor, onContentChange]);

  useEffect(() => {
    onStatusChange?.(connectionStatus);
  }, [connectionStatus, onStatusChange]);

  // Keep toolbar actions and the persisted document state in sync with Yjs.
  useEffect(() => {
    const ytext = docRef.current?.getText('monaco');
    if (!ytext || ytext.toString() === value) return;
    if (ytext.length) ytext.delete(0, ytext.length);
    if (value) ytext.insert(0, value);
  }, [value, roomId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      style={{ height }}
    >
      {connectionStatus === 'connecting' && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-gray-400 z-10">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-600"></div>
            <span className="text-xs">Connecting to collaboration server...</span>
          </div>
        </div>
      )}
      {connectionStatus === 'disconnected' && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-red-400 z-10">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs">Disconnected from collaboration server</span>
          </div>
        </div>
      )}
      {connectedUsers.length > 0 && (
        <div className="absolute top-2 left-2 flex items-center gap-2 bg-gray-900/80 backdrop-blur px-3 py-1 rounded-lg text-xs text-gray-300 z-20">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-400"></span>
            {connectedUsers.length} other user{connectedUsers.length > 1 ? 's' : ''} editing
          </span>
        </div>
      )}
    </div>
  );
}
