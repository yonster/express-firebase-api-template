import fs from 'fs/promises'
import path from 'path'
import * as XLSX from 'xlsx'
import mammoth from 'mammoth'

// Dynamic import for pdf-parse to avoid startup issues
let pdfParse: any = null
const loadPdfParse = async () => {
  if (!pdfParse) {
    try {
      pdfParse = (await import('pdf-parse')).default
    } catch (error) {
      console.warn('PDF parsing not available:', error)
      throw new Error('PDF parsing is currently unavailable')
    }
  }
  return pdfParse
}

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
  
  // Microsoft Office (PDF temporarily disabled due to library issues)
  // 'application/pdf': 'pdf',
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
        
      // PDF support temporarily disabled
      // case 'application/pdf':
      //   try {
      //     const parser = await loadPdfParse()
      //     const pdfData = await parser(fileBuffer)
      //     content = pdfData.text
      //   } catch (error) {
      //     throw new Error(`PDF processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      //   }
      //   break
        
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