import { Schema, model } from 'mongoose'

/** A custom chatbot. The default support bot has no record (see conversation.chatbotId). */
const chatbotSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    instructions: { type: String, default: '' },
  },
  { timestamps: true },
)

export const Chatbot = model('Chatbot', chatbotSchema)
