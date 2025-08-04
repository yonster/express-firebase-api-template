import express from 'express'
import OpenAI from 'openai'
import { getVectorStore } from '../utils/vectorStore.js'

const router = express.Router()

// POST /api/chat - Chat with AI using RAG (Retrieval Augmented Generation)
router.post('/', async (req, res) => {
  try {
    const { message, useContext = true, apiKey, conversationHistory = [] } = req.body
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required and must be a string' })
    }

    const openaiApiKey = process.env.OPENAI_API_KEY || apiKey
    if (!openaiApiKey) {
      return res.status(400).json({ error: 'OpenAI API key is required' })
    }

    const openai = new OpenAI({ apiKey: openaiApiKey })
    
    let systemPrompt = `You are a helpful AI assistant. You can help with a wide range of topics and questions. Be conversational, helpful, and provide clear, well-structured responses.

When you have access to document context about the user, maintain consistency across the conversation. If you learn something about the user from the context (like their location), remember that information for the duration of the conversation.`
    
    let contextInfo = ''
    let searchResults: any[] = []
    
    // If context is enabled, perform vector search to find relevant documents
    if (useContext) {
      try {
        const vectorStore = getVectorStore(openaiApiKey)
        console.log(`Performing vector search for: "${message}"`)
        searchResults = await vectorStore.searchSimilar(message, 3, 0.25)
        console.log(`Vector search found ${searchResults.length} results`)
        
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
      
      res.json({
        message: response,
        contextUsed: useContext && contextInfo.length > 0,
        contextSources: useContext ? searchResults.map((r: any) => r.chunk.metadata.title) : [],
      })
    }
    
  } catch (error) {
    console.error('Error in chat endpoint:', error)
    const message = error instanceof Error ? error.message : 'Failed to process chat request'
    res.status(500).json({ error: message })
  }
})

export { router as chatRouter }