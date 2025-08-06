import express from 'express'
import { DomainService } from '../services/domainService.js'

export function createSyncRoutes(domainService: DomainService): express.Router {
  const router = express.Router()

  router.get('/pending', async (req, res) => {
    try {
      const operations = await domainService.getPendingSyncs()
      res.json({ operations })
    } catch (error) {
      console.error('Error fetching pending syncs:', error)
      res.status(500).json({ error: 'Failed to fetch pending syncs' })
    }
  })

  return router
}