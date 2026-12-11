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

// Python lessons can name a preset instead of writing three commands: { "py": "install", "args": "httpx" }.
// The command then depends on the shell and on the package tool (pip or uv).
const PY_TOOL_KEY = 'mern-sprint:py-tool';
export const PY_TOOLS = [
  { value: 'pip', label: 'pip' },
  { value: 'uv', label: 'uv' },
];

// In Bash, python3 is tried first (macOS, Linux); Git Bash on Windows falls back to python.
const PYTHON_BASH = 'python3 {rest} 2>/dev/null || python {rest}';
export const PY_COMMANDS = {
  version: {
    pip: { bash: PYTHON_BASH.replaceAll('{rest}', '--version'), powershell: 'py --version', cmd: 'py --version' },
    uv: { all: 'uv --version' },
  },
  // A uv project needs a pyproject.toml before `uv add` works; with pip a venv is enough.
  'project-init': {
    pip: { bash: PYTHON_BASH.replaceAll('{rest}', '-m venv .venv'), powershell: 'py -m venv .venv', cmd: 'py -m venv .venv' },
    uv: { all: 'uv init' },
  },
  'venv-create': {
    pip: { bash: PYTHON_BASH.replaceAll('{rest}', '-m venv .venv'), powershell: 'py -m venv .venv', cmd: 'py -m venv .venv' },
    uv: { all: 'uv venv' },
  },
  // Same for both tools: uv makes the same .venv folder.
  'venv-activate': {
    any: { bash: 'source .venv/bin/activate 2>/dev/null || source .venv/Scripts/activate', powershell: '.venv\\Scripts\\Activate.ps1', cmd: '.venv\\Scripts\\activate.bat' },
  },
  deactivate: { any: { all: 'deactivate' } },
  install: { pip: { all: 'python -m pip install {args}' }, uv: { all: 'uv add {args}' } },
  'install-requirements': { pip: { all: 'python -m pip install -r requirements.txt' }, uv: { all: 'uv sync' } },
  freeze: { pip: { all: 'python -m pip freeze > requirements.txt' }, uv: { all: 'uv lock' } },
  run: { pip: { all: 'python {args}' }, uv: { all: 'uv run {args}' } },
  test: { pip: { all: 'python -m pytest {args}' }, uv: { all: 'uv run pytest {args}' } },
  // args: NAME=value. Only for this terminal window, so the key never goes into a file.
  env: { any: { bash: 'export {name}={value}', powershell: '$env:{name} = "{value}"', cmd: 'set {name}={value}' } },
};

export function loadPyTool() {
  try {
    return localStorage.getItem(PY_TOOL_KEY) === 'uv' ? 'uv' : 'pip';
  } catch {
    return 'pip';
  }
}

export function storePyTool(tool) {
  try {
    localStorage.setItem(PY_TOOL_KEY, tool);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

export function pythonCommand(preset, args = '', shell = 'bash', tool = 'pip') {
  const entry = PY_COMMANDS[preset];
  if (!entry) return undefined;
  const variants = entry.any ?? entry[tool];
  const template = variants[shell] ?? variants.all;
  const [name, ...rest] = args.split('=');
  return template.replaceAll('{args}', args).replaceAll('{name}', name).replaceAll('{value}', rest.join('=')).trim();
}

export const commandFor = (step, shell, tool = 'pip') =>
  step.py ? pythonCommand(step.py, step.args, shell, tool) : (shell !== 'bash' && step[shell]) || step.command;
