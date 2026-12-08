// Which shell the Local Lab commands are shown for. Remembered in this browser.
// A step's `command` is bash; `powershell` and `cmd` are present only where they differ.
const KEY = 'mern-sprint:shell';

export const SHELLS = [
  { value: 'bash', label: 'Bash' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'cmd', label: 'CMD' },
];

export function loadShell() {
  try {
    const saved = localStorage.getItem(KEY);
    return SHELLS.some((s) => s.value === saved) ? saved : 'bash';
  } catch {
    return 'bash';
  }
}

export function storeShell(shell) {
  try {
    localStorage.setItem(KEY, shell);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

export const commandFor = (step, shell) => (shell !== 'bash' && step[shell]) || step.command;
