/** A softly pulsing dot shown while waiting for the assistant's first words. */
export function TypingIndicator() {
  return (
    <span role="status" aria-label="Assistant is typing" className="relative flex h-3 w-3">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clay opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex h-3 w-3 rounded-full bg-clay" />
    </span>
  )
}
