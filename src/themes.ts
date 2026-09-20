export interface Theme {
  id: string
  name: string
  type: 'dark' | 'light' | 'hc'
  monaco: string
  monacoDef?: any
  colors: Record<string, string>
}

const dark = {
  bg: '#1e1e1e', sideBar: '#252526', activityBar: '#333333', activityFg: '#ffffff', activityInactive: '#858585',
  titleBar: '#3c3c3c', statusBar: '#007acc', statusFg: '#ffffff', tabActive: '#1e1e1e', tabInactive: '#2d2d2d',
  tabBorder: '#252526', fg: '#cccccc', fgMuted: '#8b8b8b', border: '#3c3c3c', hover: '#2a2d2e', selected: '#37373d',
  selectedFg: '#ffffff', input: '#3c3c3c', accent: '#007acc', panel: '#1e1e1e', badge: '#4d4d4d', menu: '#252526',
}
const light = {
  bg: '#ffffff', sideBar: '#f3f3f3', activityBar: '#2c2c2c', activityFg: '#ffffff', activityInactive: '#ffffff99',
  titleBar: '#dddddd', statusBar: '#007acc', statusFg: '#ffffff', tabActive: '#ffffff', tabInactive: '#ececec',
  tabBorder: '#f3f3f3', fg: '#3b3b3b', fgMuted: '#717171', border: '#e5e5e5', hover: '#e8e8e8', selected: '#e4e6f1',
  selectedFg: '#000000', input: '#ffffff', accent: '#007acc', panel: '#ffffff', badge: '#c4c4c4', menu: '#f3f3f3',
}

