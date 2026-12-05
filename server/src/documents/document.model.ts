import { Schema, model } from 'mongoose'

const documentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    chatbotId: { type: Schema.Types.ObjectId, ref: 'Chatbot', required: true, index: true },
    name: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    fileId: { type: Schema.Types.ObjectId, required: true }, // the original file in GridFS
    status: { type: String, enum: ['processing', 'ready', 'failed'] as const, required: true },
    error: { type: String, default: null },
    chunkCount: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export const Document = model('Document', documentSchema)
