import mammoth from 'mammoth'
import { PDFParse } from 'pdf-parse'

export type FileKind = 'pdf' | 'docx' | 'text'
export type PageText = { page: number | null; text: string }

/** Decides how to read a file from its name; null means the type is not supported. */
export function fileKind(fileName: string): FileKind | null {
  const extension = fileName.toLowerCase().split('.').pop()
  if (extension === 'pdf') return 'pdf'
  if (extension === 'docx') return 'docx'
  if (extension === 'txt' || extension === 'md') return 'text'
  return null
}

/** Extracts plain text. PDFs come back page by page so chunks can cite their page. */
export async function extractText(fileName: string, file: Buffer): Promise<PageText[]> {
  switch (fileKind(fileName)) {
    case 'pdf': {
      const parser = new PDFParse({ data: new Uint8Array(file) })
      try {
        const result = await parser.getText()
        return result.pages.map((page) => ({ page: page.num, text: page.text }))
      } finally {
        await parser.destroy()
      }
    }
    case 'docx': {
      const result = await mammoth.extractRawText({ buffer: file })
      return [{ page: null, text: result.value }]
    }
    case 'text':
      return [{ page: null, text: file.toString('utf8') }]
    default:
      throw new Error('Unsupported file type')
  }
}
