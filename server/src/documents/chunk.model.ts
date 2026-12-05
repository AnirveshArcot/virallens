import { Schema, model } from 'mongoose'

/**
 * One searchable piece of a document. userId, chatbotId and documentId are
 * copied onto every chunk so searches can be filtered to one user's chatbot
 * and deleting a document can delete exactly its chunks.
 */
const chunkSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  chatbotId: { type: Schema.Types.ObjectId, required: true },
  documentId: { type: Schema.Types.ObjectId, required: true, index: true },
  index: { type: Number, required: true }, // position within the document
  page: { type: Number, default: null }, // PDFs only
  text: { type: String, required: true },
  embedding: { type: [Number], required: true },
})

export const Chunk = model('Chunk', chunkSchema)
