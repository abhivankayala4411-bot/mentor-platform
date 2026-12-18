import { useEffect, useRef, useState, useCallback } from 'react';
import * as monaco from 'monaco-editor';

export default function MonacoEditor({
  language = 'javascript',
  value = '',
  onChange,
  readOnly = false,
  height = '100%',
  theme = 'vs-dark',
}) {
  const editorRef = useRef(null);
  const containerRef = useRef(null);
  const [editorStatus, setEditorStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const isUpdatingRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    // Ensure Monaco is available
    if (typeof monaco === 'undefined') {
      setEditorStatus('error');
      return;
    }

    try {
      const editor = monaco.editor.create(containerRef.current, {
        value: value || '',
        language,
        theme,
        readOnly,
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
      });

      editorRef.current = editor;
      setEditorStatus('ready');

      // Handle content changes from user typing
      editor.onDidChangeModelContent((event) => {
        if (isUpdatingRef.current) return; // Prevent loops when updating programmatically
        const newValue = editor.getValue();
        if (onChange) {
          onChange(newValue);
        }
      });

      // Cleanup on unmount
      return () => {
        editor.dispose();
        editorRef.current = null;
      };
    } catch (err) {
      console.error('Monaco Editor initialization error:', err);
      setEditorStatus('error');
    }
  }, []); // Only run once on mount

  // Update editor content when value prop changes (from parent or collaboration)
  useEffect(() => {
    if (editorRef.current && !isUpdatingRef.current) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        isUpdatingRef.current = true;
        editorRef.current.setValue(value || '');
        editorRef.current.pushUndoStop();
        isUpdatingRef.current = false;
      }
    }
  }, [value]);

  // Update language when prop changes
  useEffect(() => {
    if (editorRef.current) {
      monaco.editor.setModelLanguage(editorRef.current.getModel(), language);
    }
  }, [language]);

  // Update readOnly state
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({ readOnly });
    }
  }, [readOnly]);

  // Focus editor when component mounts
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
  }, []);

  const editorInstance = useCallback(() => editorRef.current, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      style={{ height }}
    >
      {editorStatus === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-gray-400">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-600"></div>
            <span className="text-xs">Loading editor...</span>
          </div>
        </div>
      )}
      {editorStatus === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-red-400">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs">Editor failed to load</span>
          </div>
        </div>
      )}
    </div>
  );
}
