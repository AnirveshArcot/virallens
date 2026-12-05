// Shapes the API returns. Keep in sync with server/src/common/apiTypes.ts.

export type User = { id: string; name: string; email: string }

export type Chatbot = { id: string; name: string; instructions: string }

export type Conversation = {
  id: string
  chatbotId: string | null // null = default support bot
  title: string
  updatedAt: string
}

export type Source = {
  documentId: string
  documentName: string
  page: number | null
  text: string
}

export type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources: Source[]
  createdAt: string
}

export type DocumentStatus = 'processing' | 'ready' | 'failed'

export type DocumentInfo = {
  id: string
  name: string
  sizeBytes: number
  status: DocumentStatus
  error: string | null
  chunkCount: number
  updatedAt: string
}
