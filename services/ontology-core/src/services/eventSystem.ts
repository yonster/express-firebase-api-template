import { EventEmitter } from 'events'
import { DomainEvent, EventHandler } from '../types/domain.js'

export interface EventSystem {
  publish(event: DomainEvent): Promise<void>
  subscribe(eventType: string, handler: EventHandler): void
  unsubscribe(eventType: string, handler: EventHandler): void
  getEventHistory(entityId: string, limit?: number): Promise<DomainEvent[]>
  close(): Promise<void>
}

class InMemoryEventSystem extends EventEmitter implements EventSystem {
  private eventHistory: Map<string, DomainEvent[]> = new Map()
  private handlers: Map<string, EventHandler[]> = new Map()

  async publish(event: DomainEvent): Promise<void> {
    // Store event in history
    const entityEvents = this.eventHistory.get(event.entityId) || []
    entityEvents.push(event)
    this.eventHistory.set(event.entityId, entityEvents)

    // Emit to handlers
    const handlers = this.handlers.get(event.type) || []
    const promises = handlers.map(handler => 
      handler.handle(event).catch(error => 
        console.error(`Event handler error for ${event.type}:`, error)
      )
    )

    await Promise.all(promises)

    // Emit for generic listeners
    this.emit(event.type, event)
    this.emit('*', event)

    console.log(`📡 Event published: ${event.type} for ${event.entityType}:${event.entityId}`)
  }

  subscribe(eventType: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || []
    handlers.push(handler)
    this.handlers.set(eventType, handlers)
    
    console.log(`📻 Subscribed to ${eventType}`)
  }

  unsubscribe(eventType: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || []
    const index = handlers.indexOf(handler)
    if (index > -1) {
      handlers.splice(index, 1)
      this.handlers.set(eventType, handlers)
      console.log(`📻 Unsubscribed from ${eventType}`)
    }
  }

  async getEventHistory(entityId: string, limit: number = 100): Promise<DomainEvent[]> {
    const events = this.eventHistory.get(entityId) || []
    return events.slice(-limit)
  }

  async close(): Promise<void> {
    this.removeAllListeners()
    this.eventHistory.clear()
    this.handlers.clear()
    console.log('✅ Event system closed')
  }
}

export function createEventSystem(): EventSystem {
  const eventSystem = new InMemoryEventSystem()

  // Set up default event handlers
  setupDefaultHandlers(eventSystem)

  return eventSystem
}

function setupDefaultHandlers(eventSystem: EventSystem): void {
  // Log all events
  const loggingHandler: EventHandler = {
    eventType: '*',
    async handle(event: DomainEvent): Promise<void> {
      console.log(`📝 Event Log: ${event.type}`, {
        entityType: event.entityType,
        entityId: event.entityId,
        timestamp: event.timestamp,
        userId: event.userId,
        organizationId: event.organizationId
      })
    }
  }

  // Cache invalidation handler
  const cacheHandler: EventHandler = {
    eventType: '*',
    async handle(event: DomainEvent): Promise<void> {
      // TODO: Implement cache invalidation logic based on event type
      console.log(`🗄️ Cache invalidation triggered for ${event.entityType}:${event.entityId}`)
    }
  }

  // Sync operation handler
  const syncHandler: EventHandler = {
    eventType: '*',
    async handle(event: DomainEvent): Promise<void> {
      if (event.type.endsWith('.created') || event.type.endsWith('.updated') || event.type.endsWith('.deleted')) {
        const operation = event.type.split('.')[1] as 'created' | 'updated' | 'deleted'
        const syncOperation = operation === 'created' ? 'create' : 
                             operation === 'updated' ? 'update' : 'delete'
        
        console.log(`🔄 Sync operation queued: ${syncOperation} ${event.entityType}:${event.entityId}`)
        // TODO: Queue sync operation
      }
    }
  }

  // Subscribe handlers
  eventSystem.subscribe('*', loggingHandler)
  eventSystem.subscribe('*', cacheHandler)
  eventSystem.subscribe('*', syncHandler)
}