export const themes: Theme[] = [
  { id: 'dark-plus', name: 'Dark+ (default dark)', type: 'dark', monaco: 'vs-dark', colors: dark },
  { id: 'light-plus', name: 'Light+ (default light)', type: 'light', monaco: 'vs', colors: light },
  {
    id: 'monokai', name: 'Monokai', type: 'dark', monaco: 'monokai',
    monacoDef: {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: '', foreground: 'f8f8f2' }, { token: 'comment', foreground: '75715e' },
        { token: 'string', foreground: 'e6db74' }, { token: 'number', foreground: 'ae81ff' },
        { token: 'keyword', foreground: 'f92672' }, { token: 'type', foreground: '66d9ef', fontStyle: 'italic' },
      ],
      colors: { 'editor.background': '#272822', 'editor.foreground': '#f8f8f2', 'editor.selectionBackground': '#49483e', 'editor.lineHighlightBackground': '#3e3d32' },
    },
    colors: { ...dark, bg: '#272822', sideBar: '#1e1f1c', activityBar: '#1e1f1c', activityFg: '#f8f8f2', titleBar: '#1e1f1c', statusBar: '#75715e', tabActive: '#272822', tabInactive: '#34352f', tabBorder: '#1e1f1c', fg: '#c5c5b8', border: '#1e1f1c', hover: '#3e3d32', selected: '#49483e', panel: '#272822', accent: '#a6e22e', input: '#383a3e', menu: '#1e1f1c' },
  },
  {
    id: 'solarized-dark', name: 'Solarized Dark', type: 'dark', monaco: 'solarized-dark',
    monacoDef: {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: '', foreground: '93a1a1' }, { token: 'comment', foreground: '586e75', fontStyle: 'italic' },
        { token: 'string', foreground: '2aa198' }, { token: 'number', foreground: 'd33682' },
        { token: 'keyword', foreground: '859900' }, { token: 'type', foreground: 'b58900' },
      ],
      colors: { 'editor.background': '#002b36', 'editor.foreground': '#93a1a1', 'editor.selectionBackground': '#073642', 'editor.lineHighlightBackground': '#073642' },
    },
    colors: { ...dark, bg: '#002b36', sideBar: '#00252f', activityBar: '#003847', activityFg: '#93a1a1', titleBar: '#00212b', statusBar: '#00212b', tabActive: '#002b36', tabInactive: '#00212b', tabBorder: '#00252f', fg: '#93a1a1', fgMuted: '#586e75', border: '#003847', hover: '#073642', selected: '#073642', panel: '#002b36', accent: '#268bd2', input: '#003847', menu: '#00252f' },
  },
  {
    id: 'solarized-light', name: 'Solarized Light', type: 'light', monaco: 'solarized-light',
    monacoDef: {
      base: 'vs', inherit: true,
      rules: [
        { token: '', foreground: '657b83' }, { token: 'comment', foreground: '93a1a1', fontStyle: 'italic' },
        { token: 'string', foreground: '2aa198' }, { token: 'number', foreground: 'd33682' },
        { token: 'keyword', foreground: '859900' }, { token: 'type', foreground: 'b58900' },
      ],
      colors: { 'editor.background': '#fdf6e3', 'editor.foreground': '#657b83', 'editor.selectionBackground': '#eee8d5', 'editor.lineHighlightBackground': '#eee8d5' },
    },
    colors: { ...light, bg: '#fdf6e3', sideBar: '#eee8d5', activityBar: '#ddd6c1', activityFg: '#586e75', activityInactive: '#93a1a1', titleBar: '#ddd6c1', statusBar: '#268bd2', tabActive: '#fdf6e3', tabInactive: '#eee8d5', tabBorder: '#ddd6c1', fg: '#586e75', fgMuted: '#93a1a1', border: '#ddd6c1', hover: '#e8e1cb', selected: '#ddd6c1', panel: '#fdf6e3', accent: '#268bd2', input: '#fdf6e3', menu: '#eee8d5' },
  },
  {
    id: 'dracula', name: 'Dracula', type: 'dark', monaco: 'dracula',
    monacoDef: {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: '', foreground: 'f8f8f2' }, { token: 'comment', foreground: '6272a4' },
        { token: 'string', foreground: 'f1fa8c' }, { token: 'number', foreground: 'bd93f9' },
        { token: 'keyword', foreground: 'ff79c6' }, { token: 'type', foreground: '8be9fd', fontStyle: 'italic' },
      ],
      colors: { 'editor.background': '#282a36', 'editor.foreground': '#f8f8f2', 'editor.selectionBackground': '#44475a', 'editor.lineHighlightBackground': '#44475a55' },
    },
    colors: { ...dark, bg: '#282a36', sideBar: '#21222c', activityBar: '#191a21', activityFg: '#f8f8f2', titleBar: '#21222c', statusBar: '#bd93f9', statusFg: '#282a36', tabActive: '#282a36', tabInactive: '#21222c', tabBorder: '#191a21', fg: '#f8f8f2', fgMuted: '#6272a4', border: '#191a21', hover: '#44475a55', selected: '#44475a', panel: '#282a36', accent: '#bd93f9', input: '#343746', menu: '#21222c' },
  },
  {
    id: 'hc-black', name: 'High Contrast', type: 'hc', monaco: 'hc-black',
    colors: { ...dark, bg: '#000000', sideBar: '#000000', activityBar: '#000000', activityInactive: '#ffffff', titleBar: '#000000', statusBar: '#000000', tabActive: '#000000', tabInactive: '#000000', tabBorder: '#6fc3df', fg: '#ffffff', fgMuted: '#ffffff', border: '#6fc3df', hover: '#ffffff1f', selected: '#ffffff33', panel: '#000000', accent: '#f38518', input: '#000000', menu: '#000000', badge: '#000000' },
  },
]

export function applyCssTheme(t: Theme) {
  const r = document.documentElement.style
  for (const [k, v] of Object.entries(t.colors)) r.setProperty('--' + k, v)
  document.documentElement.dataset.themeType = t.type
}

export const termTheme = (t: Theme) => ({
  background: t.colors.panel, foreground: t.colors.fg, cursor: t.colors.fg,
  selectionBackground: t.colors.selected,
})
