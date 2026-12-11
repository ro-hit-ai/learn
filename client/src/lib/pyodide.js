// Python in the browser: Pyodide, loaded from the jsDelivr CDN only when a Python exercise runs.
// The version is pinned, so every learner gets the same Python and the same packages.
export const PYODIDE_VERSION = '314.0.8';
export const PYTHON_VERSION = '3.14';
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

// Download sizes measured from jsDelivr on 11 Dec 2026 (compressed, as a browser receives them).
// The CDN lets the browser cache them for a year, so this is paid once.
export const DOWNLOAD_MB = {
  core: 6.0, // Python itself and its standard library
  numpyPandas: 7.3, // NumPy 2.4.6 + pandas 3.0.2 and their small helpers, only when an exercise imports them
};
