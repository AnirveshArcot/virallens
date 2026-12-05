import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  OPENROUTER_API_KEY: z.string().min(1),
  CHAT_MODEL: z.string().default('nvidia/nemotron-3-ultra-550b-a55b:free'),
  EMBEDDING_MODEL: z.string().default('nvidia/nemotron-3.5-embed-1b:free'),
  EMBEDDING_DIMENSIONS: z.coerce.number().default(1024),
  TRUST_PROXY_HOPS: z.coerce.number().default(1),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment variables (see server/.env.example):')
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}
const env = parsed.data

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

export const config = {
  isProduction: env.NODE_ENV === 'production',
  port: env.PORT,
  mongodbUri: env.MONGODB_URI,
  trustProxyHops: env.TRUST_PROXY_HOPS,

  auth: {
    jwtSecret: env.JWT_SECRET,
    accessTokenTtlMs: 15 * MINUTE,
    refreshTokenTtlMs: 7 * DAY,
    bcryptCost: 12,
  },

  ai: {
    apiKey: env.OPENROUTER_API_KEY,
    chatModel: env.CHAT_MODEL,
    embeddingModel: env.EMBEDDING_MODEL,
    embeddingDimensions: env.EMBEDDING_DIMENSIONS,
    embeddingBatchSize: 32,
    maxReplyTokens: 800,
  },

  limits: {
    chatbotsPerUser: 2,
    documentsPerChatbot: 10,
    fileSizeBytes: 5 * 1024 * 1024,
    messageLength: 4000,
    pastedTextLength: 200_000,
  },

  chat: {
    historyMessages: 10, // earlier messages sent to the model as context
    titleLength: 50,
  },

  retrieval: {
    chunkSize: 1000, // characters
    chunkOverlap: 150,
    candidatesPerSearch: 20,
    passagesInPrompt: 5,
  },
}
