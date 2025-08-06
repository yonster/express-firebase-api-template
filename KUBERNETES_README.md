# Kubernetes Ontology Layer - abFab

This directory contains the Kubernetes-based Ontology layer implementation for abFab, following Palantir's architectural patterns.

## Architecture Overview

The Ontology layer provides a domain-driven, scalable microservices architecture that mirrors business entities locally in Kubernetes while syncing with external data sources and orchestrating AI agents.

### Service Architecture

```
┌─────────────────┐   ┌──────────────────┐   ┌─────────────────┐
│   Frontend      │──▶│   API Gateway    │──▶│  Ontology Core  │
│   (React)       │   │   (Routing)      │   │  (Domain Model) │
└─────────────────┘   └──────────────────┘   └─────────────────┘
                               │                       │
                ┌──────────────┼───────────────────────┘
                │              │              
        ┌───────▼─────┐ ┌──────▼──────┐ ┌─────────────┐
        │ PostgreSQL  │ │    Redis    │ │   Services  │
        │ (Domain DB) │ │   (Cache)   │ │ (Auth, etc) │
        └─────────────┘ └─────────────┘ └─────────────┘
                │              │              │
        ┌───────▼─────┐ ┌──────▼──────┐ ┌────▼─────┐
        │ Data Sync   │ │   Vector    │ │  Agent   │
        │  Service    │ │   Service   │ │Orchestr. │
        └─────────────┘ └─────────────┘ └──────────┘
```

## Quick Start

### Prerequisites

- Kubernetes cluster (minikube, Docker Desktop, or cloud provider)
- kubectl configured
- Docker (for building images)

### Deploy the Ontology Layer

1. **Clone and setup**:
   ```bash
   git checkout kubernetes
   cd abFab
   ```

2. **Deploy infrastructure**:
   ```bash
   ./scripts/deploy-ontology.sh
   ```

3. **Access services**:
   ```bash
   # Port forward to access Ontology Core
   kubectl port-forward -n abfab-ontology service/ontology-core-service 3001:3001
   
   # Test health endpoint
   curl http://localhost:3001/api/health
   ```

## Services

### Ontology Core (`services/ontology-core/`)

The central domain model service that defines business entities and orchestrates data operations.

**Key Features:**
- Domain model definitions (User, Organization, Document, etc.)
- Repository pattern with caching
- Event-driven architecture
- Sync operation management
- RESTful API endpoints

**Endpoints:**
- `GET /api/health` - Health check
- `GET /api/users/:id` - Get user by ID
- `GET /api/sync/pending` - Get pending sync operations

**Environment Variables:**
- `POSTGRES_HOST` - PostgreSQL hostname
- `POSTGRES_DB` - Database name
- `REDIS_URL` - Redis connection URL
- `ALLOWED_ORIGINS` - CORS origins

### Supporting Infrastructure

#### PostgreSQL
- **Purpose**: Primary domain data storage
- **Configuration**: StatefulSet with persistent storage
- **Resources**: 256Mi-1Gi memory, 250m-500m CPU

#### Redis
- **Purpose**: Caching and session storage
- **Configuration**: Deployment with persistent volume
- **Resources**: 128Mi-256Mi memory, 100m-200m CPU

## Deployment

### Local Development (minikube)

```bash
# Start minikube
minikube start

# Deploy the stack
./scripts/deploy-ontology.sh

# Access services
minikube service ontology-core-service -n abfab-ontology
```

### Production Deployment

```bash
# Set production environment
export ENVIRONMENT=production

# Deploy with production settings
./scripts/deploy-ontology.sh production

# Configure ingress (example)
kubectl apply -f k8s/ingress/production-ingress.yaml
```

## Configuration

### ConfigMaps (`k8s/configmaps/`)

- `ontology-config.yaml` - Application configuration
- Environment-specific settings
- Service endpoints and timeouts

### Secrets (`k8s/secrets/`)

- `postgres-secret.yaml` - Database credentials
- API keys and sensitive configuration
- **Note**: Create from template, don't commit actual secrets

### Example Secret Creation

```bash
# Create PostgreSQL secret
echo -n 'your-username' | base64  # Copy output
echo -n 'your-password' | base64  # Copy output

# Update k8s/secrets/postgres-secret.yaml with base64 values
kubectl apply -f k8s/secrets/postgres-secret.yaml
```

