import { Schema, model } from 'mongoose'

/** A passage a custom chatbot's answer was based on, saved so history can show it. */
const sourceSchema = new Schema(
  {
    documentId: { type: Schema.Types.ObjectId, required: true },
    documentName: { type: String, required: true },
    page: { type: Number, default: null },
    text: { type: String, required: true },
  },
  { _id: false },
)

const messageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'] as const, required: true },
    content: { type: String, required: true },
    sources: { type: [sourceSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

messageSchema.index({ conversationId: 1, createdAt: 1 })

export const Message = model('Message', messageSchema)
