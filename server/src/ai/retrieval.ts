import { Types } from 'mongoose'
import { config } from '../config.ts'
import type { Source } from '../common/apiTypes.ts'
import { Chunk } from '../documents/chunk.model.ts'
import { Document } from '../documents/document.model.ts'
import { embed } from './openrouter.ts'

export const VECTOR_INDEX = 'chunk_vector'
export const TEXT_INDEX = 'chunk_text'

type Hit = { _id: Types.ObjectId; documentId: Types.ObjectId; page: number | null; text: string }
type Scope = { userId: string; chatbotId: string }

const { candidatesPerSearch, passagesInPrompt } = config.retrieval
const hitFields = { documentId: 1, page: 1, text: 1 }

/** Finds chunks whose meaning is close to the query. */
function vectorSearch(queryVector: number[], scope: Scope): Promise<Hit[]> {
  return Chunk.aggregate<Hit>([
    {
      $vectorSearch: {
        index: VECTOR_INDEX,
        path: 'embedding',
        queryVector,
        numCandidates: candidatesPerSearch * 10,
        limit: candidatesPerSearch,
        filter: {
          userId: new Types.ObjectId(scope.userId),
          chatbotId: new Types.ObjectId(scope.chatbotId),
        },
      },
    },
    { $project: hitFields },
  ])
}

/** Finds chunks that contain the query's words. */
function textSearch(query: string, scope: Scope): Promise<Hit[]> {
  return Chunk.aggregate<Hit>([
    {
      $search: {
        index: TEXT_INDEX,
        compound: {
          must: [{ text: { query, path: 'text' } }],
          filter: [
            { equals: { path: 'userId', value: new Types.ObjectId(scope.userId) } },
            { equals: { path: 'chatbotId', value: new Types.ObjectId(scope.chatbotId) } },
          ],
        },
      },
    },
    { $limit: candidatesPerSearch },
    { $project: hitFields },
  ])
}

/**
 * Reciprocal rank fusion: merges ranked lists into one. A hit scores
 * 1 / (60 + rank) in each list it appears in, so hits that rank well in
 * both the keyword and the vector search come out on top.
 */
export function fuseByRank<T extends { _id: { toString(): string } }>(rankedLists: T[][]): T[] {
  const RANK_CONSTANT = 60
  const scores = new Map<string, { hit: T; score: number }>()

  for (const list of rankedLists) {
    list.forEach((hit, rank) => {
      const id = hit._id.toString()
      const entry = scores.get(id) ?? { hit, score: 0 }
      entry.score += 1 / (RANK_CONSTANT + rank + 1)
      scores.set(id, entry)
    })
  }

  return [...scores.values()].sort((a, b) => b.score - a.score).map((entry) => entry.hit)
}

/** Hybrid search over one chatbot's documents; returns the best passages with their source. */
export async function hybridSearch(query: string, scope: Scope): Promise<Source[]> {
  const [queryVector] = await embed([query])
  const [vectorHits, textHits] = await Promise.all([
    vectorSearch(queryVector, scope),
    textSearch(query, scope),
  ])
  const hits = fuseByRank([vectorHits, textHits]).slice(0, passagesInPrompt)

  const documents = await Document.find({ _id: { $in: hits.map((hit) => hit.documentId) } })
  const nameById = new Map(documents.map((doc) => [String(doc._id), doc.name]))

  return hits.map((hit) => ({
    documentId: String(hit.documentId),
    documentName: nameById.get(String(hit.documentId)) ?? 'Deleted document',
    page: hit.page,
    text: hit.text,
  }))
}

const vectorIndexDefinition = {
  fields: [
    {
      type: 'vector',
      path: 'embedding',
      numDimensions: config.ai.embeddingDimensions,
      similarity: 'cosine',
    },
    { type: 'filter', path: 'userId' },
    { type: 'filter', path: 'chatbotId' },
  ],
}

const textIndexDefinition = {
  mappings: {
    dynamic: false,
    fields: {
      text: { type: 'string' },
      userId: { type: 'objectId' },
      chatbotId: { type: 'objectId' },
    },
  },
}

/**
 * Creates the two Atlas search indexes on the chunks collection if they are
 * missing, and resizes the vector index if the embedding model has changed.
 */
export async function ensureSearchIndexes() {
  await Chunk.createCollection()
  const existing = await Chunk.listSearchIndexes()
  const vectorIndex = existing.find((index) => index.name === VECTOR_INDEX)
  const textIndex = existing.find((index) => index.name === TEXT_INDEX)

  if (!vectorIndex) {
    await Chunk.createSearchIndex({
      name: VECTOR_INDEX,
      type: 'vectorSearch',
      definition: vectorIndexDefinition,
    })
  } else {
    const fields: { numDimensions?: number }[] = vectorIndex.latestDefinition?.fields ?? []
    const currentSize = fields.find((field) => field.numDimensions)?.numDimensions
    if (currentSize !== config.ai.embeddingDimensions) {
      // Chunks embedded with the old model no longer match; their documents must be re-uploaded.
      await Chunk.updateSearchIndex(VECTOR_INDEX, vectorIndexDefinition)
    }
  }

  if (!textIndex) {
    await Chunk.createSearchIndex({ name: TEXT_INDEX, type: 'search', definition: textIndexDefinition })
  }
}
