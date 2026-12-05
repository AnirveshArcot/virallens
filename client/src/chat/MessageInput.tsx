import { useState, type FormEvent, type KeyboardEvent } from 'react'

const MAX_LENGTH = 4000

type Props = { disabled: boolean; placeholder: string; onSend: (text: string) => void }

/** The message box. Enter sends; Shift+Enter adds a new line. */
export function MessageInput({ disabled, placeholder, onSend }: Props) {
  const [text, setText] = useState('')

  function send() {
    const message = text.trim()
    if (!message || disabled) return
    onSend(message)
    setText('')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    send()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-line bg-surface p-2.5 pl-4 shadow-sm focus-within:border-clay/60 focus-within:shadow-md"
    >
      <label htmlFor="message" className="sr-only">Message</label>
      <textarea
        id="message"
        rows={2}
        className="flex-1 resize-none bg-transparent py-1.5 text-ink placeholder:text-muted focus:outline-none"
        placeholder={placeholder}
        value={text}
        maxLength={MAX_LENGTH}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        autoFocus
      />
      <button
        type="submit"
        aria-label="Send message"
        disabled={disabled || !text.trim()}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-clay text-white transition-colors hover:bg-clay-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
        </svg>
      </button>
    </form>
  )
}
