import express from 'express'
import { DomainService } from '../services/domainService.js'

export function createOrganizationRoutes(domainService: DomainService): express.Router {
  const router = express.Router()

  router.get('/:id', async (req, res) => {
    res.json({ message: 'Organization routes - TODO: Implement' })
  })

  return router
}