import type { Types } from 'mongoose'
import { embed } from '../ai/openrouter.ts'
import { Chunk } from './chunk.model.ts'
import { chunkText } from './chunkText.ts'
import { Document } from './document.model.ts'
import { extractText } from './extractText.ts'
import { readFile } from './fileStore.ts'

/**
 * Turns a stored file into searchable chunks: extract text, split, embed, save.
 * Runs in the background after an upload, so it never throws; the outcome is
 * recorded on the document as 'ready' or 'failed'.
 */
export async function ingest(documentId: Types.ObjectId) {
  try {
    const document = await Document.findById(documentId)
    if (!document) return // deleted before processing started

    const file = await readFile(document.fileId)
    const pages = await extractText(document.name, file)
    const pieces = pages.flatMap(({ page, text }) => chunkText(text).map((text) => ({ page, text })))
    if (pieces.length === 0) {
      throw new Error('No text found in this file (scanned PDFs are not supported)')
    }

    const embeddings = await embed(pieces.map((piece) => piece.text))
    await Chunk.insertMany(
      pieces.map((piece, index) => ({
        userId: document.userId,
        chatbotId: document.chatbotId,
        documentId,
        index,
        page: piece.page,
        text: piece.text,
        embedding: embeddings[index],
      })),
    )

    const saved = await Document.findOneAndUpdate(
      { _id: documentId, status: 'processing' },
      { status: 'ready', chunkCount: pieces.length, error: null },
    )
    // The document was deleted while we were working: remove the chunks we just wrote.
    if (!saved) await Chunk.deleteMany({ documentId })
  } catch (err) {
    console.error(`Ingest failed for document ${documentId}:`, err)
    const reason = err instanceof Error ? err.message.slice(0, 300) : 'Processing failed'
    await Chunk.deleteMany({ documentId })
    await Document.updateOne({ _id: documentId }, { status: 'failed', error: reason, chunkCount: 0 })
  }
}
