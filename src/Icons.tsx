import React from 'react'

const S = ({ children, size = 16 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)

export const FilesIcon = ({ size = 24 }) => <S size={size}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></S>
export const GitIcon = ({ size = 24 }) => <S size={size}><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="9" r="2" /><path d="M6 7v10M18 11c0 4-6 3-12 6" /></S>
export const GearIcon = ({ size = 24 }) => <S size={size}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></S>
export const ChevronIcon = ({ open }: { open: boolean }) => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ transform: open ? 'rotate(90deg)' : 'none', flex: 'none' }}><path d="M6 4l4 4-4 4z" /></svg>
export const GitHubIcon = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>
export const CloseIcon = () => <S size={14}><path d="M6 6l12 12M18 6L6 18" /></S>
export const DotIcon = () => <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="3.5" fill="currentColor" /></svg>
export const NewFileIcon = () => <S><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M12 11v6M9 14h6" /></S>
export const NewFolderIcon = () => <S><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M12 10v6M9 13h6" /></S>
export const RefreshIcon = () => <S><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /></S>
export const CheckIcon = () => <S><path d="M5 12l5 5L20 7" /></S>
export const PlusIcon = () => <S><path d="M12 5v14M5 12h14" /></S>
export const MinusIcon = () => <S><path d="M5 12h14" /></S>
export const UndoIcon = () => <S><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></S>
export const RedoIcon = () => <S><path d="M15 14l5-5-5-5" /><path d="M20 9H10a6 6 0 0 0 0 12h3" /></S>
export const TerminalIcon = () => <S><path d="M4 17l6-5-6-5M12 19h8" /></S>
export const BranchIcon = () => <S size={14}><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="9" r="2" /><path d="M6 7v10M18 11c0 4-6 3-12 6" /></S>

export function FileGlyph({ name }: { name: string }) {
  const ext = name.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, [string, string]> = {
    ts: ['TS', '#3178c6'], tsx: ['TX', '#3178c6'], js: ['JS', '#cbcb41'], jsx: ['JX', '#61dafb'], json: ['{}', '#cbcb41'],
    md: ['M↓', '#519aba'], html: ['<>', '#e44d26'], css: ['#', '#519aba'], py: ['Py', '#4b8bbe'], gitignore: ['◆', '#f14c28'],
  }
  const [t, col] = map[ext] || ['≡', '#8b8b8b']
  return <span style={{ color: col, fontSize: 10, fontWeight: 700, width: 16, textAlign: 'center', flex: 'none' }}>{t}</span>
}
export const PaletteIcon = () => <S size={14}><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.5-1.9-.3-1 .4-2.1 1.5-2.1H17a4 4 0 0 0 4-4c0-5-4-10-9-10z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></S>
