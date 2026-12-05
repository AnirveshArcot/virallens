import cookieParser from 'cookie-parser'
import express from 'express'
import { config } from './config.ts'
import { authRoutes } from './auth/auth.routes.ts'
import { chatRoutes } from './chat/chat.routes.ts'
import { chatbotRoutes } from './chatbots/chatbot.routes.ts'
import { requireAuth } from './common/auth.middleware.ts'
import { AppError, errorHandler } from './common/errors.ts'

export const app = express()

// Needed behind a proxy (Vite, Vercel, Render) so rate limits see the real client IP.
app.set('trust proxy', config.trustProxyHops)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

const api = express.Router()
api.get('/health', (_req, res) => res.json({ ok: true }))
api.use('/auth', authRoutes)
api.use('/chat', requireAuth, chatRoutes)
api.use('/chatbots', requireAuth, chatbotRoutes)
app.use('/api', api)

app.use(() => {
  throw new AppError(404, 'NOT_FOUND', 'Route not found')
})
app.use(errorHandler)
