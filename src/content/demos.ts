// Media lines in level markdown, recorded by /scripts/demos into ./demos/:
//   {{demo NAME | Caption}}   looping video ./demos/NAME.mp4, inside a collapsed "Help" section
//   {{image NAME | Caption}}  still image ./demos/NAME.png, shown inline
// Consecutive lines of the same kind are grouped into one row, shown side by side.
// Captions allow `inline code`.

const files = import.meta.glob<string>('./demos/*.{mp4,png}', { eager: true, query: '?url', import: 'default' })

type Kind = 'demo' | 'image'
const LINE = /^\{\{(demo|image)\s+([\w-]+)\s*(?:\|\s*(.*?))?\s*\}\}[ \t]*$/
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function figure(kind: Kind, name: string, caption: string): string {
  const file = `${name}.${kind === 'demo' ? 'mp4' : 'png'}`
  const src = files[`./demos/${file}`]
  if (!src) return `<figure class="demo missing"><figcaption>Missing file: demos/${esc(file)}</figcaption></figure>`
  const alt = esc(caption.replace(/`/g, ''))
  const media = kind === 'demo'
    ? `<video src="${src}" autoplay loop muted playsinline aria-label="${alt}"></video>`
    : `<img src="${src}" alt="${alt}" />`
  const cap = caption ? `<figcaption>${esc(caption).replace(/`([^`]+)`/g, '<code>$1</code>')}</figcaption>` : ''
  return `<figure class="demo">${media}${cap}</figure>`
}

export function renderDemos(markdown: string): string {
  const out: string[] = []
  let row: string[] = []
  let rowKind: Kind | null = null
  const flush = () => {
    if (rowKind === 'demo') out.push('', `<details class="demo-help"><summary>Help</summary><div class="demo-row">${row.join('')}</div></details>`, '')
    else if (rowKind === 'image') out.push('', `<div class="demo-row image-row">${row.join('')}</div>`, '')
    row = []
    rowKind = null
  }
  for (const line of markdown.split(/\r?\n/)) {
    const m = LINE.exec(line.trim())
    if (!m) { flush(); out.push(line); continue }
    const kind = m[1] as Kind
    if (kind !== rowKind) flush()
    rowKind = kind
    row.push(figure(kind, m[2], m[3] ?? ''))
  }
  flush()
  return out.join('\n')
}
