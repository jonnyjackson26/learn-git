// Turns `{{demo NAME | Caption}}` lines in level markdown into looping demo videos.
// Consecutive demo lines are grouped into one row, shown side by side inside a collapsed
// "Help" section.
// Videos live in ./demos/NAME.mp4 and are recorded by /scripts/demos.

const videos = import.meta.glob<string>('./demos/*.mp4', { eager: true, query: '?url', import: 'default' })

const DEMO_LINE = /^\{\{demo\s+([\w-]+)\s*(?:\|\s*(.*?))?\s*\}\}[ \t]*$/
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function figure(name: string, caption: string): string {
  const src = videos[`./demos/${name}.mp4`]
  if (!src) return `<figure class="demo missing"><figcaption>Missing demo video: ${esc(name)}</figcaption></figure>`
  // Captions allow `inline code`.
  const html = esc(caption).replace(/`([^`]+)`/g, '<code>$1</code>')
  return `<figure class="demo"><video src="${src}" autoplay loop muted playsinline aria-label="${esc(caption.replace(/`/g, ''))}"></video>` +
    (caption ? `<figcaption>${html}</figcaption>` : '') + `</figure>`
}

export function renderDemos(markdown: string): string {
  const out: string[] = []
  let row: string[] = []
  const flush = () => {
    if (row.length) out.push('', `<details class="demo-help"><summary>Help</summary><div class="demo-row">${row.join('')}</div></details>`, '')
    row = []
  }
  for (const line of markdown.split(/\r?\n/)) {
    const m = DEMO_LINE.exec(line.trim())
    if (m) row.push(figure(m[1], m[2] ?? ''))
    else { flush(); out.push(line) }
  }
  flush()
  return out.join('\n')
}
