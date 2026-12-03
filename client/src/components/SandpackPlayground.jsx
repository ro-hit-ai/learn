import { useEffect, useRef } from 'react';
import {
  SandpackCodeEditor, SandpackConsole, SandpackLayout, SandpackPreview, SandpackProvider, useSandpack,
} from '@codesandbox/sandpack-react';
import { useTheme } from '../context/ThemeContext.jsx';

// Reports edits of the lesson's own files back to the page (for autosave),
// and re-runs the preview when the Run button is pressed.
function Bridge({ paths, onChange, runSignal }) {
  const { sandpack } = useSandpack();
  const last = useRef(null);

  useEffect(() => {
    const current = Object.fromEntries(paths.map((p) => [p, sandpack.files[p]?.code ?? '']));
    const json = JSON.stringify(current);
    if (last.current !== null && last.current !== json) onChange(current);
    last.current = json;
  }, [sandpack.files, paths, onChange]);

  useEffect(() => {
    if (runSignal > 0) sandpack.runSandpack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignal]);

  return null;
}

// React live preview that runs fully in the browser.
export default function SandpackPlayground({ files, onChange, runSignal }) {
  const { theme } = useTheme();
  const paths = Object.keys(files);
  return (
    <SandpackProvider template="react" files={files} theme={theme === 'dark' ? 'dark' : 'light'}
      options={{ visibleFiles: paths, activeFile: paths[0], recompileDelay: 500 }}>
      <Bridge paths={paths} onChange={onChange} runSignal={runSignal} />
      <div className="flex h-full min-h-0 flex-col gap-2">
        <SandpackLayout style={{ flex: 1, minHeight: 0 }}>
          <SandpackCodeEditor showTabs showLineNumbers style={{ height: '100%', minHeight: 280 }} />
          <SandpackPreview showOpenInCodeSandbox={false} style={{ height: '100%', minHeight: 280 }} />
        </SandpackLayout>
        <div className="h-32 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <SandpackConsole style={{ height: '100%' }} />
        </div>
      </div>
    </SandpackProvider>
  );
}
