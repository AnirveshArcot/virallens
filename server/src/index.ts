import mongoose from 'mongoose'
import { app } from './app.ts'
import { config } from './config.ts'
import { ensureSearchIndexes } from './ai/retrieval.ts'
import { failInterruptedDocuments } from './documents/document.service.ts'

await mongoose.connect(config.mongodbUri)
console.log('Connected to MongoDB')

await failInterruptedDocuments()

try {
  await ensureSearchIndexes()
} catch (err) {
  // The default chatbot works without these; custom chatbots need them.
  console.warn('Could not create the Atlas search indexes automatically.')
  console.warn('Create them by hand as described in the README. Reason:', err)
}

app.listen(config.port, () => {
  console.log(`Server listening on port ${config.port}`)
})
