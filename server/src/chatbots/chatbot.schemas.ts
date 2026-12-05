import { z } from 'zod'

export const createChatbotSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50),
  instructions: z.string().trim().max(2000).default(''),
})

export const updateChatbotSchema = createChatbotSchema.partial()
