import { useState, type FormEvent } from 'react'
import type { DocumentUpload } from '../api/documents.ts'
import { errorMessage } from '../api/http.ts'
import { errorText, input, label, primaryButton } from '../ui.ts'

export const ACCEPTED_FILES = '.pdf,.docx,.txt,.md'

/** Adds a document either by choosing a file or by pasting text. */
export function UploadForm({ onUpload }: { onUpload: (upload: DocumentUpload) => Promise<unknown> }) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setUploading] = useState(false)
  const [isDraggingOver, setDraggingOver] = useState(false)

  async function upload(document: DocumentUpload) {
    setError(null)
    setUploading(true)
    try {
      await onUpload(document)
      return true
    } catch (caught) {
      setError(errorMessage(caught))
      return false
    } finally {
      setUploading(false)
    }
  }

  async function handlePaste(event: FormEvent) {
    event.preventDefault()
    if (await upload({ name, text })) {
      setName('')
      setText('')
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-surface p-4">
      {/* The whole dashed area is the file input's label: click it, or drop a file on it. */}
      <label
        htmlFor="document-file"
        onDragOver={(event) => {
          event.preventDefault()
          setDraggingOver(true)
        }}
        onDragLeave={() => setDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDraggingOver(false)
          const file = event.dataTransfer.files[0]
          if (file && !isUploading) void upload(file)
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-within:border-clay focus-within:ring-2 focus-within:ring-clay/25 ${
          isDraggingOver ? 'border-clay bg-clay/5' : 'border-line hover:border-clay/60 hover:bg-paper'
        } ${isUploading ? 'pointer-events-none opacity-50' : ''}`}
      >
        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-bubble text-clay-dark">
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 13v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" />
          </svg>
        </span>
        <span className="text-sm font-medium text-ink">
          {isUploading ? 'Uploading…' : isDraggingOver ? 'Drop the file to upload' : 'Choose a file or drag it here'}
        </span>
        <span className="text-xs text-muted">PDF, Word (.docx), .txt or .md, up to 5 MB</span>
        <input
          id="document-file"
          type="file"
          accept={ACCEPTED_FILES}
          disabled={isUploading}
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (file) await upload(file)
            event.target.value = '' // allow choosing the same file again
          }}
        />
      </label>

      <form onSubmit={handlePaste} className="space-y-2">
        <p className={label}>Or paste text</p>
        <label htmlFor="pasted-name" className="sr-only">Document name</label>
        <input id="pasted-name" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="Document name" required />
        <label htmlFor="pasted-text" className="sr-only">Document text</label>
        <textarea id="pasted-text" rows={4} className={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={200000} placeholder="Paste your notes here" required />
        <button type="submit" className={primaryButton} disabled={isUploading}>Add text</button>
      </form>

      {error && <p role="alert" className={errorText}>{error}</p>}
    </div>
  )
}
