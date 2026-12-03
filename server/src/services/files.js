// The DB stores files as [{ path, code }]; the API uses { path: code }.
export const toFileMap = (files = []) => Object.fromEntries(files.map((f) => [f.path, f.code]));
export const toFileList = (map = {}) => Object.entries(map).map(([path, code]) => ({ path, code }));
