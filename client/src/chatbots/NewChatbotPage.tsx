import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { createChatbot, type ChatbotFields } from '../api/chatbots.ts'
import { queryKeys } from '../queryKeys.ts'
import { ChatbotForm } from './ChatbotForm.tsx'

export function NewChatbotPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function handleCreate(fields: ChatbotFields) {
    const chatbot = await createChatbot(fields)
    await queryClient.invalidateQueries({ queryKey: queryKeys.chatbots })
    navigate(`/bots/${chatbot.id}/documents`)
  }

  return (
    <main className="overflow-y-auto p-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="font-serif text-3xl text-ink">New chatbot</h1>
        <p className="text-sm text-muted">
          A custom chatbot answers from documents you upload. Only you can see it. You can have up to 2.
        </p>
        <ChatbotForm submitLabel="Create chatbot" onSubmit={handleCreate} />
      </div>
    </main>
  )
}
