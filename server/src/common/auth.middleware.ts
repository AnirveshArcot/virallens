import type { RequestHandler } from 'express'
import { AppError } from './errors.ts'
import { ACCESS_COOKIE, verifyAccessToken } from '../auth/auth.service.ts'

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth; the id of the logged-in user. */
      userId: string
    }
  }
}

/** Rejects the request unless it carries a valid access token cookie. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const userId = verifyAccessToken(req.cookies[ACCESS_COOKIE])
  if (!userId) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in')
  req.userId = userId
  next()
}
