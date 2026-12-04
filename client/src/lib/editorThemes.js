// Editor colours for the sepia theme (light and dark use the built-in ones).
export const monacoSepia = {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#fbf5e9',
    'editor.foreground': '#3a3022',
    'editorLineNumber.foreground': '#8a7757',
    'editor.lineHighlightBackground': '#f3ead3',
    'editorGutter.background': '#fbf5e9',
    'editor.selectionBackground': '#e6d3a8',
  },
};

export const sandpackSepia = {
  colors: { surface1: '#fbf5e9', surface2: '#ddcfb0', surface3: '#f1e7d2' },
};

export const monacoThemeName = (theme) => (theme === 'dark' ? 'vs-dark' : theme === 'sepia' ? 'sepia' : 'light');
export const sandpackTheme = (theme) => (theme === 'sepia' ? sandpackSepia : theme);
