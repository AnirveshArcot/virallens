import { Router } from 'express'
import { objectId } from '../common/objectId.ts'
import { documentRoutes } from '../documents/document.routes.ts'
import { createChatbotSchema, updateChatbotSchema } from './chatbot.schemas.ts'
import { createChatbot, deleteChatbot, listChatbots, updateChatbot } from './chatbot.service.ts'

export const chatbotRoutes = Router()

chatbotRoutes.get('/', async (req, res) => {
  res.json(await listChatbots(req.userId))
})

chatbotRoutes.post('/', async (req, res) => {
  res.status(201).json(await createChatbot(req.userId, createChatbotSchema.parse(req.body)))
})

chatbotRoutes.patch('/:chatbotId', async (req, res) => {
  const chatbotId = objectId.parse(req.params.chatbotId)
  res.json(await updateChatbot(req.userId, chatbotId, updateChatbotSchema.parse(req.body)))
})

chatbotRoutes.delete('/:chatbotId', async (req, res) => {
  await deleteChatbot(req.userId, objectId.parse(req.params.chatbotId))
  res.status(204).end()
})

chatbotRoutes.use('/:chatbotId/documents', documentRoutes)
