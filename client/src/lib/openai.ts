import { useState } from 'react'
import { API_ENDPOINTS } from './config'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface ChatResponse {
  message: string
  contextUsed: boolean
  contextSources: string[]
}

export const useChatCompletion = () => {
  const [isLoading, setIsLoading] = useState(false)

  const sendMessage = async (userMessage: string, conversationHistory: Message[] = []): Promise<string> => {
    // Note: API key is now handled server-side via environment variables

    setIsLoading(true)

    try {
      // Use our new RAG chat endpoint instead of direct OpenAI calls
      const response = await fetch(API_ENDPOINTS.chat, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          message: userMessage,
          useContext: true, // Enable RAG context retrieval
          conversationHistory: conversationHistory.slice(-10) // Include last 10 messages for context
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to get response from AI assistant')
      }

      const data: ChatResponse = await response.json()
      
      // Add context source information if available
      let responseMessage = data.message
      if (data.contextUsed && data.contextSources.length > 0) {
        responseMessage += `\n\n*Sources: ${data.contextSources.join(', ')}*`
      }
      
      return responseMessage
    } catch (error) {
      console.error('Chat API error:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  return { sendMessage, isLoading }
}