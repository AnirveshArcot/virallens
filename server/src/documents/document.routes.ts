import { Router, type Request } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.ts'
import { AppError } from '../common/errors.ts'
import { objectId } from '../common/objectId.ts'
import { uploadLimiter } from '../common/rateLimit.ts'
import {
  addDocument,
  deleteDocument,
  listDocuments,
  openOriginalFile,
  replaceDocument,
  retryDocument,
  type Scope,
  type Upload,
} from './document.service.ts'

// Mounted at /chatbots/:chatbotId/documents
export const documentRoutes = Router({ mergeParams: true })

// Files are held in memory, which is safe because of the 5 MB limit.
const acceptFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.limits.fileSizeBytes, files: 1 },
}).single('file')

const pastedTextSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  text: z.string().trim().min(1, 'Text is required').max(config.limits.pastedTextLength),
})

const scopeOf = (req: Request): Scope => ({
  userId: req.userId,
  chatbotId: objectId.parse(req.params.chatbotId),
})

/** A request carries either an uploaded file or pasted text ({ name, text }). */
function uploadOf(req: Request): Upload {
  if (req.file) return { name: req.file.originalname, file: req.file.buffer }
  if (req.is('multipart/form-data')) throw new AppError(400, 'NO_FILE', 'Choose a file to upload')

  const { name, text } = pastedTextSchema.parse(req.body)
  return { name: /\.(txt|md)$/i.test(name) ? name : `${name}.txt`, file: Buffer.from(text, 'utf8') }
}

documentRoutes.get('/', async (req, res) => {
  res.json(await listDocuments(scopeOf(req)))
})

documentRoutes.post('/', uploadLimiter, acceptFile, async (req, res) => {
  res.status(202).json(await addDocument(scopeOf(req), uploadOf(req)))
})

documentRoutes.put('/:documentId', uploadLimiter, acceptFile, async (req, res) => {
  const documentId = objectId.parse(req.params.documentId)
  res.status(202).json(await replaceDocument(scopeOf(req), documentId, uploadOf(req)))
})

documentRoutes.post('/:documentId/retry', uploadLimiter, async (req, res) => {
  const documentId = objectId.parse(req.params.documentId)
  res.status(202).json(await retryDocument(scopeOf(req), documentId))
})

documentRoutes.delete('/:documentId', async (req, res) => {
  await deleteDocument(scopeOf(req), objectId.parse(req.params.documentId))
  res.status(204).end()
})

documentRoutes.get('/:documentId/file', async (req, res) => {
  const file = await openOriginalFile(scopeOf(req), objectId.parse(req.params.documentId))
  res.attachment(file.name)
  file.stream.pipe(res)
})
