import { Router } from 'express'
import { requireAuth } from '../common/auth.middleware.ts'
import { authLimiter } from '../common/rateLimit.ts'
import { loginSchema, signupSchema } from './auth.schemas.ts'
import {
  REFRESH_COOKIE,
  endSession,
  getUser,
  login,
  rotateSession,
  signup,
  startSession,
} from './auth.service.ts'

export const authRoutes = Router()

authRoutes.post('/signup', authLimiter, async (req, res) => {
  const user = await signup(signupSchema.parse(req.body))
  await startSession(res, user.id)
  res.status(201).json(user)
})

authRoutes.post('/login', authLimiter, async (req, res) => {
  const user = await login(loginSchema.parse(req.body))
  await startSession(res, user.id)
  res.json(user)
})

authRoutes.post('/refresh', async (req, res) => {
  await rotateSession(res, req.cookies[REFRESH_COOKIE])
  res.status(204).end()
})

authRoutes.post('/logout', async (req, res) => {
  await endSession(res, req.cookies[REFRESH_COOKIE])
  res.status(204).end()
})

authRoutes.get('/me', requireAuth, async (req, res) => {
  res.json(await getUser(req.userId))
})
