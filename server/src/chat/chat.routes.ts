import { Router, type Response } from 'express'
import { objectId } from '../common/objectId.ts'
import { chatLimiter } from '../common/rateLimit.ts'
import { sendMessageSchema } from './chat.schemas.ts'
import {
  deleteConversation,
  listConversations,
  listMessages,
  saveReply,
  startTurn,
  streamReply,
} from './chat.service.ts'

export const chatRoutes = Router()

/** Writes one Server-Sent Event. */
function sendEvent(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

/**
 * Accepts a message and streams the AI reply as Server-Sent Events:
 *   meta    { conversation }   once, first
 *   token   { text }           many, the reply piece by piece
 *   sources Source[]           once, custom chatbots only
 *   done    { message }        once, the saved reply
 *   error   { message }        instead of done, if the reply failed
 */
chatRoutes.post('/send', chatLimiter, async (req, res) => {
  const input = sendMessageSchema.parse(req.body)
  // Errors up to here (validation, not found) are ordinary JSON error responses.
  const turn = await startTurn(req.userId, input)

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no', // asks proxies not to buffer the stream
  })
  sendEvent(res, 'meta', { conversation: turn.conversation })

  try {
    let reply = ''
    for await (const text of streamReply(turn.prompt)) {
      reply += text
      sendEvent(res, 'token', { text })
    }
    if (!reply.trim()) throw new Error('The model returned an empty reply')

    const message = await saveReply(req.userId, turn.conversation.id, reply, turn.sources)
    if (turn.sources.length > 0) sendEvent(res, 'sources', turn.sources)
    sendEvent(res, 'done', { message })
  } catch (err) {
    console.error('Chat reply failed:', err)
    sendEvent(res, 'error', { message: 'The assistant could not reply. Please try again.' })
  }
  res.end()
})

chatRoutes.get('/history', async (req, res) => {
  res.json(await listConversations(req.userId))
})

chatRoutes.get('/history/:conversationId', async (req, res) => {
  res.json(await listMessages(req.userId, objectId.parse(req.params.conversationId)))
})

chatRoutes.delete('/history/:conversationId', async (req, res) => {
  await deleteConversation(req.userId, objectId.parse(req.params.conversationId))
  res.status(204).end()
})
