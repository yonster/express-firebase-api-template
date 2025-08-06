import express from 'express'
import { DomainService } from '../services/domainService.js'

export function createAgentRoutes(domainService: DomainService): express.Router {
  const router = express.Router()

  router.get('/:id', async (req, res) => {
    res.json({ message: 'Agent routes - TODO: Implement' })
  })

  return router
}