import { rateLimit } from 'express-rate-limit'

const MINUTE = 60 * 1000

function limiter(windowMs: number, limit: number, perUser: boolean) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    // Per-user limiters run after requireAuth; the others fall back to the client IP.
    ...(perUser && { keyGenerator: (req) => req.userId }),
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please slow down' } },
  })
}

/** Slows password guessing: 10 attempts per 15 minutes per IP. */
export const authLimiter = limiter(15 * MINUTE, 10, false)

/** Protects the AI quota: 20 messages per minute per user. */
export const chatLimiter = limiter(MINUTE, 20, true)

/** Protects the embedding quota: 10 uploads per minute per user. */
export const uploadLimiter = limiter(MINUTE, 10, true)
