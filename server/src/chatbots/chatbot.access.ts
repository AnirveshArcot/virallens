import { notFound } from '../common/errors.ts'
import { Chatbot } from './chatbot.model.ts'

/** Returns the chatbot only if it belongs to the user; otherwise a 404. */
export async function getOwnedChatbot(userId: string, chatbotId: string) {
  const chatbot = await Chatbot.findOne({ _id: chatbotId, userId })
  if (!chatbot) throw notFound('Chatbot')
  return chatbot
}
