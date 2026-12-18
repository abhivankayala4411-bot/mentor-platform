import { describe, test, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Session Room Page', () => {
  test('SessionRoom component file exists', () => {
    const sessionRoomPath = path.resolve(__dirname, '../SessionRoom.jsx');
    expect(fs.existsSync(sessionRoomPath)).toBe(true);
  });

  test('YjsMonacoEditor component file exists', () => {
    const editorPath = path.resolve(__dirname, '../../components/editor/YjsMonacoEditor.jsx');
    expect(fs.existsSync(editorPath)).toBe(true);
  });
});
