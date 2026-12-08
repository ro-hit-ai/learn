import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  SandpackCodeEditor, SandpackConsole, SandpackLayout, SandpackPreview, SandpackProvider, SandpackTests, useSandpack,
} from '@codesandbox/sandpack-react';
import TabList, { panelId, tabId } from './TabList.jsx';
import { buildTestFiles } from '../lib/sandpackTests.js';
import { sandpackTheme } from '../lib/editorThemes.js';
import { useTheme } from '../context/ThemeContext.jsx';

// Reports edits of the lesson's own files back to the page (for autosave),
// and re-runs the preview when the Run button is pressed.
function Bridge({ paths, onChange, runSignal, onError }) {
  const { sandpack } = useSandpack();
  const last = useRef(null);
  const errorMessage = sandpack.error?.message ?? null;

  useEffect(() => onError?.(errorMessage), [errorMessage, onError]);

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
export default function SandpackPlayground({ files, tests, dependencies, onChange, runSignal, onError }) {
  const { theme } = useTheme();
  const paths = Object.keys(files);
  // The test files are hidden: they are not in `paths`, so they are never shown or saved.
  const allFiles = useMemo(() => ({ ...files, ...buildTestFiles(tests) }), [files, tests]);
  const hasTests = tests?.length > 0;
  // Extra npm packages the lesson needs (loaded by the sandbox, not installed in this app).
  const customSetup = useMemo(() => (dependencies ? { dependencies } : undefined), [dependencies]);
  const idBase = useId();
  const [tab, setTab] = useState('preview');
  const outputs = {
    preview: <SandpackPreview showOpenInCodeSandbox={false} style={{ height: '100%' }} />,
    console: <SandpackConsole style={{ height: '100%' }} />,
    ...(hasTests && { tests: <SandpackTests verbose style={{ height: '100%' }} /> }),
  };
  return (
    // Sandpack adds its own wrapper element; .sandpack-fill (index.css) lets it fill the pane.
    <div className="sandpack-fill flex min-h-0 flex-1 flex-col">
    <SandpackProvider template="react" files={allFiles} customSetup={customSetup} theme={sandpackTheme(theme)}
      options={{ visibleFiles: paths, activeFile: paths[0], recompileDelay: 500 }}>
      <Bridge paths={paths} onChange={onChange} runSignal={runSignal} onError={onError} />
      <div className="flex h-full min-h-0 flex-1 flex-col gap-2">
        <SandpackLayout style={{ flex: '7 1 0', minHeight: 220 }}>
          <SandpackCodeEditor showTabs showLineNumbers style={{ height: '100%' }} />
        </SandpackLayout>
        <div className="flex min-h-[160px] flex-[3_1_0] flex-col overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <TabList label="Output" idBase={idBase} tabs={Object.keys(outputs)} value={tab} onChange={setTab}
            className="border-b border-slate-200 px-2 dark:border-slate-800" />
          {/* Every panel stays mounted so the preview, console and tests keep running; only one is visible. */}
          <div className="relative min-h-0 flex-1">
            {Object.entries(outputs).map(([name, content]) => (
              <div key={name} id={panelId(idBase, name)} role="tabpanel" aria-labelledby={tabId(idBase, name)}
                className={`absolute inset-0 overflow-auto ${tab === name ? '' : 'invisible'}`}>
                {content}
              </div>
            ))}
          </div>
        </div>
      </div>
    </SandpackProvider>
    </div>
  );
}
