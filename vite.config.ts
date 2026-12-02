import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import license from 'rollup-plugin-license'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Monaco bundles code from other projects (VS Code, TypeScript, its icon font...) and lists them in its own notices file.
const monacoNotices = readFileSync(resolve(__dirname, 'node_modules/monaco-editor/ThirdPartyNotices.txt'), 'utf8')
const rule = '-'.repeat(80)

// A few packages don't ship a LICENSE file, but their license still requires the text and copyright line.
const nm = (f: string) => readFileSync(resolve(__dirname, 'node_modules', f), 'utf8')
const MIT = (holder: string) => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`
type Dep = { name: string | null; license: string | null; licenseText: string | null; author: { name: string } | null }
const licenseTextFor = (d: Dep) => {
  if (d.licenseText) return d.licenseText
  if (d.name?.startsWith('@xterm/')) return nm('@xterm/xterm/LICENSE')         // xterm addons share xterm's license
  const holder = d.author?.name ?? d.name ?? 'the authors'
  if (d.license === 'MIT') return MIT(holder)
  if (d.license === 'Apache-2.0') return `Copyright ${holder}\n\n` + nm('crc-32/LICENSE')  // the standard Apache 2.0 text
  throw new Error(`No license text for ${d.name} (${d.license}): add it in vite.config.ts`)
}

export default defineConfig({
  plugins: [
    react(),
    // writes dist/THIRD-PARTY-NOTICES.txt: the license of every library bundled into the site
    license({
      thirdParty: {
        includePrivate: false,
        output: {
          file: resolve(__dirname, 'dist/THIRD-PARTY-NOTICES.txt'),
          template: deps => [
            'Learn Git includes the following third-party software.',
            '',
            ...[...deps].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')).map(d => [
              rule,
              `${d.name}@${d.version}  (${d.license})`,
              d.repository && typeof d.repository === 'object' ? d.repository.url : d.repository ?? d.homepage ?? '',
              '',
              licenseTextFor(d).trim(),
              d.noticeText ? '\n' + d.noticeText.trim() : '',
            ].join('\n')),
            rule,
            'monaco-editor: third-party notices',
            '',
            monacoNotices.trim(),
            '',
          ].join('\n'),
        },
      },
    }),
  ],
  define: { global: 'globalThis' },
  worker: { format: 'es' },
})
