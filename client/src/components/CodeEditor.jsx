import { useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useTheme } from '../context/ThemeContext.jsx';
import { Loading } from './PageState.jsx';
import { monacoSepia, monacoThemeName } from '../lib/editorThemes.js';
import { EDITOR_SIZE, useStoredNumber } from '../lib/storedNumber.js';

const languageOf = (path) =>
  /\.(jsx?|mjs)$/.test(path) ? 'javascript' : /\.tsx?$/.test(path) ? 'typescript'
    : /\.css$/.test(path) ? 'css' : /\.html$/.test(path) ? 'html' : /\.json$/.test(path) ? 'json' : /\.py$/.test(path) ? 'python' : 'plaintext';

// Monaco (the VS Code editor) with file tabs.
// files: { path: code }. onRun is bound to Ctrl/Cmd+Enter inside the editor.
export default function CodeEditor({ files, activePath, onSelect, onChange, onRun, height = '100%' }) {
  const { theme } = useTheme();
  const [fontSize] = useStoredNumber(EDITOR_SIZE.key, EDITOR_SIZE);
  const onRunRef = useRef(onRun);
  useEffect(() => {
    onRunRef.current = onRun;
  }, [onRun]);

  const paths = Object.keys(files);
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
      {paths.length > 1 || onSelect ? (
        <div className="flex gap-1 border-b border-slate-200 bg-slate-100 px-2 pt-1 dark:border-slate-800 dark:bg-slate-900" role="tablist">
          {paths.map((p) => (
            <button key={p} role="tab" aria-selected={p === activePath} onClick={() => onSelect?.(p)}
              className={`min-h-6 rounded-t-md px-3 py-1 font-mono max-md:min-h-11 text-xs ${p === activePath
                ? 'bg-surface dark:bg-[#1e1e1e]' : 'muted hover:text-slate-900 dark:hover:text-white'}`}>
              {p.replace(/^\//, '')}
            </button>
          ))}
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
        <Editor
          height={height}
          path={activePath}
          language={languageOf(activePath)}
          value={files[activePath] ?? ''}
          theme={monacoThemeName(theme)}
          beforeMount={(monaco) => monaco.editor.defineTheme('sepia', monacoSepia)}
          loading={<Loading label="Loading editor..." />}
          onChange={(value) => onChange(activePath, value ?? '')}
          onMount={(editor, monaco) => {
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => onRunRef.current?.());
          }}
          options={{ minimap: { enabled: false }, fontSize, fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, monospace", scrollBeyondLastLine: false, tabSize: 2, automaticLayout: true }}
        />
      </div>
    </div>
  );
}
