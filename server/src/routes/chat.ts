import express from 'express'
import OpenAI from 'openai'
import { getFirestoreVectorStore, VectorSearchResult } from '../utils/firestoreVectorStore.js'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.js'
import { 
  getChatSessions, 
  getChatSession, 
  createChatSession, 
  addMessageToSession, 
  deleteChatSession,
  updateSessionTitle,
  getChatSessionStats,
  type ChatMessage
} from '../utils/firestoreChatSessions.js'

const router = express.Router()

// GET /api/chat/sessions - Get all chat sessions for the authenticated user
router.get('/sessions', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const sessions = await getChatSessions(req.user.id, req.organization.domain)
    res.json({ sessions })
  } catch (error) {
    console.error('Error getting chat sessions:', error)
    res.status(500).json({ error: 'Failed to load chat sessions' })
  }
})

// GET /api/chat/sessions/:sessionId - Get a specific chat session
router.get('/sessions/:sessionId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const session = await getChatSession(req.params.sessionId, req.user.id, req.organization.domain)
    if (!session) {
      return res.status(404).json({ error: 'Chat session not found' })
    }

    res.json({ session })
  } catch (error) {
    console.error('Error getting chat session:', error)
    res.status(500).json({ error: 'Failed to load chat session' })
  }
})

// POST /api/chat/sessions - Create a new chat session
router.post('/sessions', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const { firstMessage } = req.body
    if (!firstMessage || typeof firstMessage !== 'string') {
      return res.status(400).json({ error: 'First message is required' })
    }

    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      return res.status(500).json({ error: 'OpenAI API key not configured' })
    }

    const session = await createChatSession(req.user.id, req.organization.domain, firstMessage, openaiApiKey)
    res.status(201).json({ session })
  } catch (error) {
    console.error('Error creating chat session:', error)
    res.status(500).json({ error: 'Failed to create chat session' })
  }
})

// DELETE /api/chat/sessions/:sessionId - Delete a chat session
router.delete('/sessions/:sessionId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const success = await deleteChatSession(req.params.sessionId, req.user.id, req.organization.domain)
    if (!success) {
      return res.status(404).json({ error: 'Chat session not found or access denied' })
    }

    res.json({ message: 'Chat session deleted successfully' })
  } catch (error) {
    console.error('Error deleting chat session:', error)
    res.status(500).json({ error: 'Failed to delete chat session' })
  }
})

// PUT /api/chat/sessions/:sessionId/title - Update session title
router.put('/sessions/:sessionId/title', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const { title } = req.body
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Title is required' })
    }

    const success = await updateSessionTitle(req.params.sessionId, req.user.id, req.organization.domain, title)
    if (!success) {
      return res.status(404).json({ error: 'Chat session not found or access denied' })
    }

    res.json({ message: 'Session title updated successfully' })
  } catch (error) {
    console.error('Error updating session title:', error)
    res.status(500).json({ error: 'Failed to update session title' })
  }
})

// GET /api/chat/stats - Get chat session statistics for the user
router.get('/stats', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const stats = await getChatSessionStats(req.user.id, req.organization.domain)
    res.json({ stats })
  } catch (error) {
    console.error('Error getting chat session stats:', error)
    res.status(500).json({ error: 'Failed to load chat statistics' })
  }
})

