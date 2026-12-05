import { api } from './http.ts'
import type { DocumentInfo } from './types.ts'

/** A document is uploaded either as a file or as pasted text with a name. */
export type DocumentUpload = File | { name: string; text: string }

const documentsUrl = (chatbotId: string) => `/chatbots/${chatbotId}/documents`

function toRequestBody(upload: DocumentUpload) {
  if (!(upload instanceof File)) return upload
  const form = new FormData()
  form.append('file', upload)
  return form
}

export const listDocuments = async (chatbotId: string) =>
  (await api.get<DocumentInfo[]>(documentsUrl(chatbotId))).data

export const addDocument = async (chatbotId: string, upload: DocumentUpload) =>
  (await api.post<DocumentInfo>(documentsUrl(chatbotId), toRequestBody(upload))).data

export const replaceDocument = async (chatbotId: string, documentId: string, upload: DocumentUpload) =>
  (await api.put<DocumentInfo>(`${documentsUrl(chatbotId)}/${documentId}`, toRequestBody(upload))).data

export const retryDocument = async (chatbotId: string, documentId: string) =>
  (await api.post<DocumentInfo>(`${documentsUrl(chatbotId)}/${documentId}/retry`)).data

export const deleteDocument = async (chatbotId: string, documentId: string) => {
  await api.delete(`${documentsUrl(chatbotId)}/${documentId}`)
}

/** Link to download the original file. */
export const documentFileUrl = (chatbotId: string, documentId: string) =>
  `/api${documentsUrl(chatbotId)}/${documentId}/file`
