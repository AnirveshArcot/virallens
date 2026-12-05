import { refreshSession, toApiError } from './http.ts'
import type { Conversation, Message, Source } from './types.ts'

export type SendMessageBody = {
  message: string
  conversationId?: string // continue this conversation...
  chatbotId?: string // ...or start a new one with this custom chatbot
}

/** Called as the server's events arrive. Exactly one of onDone / onError is called last. */
export type StreamHandlers = {
  onConversation: (conversation: Conversation) => void
  onToken: (text: string) => void
  onSources: (sources: Source[]) => void
  onDone: (message: Message) => void
  onError: (message: string) => void
}

const CONNECTION_LOST = 'The connection was lost. Please try again.'

const postMessage = (body: SendMessageBody, signal: AbortSignal) =>
  fetch('/api/chat/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

/**
 * Sends a chat message and reads the reply as a stream of Server-Sent Events.
 * Axios cannot read a response while it is still arriving, so this uses fetch.
 */
export async function sendMessage(body: SendMessageBody, handlers: StreamHandlers, signal: AbortSignal) {
  let finished = false
  const finishWithError = (message: string) => {
    if (!finished) handlers.onError(message)
    finished = true
  }

  /** Handles one event, e.g. "event: token\ndata: {"text":"Hi"}". */
  const handleEvent = (rawEvent: string) => {
    const name = rawEvent.match(/^event: (.*)$/m)?.[1]
    const dataLine = rawEvent.match(/^data: (.*)$/m)?.[1]
    if (!name || !dataLine) return
    const data = JSON.parse(dataLine)

    if (name === 'meta') handlers.onConversation(data.conversation)
    if (name === 'token') handlers.onToken(data.text)
    if (name === 'sources') handlers.onSources(data)
    if (name === 'error') finishWithError(data.message)
    if (name === 'done') {
      finished = true
      handlers.onDone(data.message)
    }
  }

  try {
    let response = await postMessage(body, signal)
    if (response.status === 401 && (await refreshSession())) {
      response = await postMessage(body, signal)
    }
    if (!response.ok || !response.body) {
      const errorBody = await response.json().catch(() => null)
      finishWithError(toApiError(response.status, errorBody).message)
      return
    }

    // Events are separated by a blank line; a network chunk can end mid-event,
    // so keep the unfinished tail in `buffer` until the rest arrives.
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''
      events.forEach(handleEvent)
    }
    finishWithError(CONNECTION_LOST) // the stream ended without a done or error event
  } catch {
    if (!signal.aborted) finishWithError(CONNECTION_LOST)
  }
}
