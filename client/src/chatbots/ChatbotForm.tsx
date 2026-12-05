import { useState, type FormEvent } from 'react'
import type { ChatbotFields } from '../api/chatbots.ts'
import { errorMessage } from '../api/http.ts'
import { errorText, input, label, primaryButton } from '../ui.ts'

type Props = {
  initial?: ChatbotFields
  submitLabel: string
  onSubmit: (fields: ChatbotFields) => Promise<unknown>
}

/** Name and instructions of a custom chatbot; used to create one and to edit one. */
export function ChatbotForm({ initial, submitLabel, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [instructions, setInstructions] = useState(initial?.instructions ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await onSubmit({ name, instructions })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="chatbot-name" className={label}>Name</label>
        <input id="chatbot-name" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="Physics" required />
      </div>
      <div>
        <label htmlFor="chatbot-instructions" className={label}>Instructions (optional)</label>
        <textarea
          id="chatbot-instructions"
          rows={3}
          className={input}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          maxLength={2000}
          placeholder="Explain like a tutor and show the formulas you use."
        />
      </div>
      {error && <p role="alert" className={errorText}>{error}</p>}
      <button type="submit" className={primaryButton} disabled={isSaving}>{submitLabel}</button>
    </form>
  )
}
