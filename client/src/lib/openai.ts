import { useState } from 'react'
import { StorageManager } from './storage-manager'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SYSTEM_PROMPT = `You are a helpful AI assistant. You can help with a wide range of topics and questions. 

When provided with context documents, use that information to give more accurate and relevant responses. Always cite or reference the context documents when using information from them.

Be conversational, helpful, and provide clear, well-structured responses.`

export const useChatCompletion = () => {
  const [isLoading, setIsLoading] = useState(false)

  const sendMessage = async (userMessage: string, conversationHistory: Message[] = []): Promise<string> => {
    const apiKey = StorageManager.getApiKey()
    if (!apiKey) {
      throw new Error('API key not found')
    }

    setIsLoading(true)

    try {
      // Get relevant documents for context from API
      let contextText = ''
      try {
        const documentsResponse = await fetch('/api/documents')
        if (documentsResponse.ok) {
          const documents = await documentsResponse.json()
          if (documents.length > 0) {
            contextText = `\n\nRelevant context documents:\n${documents.map((doc: any) => `"${doc.title}": ${doc.content}`).join('\n\n')}`
          }
        }
      } catch (docError) {
        console.warn('Could not fetch documents for context:', docError)
      }

      const messages = [
        { role: 'system' as const, content: SYSTEM_PROMPT + contextText },
        ...conversationHistory.slice(-10), // Keep last 10 messages for context
        { role: 'user' as const, content: userMessage }
      ]

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages,
          max_tokens: 1000,
          temperature: 0.7
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to get response from OpenAI')
      }

      const data = await response.json()
      return data.choices[0]?.message?.content || 'No response received'
    } catch (error) {
      console.error('OpenAI API error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  return { sendMessage, isLoading }
}