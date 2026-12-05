import { config } from '../config.ts'
import { AppError } from '../common/errors.ts'
import type { Chatbot as ApiChatbot } from '../common/apiTypes.ts'
import { deleteConversationsOfChatbot } from '../chat/chat.service.ts'
import { deleteAllDocuments } from '../documents/document.service.ts'
import { getOwnedChatbot } from './chatbot.access.ts'
import { Chatbot } from './chatbot.model.ts'

type ChatbotFields = { name: string; instructions: string }

const toApiChatbot = (bot: InstanceType<typeof Chatbot>): ApiChatbot => ({
  id: String(bot._id),
  name: bot.name,
  instructions: bot.instructions,
})

export async function listChatbots(userId: string) {
  const chatbots = await Chatbot.find({ userId }).sort({ createdAt: 1 })
  return chatbots.map(toApiChatbot)
}

export async function createChatbot(userId: string, fields: ChatbotFields) {
  if ((await Chatbot.countDocuments({ userId })) >= config.limits.chatbotsPerUser) {
    throw new AppError(
      403,
      'CHATBOT_LIMIT',
      `You can create up to ${config.limits.chatbotsPerUser} chatbots`,
    )
  }
  return toApiChatbot(await Chatbot.create({ userId, ...fields }))
}

export async function updateChatbot(userId: string, chatbotId: string, fields: Partial<ChatbotFields>) {
  const chatbot = await getOwnedChatbot(userId, chatbotId)
  chatbot.set(fields)
  await chatbot.save()
  return toApiChatbot(chatbot)
}

/**
 * Deletes a chatbot with its documents, chunks, files and conversations.
 * The chatbot record goes last, so an interrupted delete can be repeated.
 */
export async function deleteChatbot(userId: string, chatbotId: string) {
  const chatbot = await getOwnedChatbot(userId, chatbotId)
  await deleteAllDocuments({ userId, chatbotId })
  await deleteConversationsOfChatbot(userId, chatbotId)
  await chatbot.deleteOne()
}
