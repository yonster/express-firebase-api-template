import express from 'express'
import { DomainService } from '../services/domainService.js'

export function createUserRoutes(domainService: DomainService): express.Router {
  const router = express.Router()

  // GET /api/users/:id
  router.get('/:id', async (req, res) => {
    try {
      const user = await domainService.users.findById(req.params.id)
      if (!user) {
        return res.status(404).json({ error: 'User not found' })
      }
      return res.json({ user })
    } catch (error) {
      console.error('Error fetching user:', error)
      return res.status(500).json({ error: 'Failed to fetch user' })
    }
  })

  // GET /api/users
  router.get('/', async (req, res) => {
    try {
      const { limit = 50, offset = 0 } = req.query
      const result = await domainService.users.findByQuery({
        filters: {},
        limit: Number(limit),
        offset: Number(offset)
      })
      res.json(result)
    } catch (error) {
      console.error('Error fetching users:', error)
      res.status(500).json({ error: 'Failed to fetch users' })
    }
  })

  // POST /api/users
  router.post('/', async (req, res) => {
    try {
      const user = await domainService.users.create(req.body)
      res.status(201).json({ user })
    } catch (error) {
      console.error('Error creating user:', error)
      res.status(500).json({ error: 'Failed to create user' })
    }
  })

  return router
}