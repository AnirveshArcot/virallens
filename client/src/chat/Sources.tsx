import type { Source } from '../api/types.ts'

/** The document passages an answer was based on; each one expands to show its text. */
export function Sources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null

  return (
    <details className="mt-3 text-sm text-muted">
      <summary className="inline-flex cursor-pointer rounded-lg border border-line px-2.5 py-1 hover:bg-bubble">
        Sources ({sources.length})
      </summary>
      <ul className="mt-2 space-y-1.5">
        {sources.map((source, index) => (
          <li key={index}>
            <details className="rounded-xl border border-line bg-surface px-3 py-2">
              <summary className="cursor-pointer text-ink">
                {source.documentName}
                {source.page ? `, page ${source.page}` : ''}
              </summary>
              <p className="mt-2 whitespace-pre-wrap">{source.text}</p>
            </details>
          </li>
        ))}
      </ul>
    </details>
  )
}
