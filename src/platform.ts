export const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPod|iPhone|iPad/i.test(
    (navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform ??
      navigator.platform ??
      '',
  )

export const MOD = isMac ? 'Cmd' : 'Ctrl'
export const ALT = isMac ? 'Option' : 'Alt'

export function formatShortcuts(text: string): string {
  if (!isMac) return text
  return text.replace(
    /\bCtrl\+([SBWP]|Shift\+[SP]|Alt\+W|Enter)\b/g,
    (_, keys: string) => `Cmd+${keys.replace('Alt+', 'Option+')}`,
  )
}
