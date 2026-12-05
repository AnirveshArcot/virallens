import { Schema, model } from 'mongoose'

const conversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // null = the default support bot; otherwise one of the user's custom chatbots
    chatbotId: { type: Schema.Types.ObjectId, ref: 'Chatbot', default: null },
    title: { type: String, required: true },
  },
  { timestamps: true },
)

conversationSchema.index({ userId: 1, updatedAt: -1 })

export const Conversation = model('Conversation', conversationSchema)
