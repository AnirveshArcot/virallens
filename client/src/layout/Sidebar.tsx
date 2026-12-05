import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import { deleteConversation, listConversations } from '../api/chat.ts'
import { listChatbots } from '../api/chatbots.ts'
import type { Conversation } from '../api/types.ts'
import { useAuth } from '../auth/useAuth.ts'
import { queryKeys } from '../queryKeys.ts'

const MAX_CHATBOTS = 2

const rowClass = ({ isActive }: { isActive: boolean }) =>
  `block truncate rounded-lg px-2.5 py-1.5 text-sm transition-colors ${isActive ? 'bg-bubble text-ink' : 'text-ink/80 hover:bg-bubble'}`

const groupLabel = 'px-2.5 pb-1 text-xs font-medium text-muted'

/** Lists the default support bot and the custom chatbots, each with its past conversations. */
export function Sidebar() {
  const { user, logout } = useAuth()
  const { data: conversations = [] } = useQuery({ queryKey: queryKeys.conversations, queryFn: listConversations })
  const { data: chatbots = [] } = useQuery({ queryKey: queryKeys.chatbots, queryFn: listChatbots })

  const conversationsOf = (chatbotId: string | null) =>
    conversations.filter((conversation) => conversation.chatbotId === chatbotId)

  return (
    <nav aria-label="Chats" className="flex w-72 shrink-0 flex-col border-r border-line bg-sidebar">
      <div className="px-4 pt-4 pb-2">
        <Link to="/" className="font-serif text-xl text-ink">Support Chat</Link>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-2 py-3">
        <section>
          <p className={groupLabel}>Support assistant</p>
          <NavLink to="/" end className={rowClass}>+ New chat</NavLink>
          <ConversationList conversations={conversationsOf(null)} />
        </section>

        {chatbots.map((chatbot) => (
          <section key={chatbot.id}>
            <div className="flex items-center justify-between">
              <p className={`${groupLabel} truncate`}>{chatbot.name}</p>
              <Link to={`/bots/${chatbot.id}/documents`} className="shrink-0 rounded-md px-2 pb-1 text-xs text-muted hover:text-ink hover:underline">
                Documents
              </Link>
            </div>
            <NavLink to={`/bots/${chatbot.id}`} end className={rowClass}>+ New chat</NavLink>
            <ConversationList conversations={conversationsOf(chatbot.id)} />
          </section>
        ))}

        {chatbots.length < MAX_CHATBOTS && (
          <section>
            <p className={groupLabel}>Your chatbots</p>
            <NavLink to="/bots/new" className={rowClass}>+ New chatbot</NavLink>
          </section>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line p-3 text-sm">
        <span className="flex min-w-0 items-center gap-2" title={user?.email}>
          <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-medium text-paper">
            {user?.name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate">{user?.name}</span>
        </span>
        <button type="button" onClick={logout} className="shrink-0 rounded-lg px-2 py-1 text-muted transition-colors hover:bg-bubble hover:text-ink">
          Log out
        </button>
      </div>
    </nav>
  )
}

function ConversationList({ conversations }: { conversations: Conversation[] }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { conversationId: openConversationId } = useParams()

  const remove = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_result, deletedId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations })
      if (deletedId === openConversationId) navigate('/')
    },
  })

  return (
    <ul>
      {conversations.map((conversation) => (
        <li key={conversation.id} className="group flex items-center">
          <NavLink to={`/c/${conversation.id}`} className={(state) => `${rowClass(state)} min-w-0 flex-1`}>
            {conversation.title}
          </NavLink>
          <button
            type="button"
            aria-label={`Delete conversation: ${conversation.title}`}
            className="rounded-md px-2 py-1 text-muted opacity-0 hover:bg-bubble hover:text-red-700 focus:opacity-100 group-hover:opacity-100"
            onClick={() => {
              if (window.confirm('Delete this conversation?')) remove.mutate(conversation.id)
            }}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}
