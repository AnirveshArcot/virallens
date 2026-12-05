import { api } from './http.ts'
import type { Conversation, Message } from './types.ts'

export const listConversations = async () => (await api.get<Conversation[]>('/chat/history')).data

export const listMessages = async (conversationId: string) =>
  (await api.get<Message[]>(`/chat/history/${conversationId}`)).data

export const deleteConversation = async (conversationId: string) => {
  await api.delete(`/chat/history/${conversationId}`)
}
