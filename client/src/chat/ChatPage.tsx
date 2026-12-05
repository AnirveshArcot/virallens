import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { listConversations, listMessages } from '../api/chat.ts'
import { listChatbots } from '../api/chatbots.ts'
import { sendMessage } from '../api/stream.ts'
import type { Message } from '../api/types.ts'
import { queryKeys } from '../queryKeys.ts'
import { useAuth } from '../auth/useAuth.ts'
import { errorText, link } from '../ui.ts'
import { MessageInput } from './MessageInput.tsx'
import { MessageList } from './MessageList.tsx'

/**
 * One screen for three routes:
 *   /                    a new chat with the default support bot
 *   /bots/:chatbotId     a new chat with a custom chatbot
 *   /c/:conversationId   an existing conversation
 * The key gives every route a fresh Chat, so no state leaks between conversations.
 */
export function ChatPage() {
  const { pathname } = useLocation()
  return <Chat key={pathname} />
}

/** A message shown before the server has saved it. */
const unsavedMessage = (role: Message['role'], content: string): Message => ({
  id: `unsaved-${role}`,
  role,
  content,
  sources: [],
  createdAt: new Date().toISOString(),
})

function Chat() {
  const params = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { conversationId } = params
  const firstName = useAuth().user?.name.split(' ')[0] ?? 'there'

  const { data: conversations = [] } = useQuery({ queryKey: queryKeys.conversations, queryFn: listConversations })
  const { data: chatbots = [] } = useQuery({ queryKey: queryKeys.chatbots, queryFn: listChatbots })
  const savedMessages = useQuery({
    queryKey: queryKeys.messages(conversationId ?? ''),
    queryFn: () => listMessages(conversationId!),
    enabled: Boolean(conversationId),
  })

  // Which chatbot this chat is with: from the URL for a new chat, from the conversation otherwise.
  const conversation = conversations.find((item) => item.id === conversationId)
  const chatbotId = params.chatbotId ?? conversation?.chatbotId ?? null
  const chatbot = chatbots.find((bot) => bot.id === chatbotId)

  // The turn in progress: the user's message and the reply while it streams in.
  const [turn, setTurn] = useState<Message[]>([])
  const [isReplying, setReplying] = useState(false)
  const [error, setError] = useState<string | null>(location.state?.error ?? null)

  // Stop reading the stream if the user leaves this chat while a reply is arriving.
  const activeRequest = useRef<AbortController | null>(null)
  useEffect(() => () => activeRequest.current?.abort(), [])

  const updateReply = (change: (reply: Message) => Message) =>
    setTurn(([question, reply]) => [question, change(reply)])

  /** After a turn ends, show the server's saved messages instead of the local ones. */
  async function showSavedConversation(id: string, failure: string | null) {
    await queryClient.fetchQuery({ queryKey: queryKeys.messages(id), queryFn: () => listMessages(id) })
    await queryClient.invalidateQueries({ queryKey: queryKeys.conversations })
    setTurn([])
    setReplying(false)
    if (id !== conversationId) navigate(`/c/${id}`, { state: { error: failure } })
  }

  async function handleSend(text: string) {
    setError(null)
    setReplying(true)
    setTurn([unsavedMessage('user', text), unsavedMessage('assistant', '')])

    const request = new AbortController()
    activeRequest.current = request
    let activeConversationId = conversationId // set by the server for a new chat

    await sendMessage(
      {
        message: text,
        conversationId,
        chatbotId: conversationId ? undefined : (chatbotId ?? undefined),
      },
      {
        onConversation: (started) => (activeConversationId = started.id),
        onToken: (piece) => updateReply((reply) => ({ ...reply, content: reply.content + piece })),
        onSources: (sources) => updateReply((reply) => ({ ...reply, sources })),
        onDone: () => showSavedConversation(activeConversationId!, null),
        onError: (message) => {
          setError(message)
          if (activeConversationId) {
            // The user's message was saved; only the reply failed.
            void showSavedConversation(activeConversationId, message)
          } else {
            setTurn([])
            setReplying(false)
          }
        },
      },
      request.signal,
    )
  }

  const messages = [...(savedMessages.data ?? []), ...turn]
  const title = chatbot?.name ?? 'Support assistant'
  const placeholder = chatbot ? `Ask ${chatbot.name} about its documents` : 'How can I help you today?'
  const isNewChat = !conversationId && messages.length === 0

  const header = (
    <header className="flex items-center justify-between px-5 py-3">
      <h1 className="truncate text-sm font-medium text-muted">{title}</h1>
      {chatbot && (
        <Link to={`/bots/${chatbot.id}/documents`} className={link}>
          Manage documents
        </Link>
      )}
    </header>
  )
  const errorLine = error && <p role="alert" className={`pb-2 text-center ${errorText}`}>{error}</p>
  const messageInput = <MessageInput disabled={isReplying} placeholder={placeholder} onSend={handleSend} />

  // A new chat: a greeting with the message box in the middle of the page.
  if (isNewChat) {
    return (
      <>
        {header}
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 pb-24">
          <h2 className="text-center font-serif text-4xl text-ink">
            {chatbot ? `Ask ${chatbot.name}` : `How can I help, ${firstName}?`}
          </h2>
          <div className="w-full">
            {errorLine}
            {messageInput}
          </div>
        </main>
      </>
    )
  }

  // A conversation: the messages, with the message box pinned to the bottom.
  return (
    <>
      {header}
      {savedMessages.isError ? (
        <p className={`flex-1 p-4 text-center ${errorText}`}>This conversation could not be loaded.</p>
      ) : (
        <MessageList messages={messages} />
      )}
      <div className="px-4 pb-4">
        {errorLine}
        {messageInput}
      </div>
    </>
  )
}
