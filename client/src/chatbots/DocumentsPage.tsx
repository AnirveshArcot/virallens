import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteChatbot, listChatbots, updateChatbot, type ChatbotFields } from '../api/chatbots.ts'
import {
  addDocument,
  deleteDocument,
  listDocuments,
  replaceDocument,
  retryDocument,
  type DocumentUpload,
} from '../api/documents.ts'
import { errorMessage } from '../api/http.ts'
import { queryKeys } from '../queryKeys.ts'
import { dangerButton, errorText } from '../ui.ts'
import { ChatbotForm } from './ChatbotForm.tsx'
import { DocumentRow } from './DocumentRow.tsx'
import { UploadForm } from './UploadForm.tsx'

const POLL_INTERVAL_MS = 2000

/** Settings and documents of one custom chatbot. */
export function DocumentsPage() {
  const chatbotId = useParams().chatbotId!
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [actionError, setActionError] = useState<string | null>(null)

  const chatbots = useQuery({ queryKey: queryKeys.chatbots, queryFn: listChatbots })
  const chatbot = chatbots.data?.find((bot) => bot.id === chatbotId)

  const documents = useQuery({
    queryKey: queryKeys.documents(chatbotId),
    queryFn: () => listDocuments(chatbotId),
    // While a document is processing, check again every 2 seconds until it is ready or failed.
    refetchInterval: (query) =>
      query.state.data?.some((document) => document.status === 'processing') ? POLL_INTERVAL_MS : false,
  })

  const refreshDocuments = () => queryClient.invalidateQueries({ queryKey: queryKeys.documents(chatbotId) })

  /** Runs a document action, then reloads the list; failures are shown above the list. */
  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
    } catch (caught) {
      setActionError(errorMessage(caught))
    }
    await refreshDocuments()
  }

  async function handleUpload(upload: DocumentUpload) {
    await addDocument(chatbotId, upload)
    await refreshDocuments()
  }

  async function handleSaveSettings(fields: ChatbotFields) {
    await updateChatbot(chatbotId, fields)
    await queryClient.invalidateQueries({ queryKey: queryKeys.chatbots })
  }

  async function handleDeleteChatbot() {
    if (!window.confirm('Delete this chatbot with all its documents and conversations?')) return
    try {
      await deleteChatbot(chatbotId)
      await queryClient.invalidateQueries({ queryKey: queryKeys.chatbots })
      await queryClient.invalidateQueries({ queryKey: queryKeys.conversations })
      navigate('/')
    } catch (caught) {
      setActionError(errorMessage(caught))
    }
  }

  if (chatbots.isLoading) return <p className="p-6 text-sm text-muted">Loading…</p>
  if (!chatbot) return <p className={`p-6 ${errorText}`}>Chatbot not found.</p>

  return (
    <main className="overflow-y-auto p-6">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="flex items-center justify-between gap-4">
          <h1 className="truncate font-serif text-3xl text-ink">{chatbot.name}</h1>
          <Link to={`/bots/${chatbot.id}`} className="shrink-0 text-sm text-clay-dark underline-offset-4 hover:underline">
            Chat with {chatbot.name}
          </Link>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-ink">Documents</h2>
          <UploadForm onUpload={handleUpload} />

          {actionError && <p role="alert" className={errorText}>{actionError}</p>}
          {documents.isError && <p className={errorText}>Documents could not be loaded.</p>}
          {documents.data?.length === 0 && (
            <p className="text-sm text-muted">No documents yet. Upload one for this chatbot to answer from.</p>
          )}

          <ul className="space-y-2">
            {documents.data?.map((document) => (
              <DocumentRow
                key={document.id}
                chatbotId={chatbotId}
                document={document}
                onReplace={(file) => run(() => replaceDocument(chatbotId, document.id, file))}
                onRetry={() => run(() => retryDocument(chatbotId, document.id))}
                onDelete={() => {
                  if (window.confirm(`Delete "${document.name}"?`)) {
                    void run(() => deleteDocument(chatbotId, document.id))
                  }
                }}
              />
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-ink">Settings</h2>
          {/* The key resets the form when switching to another chatbot. */}
          <ChatbotForm key={chatbot.id} initial={chatbot} submitLabel="Save changes" onSubmit={handleSaveSettings} />
        </section>

        <section className="space-y-3 border-t border-line pt-6">
          <h2 className="font-serif text-xl text-ink">Delete chatbot</h2>
          <p className="text-sm text-muted">
            Removes the chatbot, its documents and all its conversations. This cannot be undone.
          </p>
          <button type="button" className={dangerButton} onClick={handleDeleteChatbot}>
            Delete {chatbot.name}
          </button>
        </section>
      </div>
    </main>
  )
}
