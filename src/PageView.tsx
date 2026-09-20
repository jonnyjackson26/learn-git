import { useMemo } from 'react'
import { marked } from 'marked'

/** Renders markdown. Content is authored in-repo, so it is trusted. */
export function Markdown({ body }: { body: string }) {
  const html = useMemo(() => marked.parse(body, { async: false }) as string, [body])
  return <article className="page" dangerouslySetInnerHTML={{ __html: html }} />
}
