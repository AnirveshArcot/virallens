import { useEffect, useRef } from 'react'
import Markdown from 'react-markdown'
import type { Message } from '../api/types.ts'
import { Sources } from './Sources.tsx'
import { TypingIndicator } from './TypingIndicator.tsx'

/** The user's messages sit in a bubble on the right; the assistant's replies are plain text on the page. */
export function MessageList({ messages }: { messages: Message[] }) {
  const bottomRef = useRef<HTMLDivElement>(null)

  // Keep the newest text in view as messages arrive and the reply streams in.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-6 pb-2" aria-live="polite">
      <ol className="mx-auto max-w-3xl space-y-6">
        {messages.map((message) =>
          message.role === 'user' ? (
            <li key={message.id} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-bubble px-4 py-2.5">
                {message.content}
              </p>
            </li>
          ) : (
            <li key={message.id}>
              {message.content ? (
                // Markdown is rendered as text only; any HTML in a reply is not executed.
                <div className="reply">
                  <Markdown>{message.content}</Markdown>
                </div>
              ) : (
                <TypingIndicator />
              )}
              <Sources sources={message.sources} />
            </li>
          ),
        )}
      </ol>
      <div ref={bottomRef} />
    </div>
  )
}
