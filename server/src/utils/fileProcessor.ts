import fs from 'fs/promises'
import path from 'path'
import * as XLSX from 'xlsx'
import mammoth from 'mammoth'

// Import PDF.js for PDF processing
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

export interface ProcessedFile {
  title: string
  content: string
  fileName: string
  fileType: string
  fileSize: number
}

const SUPPORTED_TYPES = {
  // Text files
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/json': 'json',
  
  // Microsoft Office
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-excel': 'xls',
  
  // Other common formats
  'text/markdown': 'md',
  'text/x-markdown': 'md',
  'text/rtf': 'rtf',
  'application/rtf': 'rtf',
  'text/richtext': 'rtf'
}

export const getSupportedTypes = () => Object.keys(SUPPORTED_TYPES)

export const isFileSupported = (mimeType: string): boolean => {
  return mimeType in SUPPORTED_TYPES
}

export const processFile = async (filePath: string, originalName: string, mimeType: string): Promise<ProcessedFile> => {
  const stats = await fs.stat(filePath)
  const fileBuffer = await fs.readFile(filePath)
  
  let content = ''
  let title = path.parse(originalName).name

  try {
    console.log('Processing file:', { originalName, mimeType, bufferLength: fileBuffer.length })
    
    switch (mimeType) {
      case 'text/plain':
      case 'text/csv':
      case 'text/markdown':
      case 'text/x-markdown':
      case 'application/json':
      case 'text/rtf':
      case 'application/rtf':
      case 'text/richtext':
        content = fileBuffer.toString('utf-8')
        break
        
      case 'application/pdf':
        try {
          console.log('Processing PDF file...')
          
          // Convert Buffer to Uint8Array for pdfjs-dist
          const uint8Array = new Uint8Array(fileBuffer)
          
          // Load PDF document
          const pdfDoc = await pdfjsLib.getDocument({ data: uint8Array }).promise
          console.log('PDF loaded, pages:', pdfDoc.numPages)
          
          // Extract text from all pages
          const textParts: string[] = []
          for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
            const page = await pdfDoc.getPage(pageNum)
            const textContent = await page.getTextContent()
            const pageText = textContent.items
              .map((item: any) => item.str)
              .join(' ')
            if (pageText.trim()) {
              textParts.push(pageText)
            }
          }
          
          content = textParts.join('\n\n')
          console.log('PDF processed successfully, extracted', content.length, 'characters')
        } catch (error) {
          console.error('PDF processing error:', error)
          throw new Error(`PDF processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
        break
        
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        const docxResult = await mammoth.extractRawText({ buffer: fileBuffer })
        content = docxResult.value
        break
        
      case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      case 'application/vnd.ms-excel':
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' })
        const sheets = workbook.SheetNames
        const allData: string[] = []
        
        sheets.forEach(sheetName => {
          const worksheet = workbook.Sheets[sheetName]
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
          allData.push(`Sheet: ${sheetName}`)
          allData.push(XLSX.utils.sheet_to_csv(worksheet))
        })
        
        content = allData.join('\n\n')
        break
        
      default:
        console.log(`Unsupported file type: ${mimeType}`)
        throw new Error(`Unsupported file type: ${mimeType}. Supported types: ${Object.keys(SUPPORTED_TYPES).join(', ')}`)
    }
    
    // Clean up the content
    content = content.trim()
    if (!content) {
      throw new Error('No text content could be extracted from the file')
    }
    
    return {
      title,
      content,
      fileName: originalName,
      fileType: SUPPORTED_TYPES[mimeType as keyof typeof SUPPORTED_TYPES] || 'unknown',
      fileSize: stats.size
    }
    
  } catch (error) {
    console.error(`Error processing file ${originalName}:`, error)
    throw new Error(`Failed to process ${originalName}: ${error instanceof Error ? error.message : 'Unknown error'}`)
  } finally {
    // Clean up uploaded file
    try {
      await fs.unlink(filePath)
    } catch (cleanupError) {
      console.warn('Failed to clean up uploaded file:', cleanupError)
    }
  }
}