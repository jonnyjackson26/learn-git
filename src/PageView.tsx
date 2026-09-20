import { useMemo } from 'react'
import { marked } from 'marked'
import { Page } from './content/pages'

/** Renders a markdown Page. Content is authored in-repo, so it is trusted. */
export default function PageView({ page }: { page: Page }) {
  const html = useMemo(() => marked.parse(page.body, { async: false }) as string, [page])
  return (
    <div className="page-scroll">
      <article className="page" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}