// POST /api/chat - Chat with AI using RAG (organization-scoped context)
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user || !req.organization) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const { message, useContext = true, sessionId, conversationHistory = [] } = req.body
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required and must be a string' })
    }

    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      return res.status(500).json({ error: 'OpenAI API key not configured' })
    }

    const openai = new OpenAI({ apiKey: openaiApiKey })
    
    let systemPrompt = `You are a helpful AI assistant for ${req.organization.name}. You can help with a wide range of topics and questions. Be conversational, helpful, and provide clear, well-structured responses.

When you have access to document context from the organization, maintain consistency across the conversation. The documents you have access to belong to ${req.organization.name} and should be treated as internal company knowledge.`
    
    let contextInfo = ''
    let searchResults: VectorSearchResult[] = []
    
    // If context is enabled, perform vector search within organization's documents
    if (useContext) {
      try {
        const vectorStore = getFirestoreVectorStore(req.organization.domain, openaiApiKey)
        console.log(`🤖 Performing vector search for ${req.organization.domain}: "${message}"`)
        searchResults = await vectorStore.searchSimilar(message, 3, 0.25)
        console.log(`Vector search found ${searchResults.length} results for ${req.organization.domain}`)
        
        if (searchResults.length > 0) {
          console.log('Search results:', searchResults.map(r => ({ 
            similarity: r.similarity, 
            title: r.chunk.metadata.title,
            contentPreview: r.chunk.content.substring(0, 100) + '...'
          })))
          
          contextInfo = searchResults
            .map((result, index) => 
              `Context ${index + 1} (similarity: ${result.similarity.toFixed(3)}, from "${result.chunk.metadata.title}"):\n${result.chunk.content}`
            )
            .join('\n\n')
          
          systemPrompt += `\n\nYou have access to relevant document context below. Use this information to provide more accurate and specific answers. If the context is relevant to the user's question, reference it in your response. If the context is not relevant, you can ignore it and answer based on your general knowledge.

DOCUMENT CONTEXT:
${contextInfo}`
        } else {
          console.log('No relevant context found for the query')
        }
      } catch (vectorError) {
        console.error('Error performing vector search:', vectorError)
        // Continue without context - don't fail the chat request
      }
    }


    console.log(`Chat request: "${message}" ${useContext ? '(with context)' : '(no context)'}`);
    
    // Check if response should be streamed
    const stream = req.body.stream === true
    
    if (stream) {
      // Set up streaming response
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.setHeader('Transfer-Encoding', 'chunked')
      
      try {
        const completion = await openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message }
          ],
          stream: true
        })

        for await (const chunk of completion) {
          const content = chunk.choices[0]?.delta?.content || ''
          if (content) {
            res.write(content)
          }
        }
        
        res.end()
      } catch (error) {
        console.error('Error during streaming chat:', error)
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to generate response' })
        } else {
          res.write('\n\n[Error: Failed to complete response]')
          res.end()
        }
      }
    } else {
      // Non-streaming response
      const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...conversationHistory.slice(-8), // Include recent conversation context
        { role: 'user' as const, content: message }
      ]

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages
      })
      
      const response = completion.choices[0]?.message?.content || 'No response generated'
      
      // Handle session management if sessionId is provided
      let updatedSession = null
      if (sessionId) {
        try {
          // Add user message to session
          await addMessageToSession(sessionId, req.user.id, req.organization.domain, {
            role: 'user',
            content: message,
            contextUsed: useContext && contextInfo.length > 0,
            contextSources: useContext ? searchResults.map(r => r.chunk.metadata.title) : []
          })
          
          // Add assistant response to session
          updatedSession = await addMessageToSession(sessionId, req.user.id, req.organization.domain, {
            role: 'assistant',
            content: response,
            contextUsed: useContext && contextInfo.length > 0,
            contextSources: useContext ? searchResults.map(r => r.chunk.metadata.title) : []
          })
        } catch (sessionError) {
          console.error('Error updating session:', sessionError)
          // Continue without session update - don't fail the chat response
        }
      }
      
      res.json({
        message: response,
        contextUsed: useContext && contextInfo.length > 0,
        contextSources: useContext ? searchResults.map(r => r.chunk.metadata.title) : [],
        organizationDomain: req.organization.domain,
        organizationName: req.organization.name,
        session: updatedSession // Include updated session if applicable
      })
    }
    
  } catch (error) {
    console.error('Error in chat endpoint:', error)
    const message = error instanceof Error ? error.message : 'Failed to process chat request'
    res.status(500).json({ error: message })
  }
})

export { router as chatRouter }