## Monitoring & Operations

### Health Checks

```bash
# Basic health check
curl http://localhost:3001/api/health

# Detailed health check
curl http://localhost:3001/api/health/detailed
```

### Logs

```bash
# View Ontology Core logs
kubectl logs -n abfab-ontology -l app=ontology-core -f

# View PostgreSQL logs
kubectl logs -n abfab-ontology -l app=postgres -f

# View all pod logs
kubectl logs -n abfab-ontology --all-containers -f
```

### Scaling

```bash
# Manual scaling
kubectl scale deployment ontology-core -n abfab-ontology --replicas=5

# View HPA status
kubectl get hpa -n abfab-ontology

# View resource usage
kubectl top pods -n abfab-ontology
```

## Development

### Building Services

```bash
# Build Ontology Core
cd services/ontology-core
npm install
npm run build

# Build Docker image
docker build -t abfab/ontology-core:latest .

# Load into minikube (if using minikube)
minikube image load abfab/ontology-core:latest
```

### Testing

```bash
# Run unit tests
cd services/ontology-core
npm test

# Test API endpoints
curl -X GET http://localhost:3001/api/users
curl -X POST http://localhost:3001/api/users -d '{"email":"test@example.com"}'
```

### Debugging

```bash
# Connect to PostgreSQL
kubectl exec -it -n abfab-ontology postgres-0 -- psql -U abfab -d abfab_ontology

# Connect to Redis
kubectl exec -it -n abfab-ontology $(kubectl get pod -l app=redis -o jsonpath="{.items[0].metadata.name}" -n abfab-ontology) -- redis-cli

# Debug pod issues
kubectl describe pod -n abfab-ontology <pod-name>
```

## Migration from Monolith

### Phase 1: Foundation (Current)
- ✅ Ontology Core service
- ✅ PostgreSQL and Redis infrastructure
- ✅ Basic domain model
- ✅ Health checks and monitoring

### Phase 2: Service Extraction (Next)
- [ ] Extract Auth service from existing server
- [ ] Extract Document service
- [ ] Extract Vector service
- [ ] Extract Chat service

### Phase 3: Data Integration
- [ ] Implement Data Sync service
- [ ] Set up Firestore synchronization
- [ ] Migrate existing data
- [ ] Test data consistency

### Phase 4: Agent Orchestration
- [ ] Create Agent Orchestrator service
- [ ] Integrate OpenAI agents
- [ ] Add service mesh capabilities
- [ ] Performance optimization

## Troubleshooting

### Common Issues

1. **Pods not starting**:
   ```bash
   kubectl describe pod -n abfab-ontology <pod-name>
   kubectl logs -n abfab-ontology <pod-name>
   ```

2. **Database connection issues**:
   ```bash
   # Check PostgreSQL service
   kubectl get service postgres-service -n abfab-ontology
   
   # Test connection
   kubectl exec -it -n abfab-ontology postgres-0 -- pg_isready
   ```

3. **Image pull issues**:
   ```bash
   # For minikube, ensure image is loaded
   minikube image load abfab/ontology-core:latest
   
   # Check image policy
   kubectl describe deployment ontology-core -n abfab-ontology
   ```

4. **Resource constraints**:
   ```bash
   # Check resource usage
   kubectl top pods -n abfab-ontology
   
   # View resource limits
   kubectl describe deployment ontology-core -n abfab-ontology
   ```

### Getting Help

- Check service logs for detailed error messages
- Verify all environment variables are set correctly
- Ensure secrets are properly base64 encoded
- Confirm cluster has sufficient resources

## Architecture Benefits

### Scalability
- **Horizontal scaling**: Each service scales independently
- **Resource optimization**: Right-size resources per service
- **Load distribution**: Spread across multiple nodes

### Maintainability
- **Service isolation**: Clear boundaries and responsibilities
- **Independent deployments**: Deploy services separately
- **Technology diversity**: Choose best tech per service

### Reliability
- **Fault tolerance**: Service failures don't cascade
- **Health monitoring**: Per-service health checks
- **Graceful degradation**: System continues with partial failures

### Development Velocity
- **Team autonomy**: Teams own specific services
- **Faster testing**: Test services in isolation
- **Easier debugging**: Focused logs and metrics

---

This Kubernetes Ontology layer provides a solid foundation for scaling abFab while maintaining the flexibility to integrate new AI agents and data sources.