import { config } from '../config.ts'

const { chunkSize, chunkOverlap } = config.retrieval

/** Splits text into fixed-size windows that overlap, so nothing is lost at a boundary. */
export function chunkText(text: string): string[] {
  const chunks: string[] = []
  for (let start = 0; start < text.length; start += chunkSize - chunkOverlap) {
    const chunk = text.slice(start, start + chunkSize).trim()
    if (chunk) chunks.push(chunk)
  }
  return chunks
}
