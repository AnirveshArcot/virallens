import OpenAI from 'openai'
import { config } from '../config.ts'

// OpenRouter speaks the OpenAI API, so the official OpenAI client works with a different base URL.
const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: config.ai.apiKey,
})

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

/** Yields the model's reply piece by piece as it is generated. */
export async function* streamChat(messages: ChatMessage[]): AsyncGenerator<string> {
  const stream = await client.chat.completions.create({
    model: config.ai.chatModel,
    messages,
    max_tokens: config.ai.maxReplyTokens,
    stream: true,
  })
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content
    if (text) yield text
  }
}

/** Returns one embedding vector per input text. */
export async function embed(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = []
  for (let start = 0; start < texts.length; start += config.ai.embeddingBatchSize) {
    const batch = texts.slice(start, start + config.ai.embeddingBatchSize)
    const response = await client.embeddings.create({
      model: config.ai.embeddingModel,
      input: batch,
      encoding_format: 'float',
      dimensions: config.ai.embeddingDimensions, // shorter vectors use less database storage
    })
    // Results can arrive in any order; `index` says which input each belongs to.
    const ordered = [...response.data].sort((a, b) => a.index - b.index)
    vectors.push(...ordered.map((item) => item.embedding))
  }

  const wrongSize = vectors.find((vector) => vector.length !== config.ai.embeddingDimensions)
  if (vectors.length !== texts.length || wrongSize) {
    throw new Error(
      `Embedding model returned vectors of size ${wrongSize?.length}; set EMBEDDING_DIMENSIONS to match (now ${config.ai.embeddingDimensions})`,
    )
  }
  return vectors
}
