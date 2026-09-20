/// <reference types="vite/client" />
declare module 'monaco-editor/esm/vs/editor/editor.worker?worker' { const W: new () => Worker; export default W }
declare module 'monaco-editor/esm/vs/language/json/json.worker?worker' { const W: new () => Worker; export default W }
declare module 'monaco-editor/esm/vs/language/css/css.worker?worker' { const W: new () => Worker; export default W }
declare module 'monaco-editor/esm/vs/language/html/html.worker?worker' { const W: new () => Worker; export default W }
declare module 'monaco-editor/esm/vs/language/typescript/ts.worker?worker' { const W: new () => Worker; export default W }
declare module '*.md?raw' { const s: string; export default s }
