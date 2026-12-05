import { buffer } from 'node:stream/consumers'
import mongoose, { type Types } from 'mongoose'

// Original uploads are kept in MongoDB GridFS, in the "originals" bucket.
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: 'originals' })

export function saveFile(name: string, file: Buffer): Promise<Types.ObjectId> {
  return new Promise((resolve, reject) => {
    const upload = bucket().openUploadStream(name)
    upload.once('finish', () => resolve(upload.id))
    upload.once('error', reject)
    upload.end(file)
  })
}

export const readFile = (fileId: Types.ObjectId) => buffer(bucket().openDownloadStream(fileId))

export const openFile = (fileId: Types.ObjectId) => bucket().openDownloadStream(fileId)

export async function deleteFile(fileId: Types.ObjectId) {
  try {
    await bucket().delete(fileId)
  } catch (err) {
    // Already gone (e.g. a delete that was interrupted earlier): nothing left to do.
    if (!(err instanceof Error && err.message.includes('File not found'))) throw err
  }
}
