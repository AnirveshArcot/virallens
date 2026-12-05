import { z } from 'zod'
import { config } from '../config.ts'
import { objectId } from '../common/objectId.ts'

export const sendMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(config.limits.messageLength),
  // Continue an existing conversation...
  conversationId: objectId.optional(),
  // ...or start a new one, with a custom chatbot (omit for the default support bot).
  chatbotId: objectId.optional(),
})
