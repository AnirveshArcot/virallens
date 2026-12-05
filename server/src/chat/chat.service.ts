import { config } from '../config.ts'
import { notFound } from '../common/errors.ts'
import type {
  Conversation as ApiConversation,
  Message as ApiMessage,
  Source,
} from '../common/apiTypes.ts'
import { streamChat, type ChatMessage } from '../ai/openrouter.ts'
import { DEFAULT_SYSTEM_PROMPT, customBotSystemPrompt } from '../ai/prompts.ts'
import { hybridSearch } from '../ai/retrieval.ts'
import { getOwnedChatbot } from '../chatbots/chatbot.access.ts'
import { Conversation } from './conversation.model.ts'
import { Message } from './message.model.ts'

type ConversationRecord = InstanceType<typeof Conversation>
type MessageRecord = InstanceType<typeof Message>

const toApiConversation = (conversation: ConversationRecord): ApiConversation => ({
  id: String(conversation._id),
  chatbotId: conversation.chatbotId ? String(conversation.chatbotId) : null,
  title: conversation.title,
  updatedAt: conversation.updatedAt.toISOString(),
})

const toApiMessage = (message: MessageRecord): ApiMessage => ({
  id: String(message._id),
  role: message.role,
  content: message.content,
  sources: message.sources.map((source) => ({
    documentId: String(source.documentId),
    documentName: source.documentName,
    page: source.page ?? null,
    text: source.text,
  })),
  createdAt: message.createdAt.toISOString(),
})

async function getOwnedConversation(userId: string, conversationId: string) {
  const conversation = await Conversation.findOne({ _id: conversationId, userId })
  if (!conversation) throw notFound('Conversation')
  return conversation
}

// ---------- history ----------

export async function listConversations(userId: string) {
  const conversations = await Conversation.find({ userId }).sort({ updatedAt: -1 })
  return conversations.map(toApiConversation)
}

export async function listMessages(userId: string, conversationId: string) {
  const conversation = await getOwnedConversation(userId, conversationId)
  const messages = await Message.find({ conversationId: conversation._id }).sort({ createdAt: 1 })
  return messages.map(toApiMessage)
}

export async function deleteConversation(userId: string, conversationId: string) {
  const conversation = await getOwnedConversation(userId, conversationId)
  await Message.deleteMany({ conversationId: conversation._id })
  await conversation.deleteOne()
}

export async function deleteConversationsOfChatbot(userId: string, chatbotId: string) {
  const conversations = await Conversation.find({ userId, chatbotId })
  await Message.deleteMany({ conversationId: { $in: conversations.map((c) => c._id) } })
  await Conversation.deleteMany({ userId, chatbotId })
}

// ---------- sending a message ----------

type SendInput = { message: string; conversationId?: string; chatbotId?: string }

/**
 * First half of a chat turn: everything that happens before the reply streams.
 * Finds or creates the conversation, saves the user's message, retrieves
 * passages for custom chatbots, and builds the prompt.
 */
export async function startTurn(userId: string, input: SendInput) {
  const conversation = input.conversationId
    ? await getOwnedConversation(userId, input.conversationId)
    : await startConversation(userId, input)

  // Read the earlier messages before saving the new one, so it is not included twice.
  const recent = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: -1 })
    .limit(config.chat.historyMessages)
  const history: ChatMessage[] = recent
    .reverse()
    .map((message) => ({ role: message.role, content: message.content }))

  await Message.create({
    conversationId: conversation._id,
    userId,
    role: 'user',
    content: input.message,
  })

  const { systemPrompt, sources } = await prepareContext(userId, conversation, input.message)

  return {
    conversation: toApiConversation(conversation),
    sources,
    prompt: [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: input.message },
    ] satisfies ChatMessage[],
  }
}

async function startConversation(userId: string, input: SendInput) {
  if (input.chatbotId) await getOwnedChatbot(userId, input.chatbotId)
  return Conversation.create({
    userId,
    chatbotId: input.chatbotId ?? null,
    title: input.message.slice(0, config.chat.titleLength),
  })
}

/** The default bot only needs its prompt; a custom bot also searches its documents. */
async function prepareContext(userId: string, conversation: ConversationRecord, message: string) {
  if (!conversation.chatbotId) {
    return { systemPrompt: DEFAULT_SYSTEM_PROMPT, sources: [] as Source[] }
  }
  const chatbotId = String(conversation.chatbotId)
  const chatbot = await getOwnedChatbot(userId, chatbotId)
  const sources = await hybridSearch(message, { userId, chatbotId })
  return {
    systemPrompt: customBotSystemPrompt(chatbot.name, chatbot.instructions, sources),
    sources,
  }
}

/** Second half of a chat turn: yields the reply as it is generated. */
export const streamReply = (prompt: ChatMessage[]) => streamChat(prompt)

/** Final step of a chat turn: saves the finished reply with its sources. */
export async function saveReply(
  userId: string,
  conversationId: string,
  content: string,
  sources: Source[],
) {
  const message = await Message.create({
    conversationId,
    userId,
    role: 'assistant',
    content,
    sources,
  })
  // Moves the conversation to the top of the history list.
  await Conversation.updateOne({ _id: conversationId }, { updatedAt: new Date() })
  return toApiMessage(message)
}
