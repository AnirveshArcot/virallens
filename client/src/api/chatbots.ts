import { api } from './http.ts'
import type { Chatbot } from './types.ts'

export type ChatbotFields = { name: string; instructions: string }

export const listChatbots = async () => (await api.get<Chatbot[]>('/chatbots')).data

export const createChatbot = async (fields: ChatbotFields) =>
  (await api.post<Chatbot>('/chatbots', fields)).data

export const updateChatbot = async (chatbotId: string, fields: ChatbotFields) =>
  (await api.patch<Chatbot>(`/chatbots/${chatbotId}`, fields)).data

export const deleteChatbot = async (chatbotId: string) => {
  await api.delete(`/chatbots/${chatbotId}`)
}
