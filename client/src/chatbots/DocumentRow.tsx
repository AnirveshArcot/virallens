import { useRef } from 'react'
import { documentFileUrl } from '../api/documents.ts'
import type { DocumentInfo } from '../api/types.ts'
import { dangerButton, errorText, secondaryButton } from '../ui.ts'
import { ACCEPTED_FILES } from './UploadForm.tsx'

type Props = {
  chatbotId: string
  document: DocumentInfo
  onReplace: (file: File) => void
  onRetry: () => void
  onDelete: () => void
}

const STATUS_LABEL = { processing: 'Processing…', ready: 'Ready', failed: 'Failed' }
const STATUS_COLOR = { processing: 'text-amber-700', ready: 'text-green-700', failed: 'text-red-700' }

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

export function DocumentRow({ chatbotId, document, onReplace, onRetry, onDelete }: Props) {
  const replaceInput = useRef<HTMLInputElement>(null)
  const isProcessing = document.status === 'processing'

  return (
    <li className="space-y-2 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{document.name}</p>
          <p className="text-xs text-muted">
            {formatSize(document.sizeBytes)}
            {document.status === 'ready' && ` · ${document.chunkCount} ${document.chunkCount === 1 ? 'passage' : 'passages'}`}
          </p>
        </div>
        <span className={`shrink-0 text-sm font-medium ${STATUS_COLOR[document.status]}`}>
          {STATUS_LABEL[document.status]}
        </span>
      </div>

      {document.error && <p className={errorText}>{document.error}</p>}

      <div className="flex flex-wrap gap-2">
        <a href={documentFileUrl(chatbotId, document.id)} className={secondaryButton}>Download</a>
        <button type="button" className={secondaryButton} disabled={isProcessing} onClick={() => replaceInput.current?.click()}>
          Replace
        </button>
        {document.status === 'failed' && (
          <button type="button" className={secondaryButton} onClick={onRetry}>Retry</button>
        )}
        <button type="button" className={dangerButton} onClick={onDelete}>Delete</button>

        <input
          ref={replaceInput}
          type="file"
          accept={ACCEPTED_FILES}
          className="hidden"
          aria-label={`Replacement file for ${document.name}`}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onReplace(file)
            event.target.value = ''
          }}
        />
      </div>
    </li>
  )
}
