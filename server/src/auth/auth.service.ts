import { createHash, randomBytes, randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import type { Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.ts'
import { AppError } from '../common/errors.ts'
import type { User as ApiUser } from '../common/apiTypes.ts'
import { RefreshToken } from './refreshToken.model.ts'
import { User } from './user.model.ts'

export const ACCESS_COOKIE = 'access_token'
export const REFRESH_COOKIE = 'refresh_token'

const ACCESS_COOKIE_PATH = '/api'
const REFRESH_COOKIE_PATH = '/api/auth' // the refresh token is only ever sent to auth routes

const { jwtSecret, accessTokenTtlMs, refreshTokenTtlMs, bcryptCost } = config.auth

const invalidSession = () => new AppError(401, 'UNAUTHENTICATED', 'Please log in')

// ---------- users ----------

type UserFields = { _id: unknown; name: string; email: string }

const toApiUser = (user: UserFields): ApiUser => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
})

export async function signup(input: { name: string; email: string; password: string }) {
  const email = input.email.toLowerCase()
  if (await User.exists({ email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'Email is already registered', {
      email: 'Email is already registered',
    })
  }
  const passwordHash = await bcrypt.hash(input.password, bcryptCost)
  const user = await User.create({ name: input.name, email, passwordHash })
  return toApiUser(user)
}

export async function login(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email.toLowerCase() })
  // Same message for an unknown email and a wrong password, so neither can be probed.
  const passwordMatches = user && (await bcrypt.compare(input.password, user.passwordHash))
  if (!user || !passwordMatches) {
    throw new AppError(401, 'BAD_CREDENTIALS', 'Incorrect email or password')
  }
  return toApiUser(user)
}

export async function getUser(userId: string) {
  const user = await User.findById(userId)
  if (!user) throw invalidSession()
  return toApiUser(user)
}

// ---------- tokens ----------

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** Returns the user id inside a valid access token, or null. */
export function verifyAccessToken(token: unknown): string | null {
  if (typeof token !== 'string') return null
  try {
    const payload = jwt.verify(token, jwtSecret)
    return typeof payload === 'object' && payload.sub ? payload.sub : null
  } catch {
    return null
  }
}

/** Sets a fresh access token and refresh token as httpOnly cookies. */
async function setSessionCookies(res: Response, userId: string, familyId: string) {
  const accessToken = jwt.sign({}, jwtSecret, {
    subject: userId,
    expiresIn: accessTokenTtlMs / 1000,
  })

  const refreshToken = randomBytes(32).toString('hex')
  await RefreshToken.create({
    userId,
    tokenHash: hashToken(refreshToken),
    familyId,
    expiresAt: new Date(Date.now() + refreshTokenTtlMs),
  })

  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.isProduction } as const
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieOptions,
    path: ACCESS_COOKIE_PATH,
    maxAge: accessTokenTtlMs,
  })
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieOptions,
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshTokenTtlMs,
  })
}

/** Starts a new login: a new token family. */
export const startSession = (res: Response, userId: string) =>
  setSessionCookies(res, userId, randomUUID())

/**
 * Swaps a refresh token for a new pair. Each refresh token works once.
 * If a token that was already used shows up again, someone has a stolen copy,
 * so the whole login (token family) is revoked.
 */
export async function rotateSession(res: Response, refreshToken: unknown) {
  if (typeof refreshToken !== 'string') throw invalidSession()
  const tokenHash = hashToken(refreshToken)

  // Marking the token used and reading it is one atomic step, so two
  // simultaneous refreshes cannot both succeed with the same token.
  const token = await RefreshToken.findOneAndUpdate(
    { tokenHash, usedAt: null, expiresAt: { $gt: new Date() } },
    { usedAt: new Date() },
  )

  if (!token) {
    const reused = await RefreshToken.findOne({ tokenHash, usedAt: { $ne: null } })
    if (reused) await RefreshToken.deleteMany({ familyId: reused.familyId })
    clearSessionCookies(res)
    throw invalidSession()
  }

  await setSessionCookies(res, String(token.userId), token.familyId)
}

/** Logs out: revokes the token family and clears both cookies. */
export async function endSession(res: Response, refreshToken: unknown) {
  if (typeof refreshToken === 'string') {
    const token = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) })
    if (token) await RefreshToken.deleteMany({ familyId: token.familyId })
  }
  clearSessionCookies(res)
}

function clearSessionCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { path: ACCESS_COOKIE_PATH })
  res.clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH })
}
