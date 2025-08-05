import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import passport from 'passport'
import cookieParser from 'cookie-parser'
import { documentsRouter } from './routes/documents.js'
import { chatRouter } from './routes/chat.js'
import { authRouter } from './routes/auth.js'
import { configureGoogleAuth } from './utils/googleAuth.js'

const app = express()
const PORT = Number(process.env.PORT) || 3000

// Configure Google OAuth
configureGoogleAuth()

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || ['http://localhost:3000', 'http://127.0.0.1:65474'],
  credentials: true // Allow cookies to be sent
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(passport.initialize())

// Routes
app.use('/api/auth', authRouter)
app.use('/api/documents', documentsRouter)
app.use('/api/chat', chatRouter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`)
  console.log(`📚 API docs available at http://0.0.0.0:${PORT}/api/health`)
})