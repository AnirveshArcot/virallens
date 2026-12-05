import { config } from '../config.ts'
import { AppError, notFound } from '../common/errors.ts'
import type { DocumentInfo } from '../common/apiTypes.ts'
import { getOwnedChatbot } from '../chatbots/chatbot.access.ts'
import { Chunk } from './chunk.model.ts'
import { Document } from './document.model.ts'
import { fileKind } from './extractText.ts'
import { deleteFile, openFile, saveFile } from './fileStore.ts'
import { ingest } from './ingest.ts'

type DocumentRecord = InstanceType<typeof Document>

/** Identifies one chatbot of one user; every operation below is limited to it. */
export type Scope = { userId: string; chatbotId: string }

export type Upload = { name: string; file: Buffer }

const toApiDocument = (doc: DocumentRecord): DocumentInfo => ({
  id: String(doc._id),
  name: doc.name,
  sizeBytes: doc.sizeBytes,
  status: doc.status,
  error: doc.error ?? null,
  chunkCount: doc.chunkCount,
  updatedAt: doc.updatedAt.toISOString(),
})

function assertSupported(upload: Upload) {
  if (!fileKind(upload.name)) {
    throw new AppError(400, 'UNSUPPORTED_FILE', 'Upload a PDF, .docx, .txt or .md file')
  }
  if (upload.file.length === 0) throw new AppError(400, 'EMPTY_FILE', 'The file is empty')
}

async function getOwnedDocument(scope: Scope, documentId: string) {
  const document = await Document.findOne({ _id: documentId, ...scope })
  if (!document) throw notFound('Document')
  return document
}

function assertNotProcessing(document: DocumentRecord) {
  if (document.status === 'processing') {
    throw new AppError(409, 'STILL_PROCESSING', 'This document is still being processed')
  }
}

export async function listDocuments(scope: Scope) {
  await getOwnedChatbot(scope.userId, scope.chatbotId)
  const documents = await Document.find(scope).sort({ createdAt: -1 })
  return documents.map(toApiDocument)
}

export async function addDocument(scope: Scope, upload: Upload) {
  await getOwnedChatbot(scope.userId, scope.chatbotId)
  assertSupported(upload)
  if ((await Document.countDocuments(scope)) >= config.limits.documentsPerChatbot) {
    throw new AppError(
      403,
      'DOCUMENT_LIMIT',
      `A chatbot can have up to ${config.limits.documentsPerChatbot} documents`,
    )
  }

  const fileId = await saveFile(upload.name, upload.file)
  const document = await Document.create({
    ...scope,
    name: upload.name,
    sizeBytes: upload.file.length,
    fileId,
    status: 'processing',
  })
  void ingest(document._id) // continues in the background
  return toApiDocument(document)
}

/** Replaces a document's content: the old chunks and file go first, then the new file is processed. */
export async function replaceDocument(scope: Scope, documentId: string, upload: Upload) {
  const document = await getOwnedDocument(scope, documentId)
  assertNotProcessing(document)
  assertSupported(upload)

  await Chunk.deleteMany({ documentId: document._id })
  const oldFileId = document.fileId
  document.set({
    name: upload.name,
    sizeBytes: upload.file.length,
    fileId: await saveFile(upload.name, upload.file),
    status: 'processing',
    error: null,
    chunkCount: 0,
  })
  await document.save()
  await deleteFile(oldFileId)

  void ingest(document._id)
  return toApiDocument(document)
}

/** Processes a failed document again from its stored original file. */
export async function retryDocument(scope: Scope, documentId: string) {
  const document = await getOwnedDocument(scope, documentId)
  if (document.status !== 'failed') {
    throw new AppError(409, 'NOT_FAILED', 'Only failed documents can be retried')
  }
  document.set({ status: 'processing', error: null })
  await document.save()

  void ingest(document._id)
  return toApiDocument(document)
}

/**
 * Removes a document and everything derived from it. The document record goes
 * last, so if this is interrupted the user still sees it and can delete again.
 */
async function removeDocument(document: DocumentRecord) {
  await Chunk.deleteMany({ documentId: document._id })
  await deleteFile(document.fileId)
  await document.deleteOne()
}

export async function deleteDocument(scope: Scope, documentId: string) {
  await removeDocument(await getOwnedDocument(scope, documentId))
}

export async function deleteAllDocuments(scope: Scope) {
  for (const document of await Document.find(scope)) {
    await removeDocument(document)
  }
}

export async function openOriginalFile(scope: Scope, documentId: string) {
  const document = await getOwnedDocument(scope, documentId)
  return { name: document.name, stream: openFile(document.fileId) }
}

/**
 * Processing runs inside this server process, so a restart kills it. On startup,
 * mark anything left 'processing' as failed; the user can press Retry.
 */
export async function failInterruptedDocuments() {
  const interrupted = await Document.find({ status: 'processing' })
  for (const document of interrupted) {
    await Chunk.deleteMany({ documentId: document._id })
    document.set({ status: 'failed', error: 'Processing was interrupted. Please retry.', chunkCount: 0 })
    await document.save()
  }
}
