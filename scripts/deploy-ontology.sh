#!/bin/bash

# Deploy Ontology Layer to Kubernetes
# Usage: ./scripts/deploy-ontology.sh [environment]

set -e

ENVIRONMENT=${1:-development}
NAMESPACE="abfab-ontology"

echo "🚀 Deploying Ontology Layer - Environment: $ENVIRONMENT"

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl not found. Please install kubectl."
    exit 1
fi

# Check if we're connected to a cluster
if ! kubectl cluster-info &> /dev/null; then
    echo "❌ Not connected to a Kubernetes cluster."
    echo "   Please configure kubectl to connect to your cluster."
    exit 1
fi

echo "✅ Connected to cluster: $(kubectl config current-context)"

# Create namespace
echo "📁 Creating namespace..."
kubectl apply -f k8s/namespace.yaml

# Wait for namespace to be ready
kubectl wait --for=condition=Ready namespace/$NAMESPACE --timeout=30s

# Apply ConfigMaps
echo "⚙️  Applying ConfigMaps..."
kubectl apply -f k8s/configmaps/

# Check if secrets exist, if not create from template
if ! kubectl get secret postgres-secret -n $NAMESPACE &> /dev/null; then
    echo "🔐 Creating PostgreSQL secret from template..."
    if [ ! -f "k8s/secrets/postgres-secret.yaml" ]; then
        echo "⚠️  Creating postgres-secret.yaml from template..."
        cp k8s/secrets/postgres-secret-template.yaml k8s/secrets/postgres-secret.yaml
        echo "   Please update k8s/secrets/postgres-secret.yaml with actual credentials."
        echo "   Then run this script again."
        exit 1
    fi
    kubectl apply -f k8s/secrets/postgres-secret.yaml
else
    echo "✅ PostgreSQL secret already exists"
fi

# Deploy PostgreSQL
echo "🗄️  Deploying PostgreSQL..."
kubectl apply -f k8s/deployments/postgres-deployment.yaml

# Deploy Redis
echo "🔄 Deploying Redis..."
kubectl apply -f k8s/deployments/redis-deployment.yaml

# Wait for database services to be ready
echo "⏳ Waiting for database services to be ready..."
kubectl wait --for=condition=available deployment/redis -n $NAMESPACE --timeout=300s
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=300s

# Build and deploy Ontology Core service
echo "🧠 Building Ontology Core service..."
cd services/ontology-core

# Build Docker image
if command -v docker &> /dev/null; then
    echo "🐳 Building Docker image..."
    docker build -t abfab/ontology-core:latest .
    
    # If using minikube, load the image
    if kubectl config current-context | grep -q minikube; then
        echo "📦 Loading image into minikube..."
        minikube image load abfab/ontology-core:latest
    fi
else
    echo "⚠️  Docker not found. Please build the ontology-core image manually."
fi

cd ../..

# Deploy Ontology Core
echo "🚀 Deploying Ontology Core..."
kubectl apply -f k8s/deployments/ontology-core-deployment.yaml

# Wait for deployment to be ready
echo "⏳ Waiting for Ontology Core to be ready..."
kubectl wait --for=condition=available deployment/ontology-core -n $NAMESPACE --timeout=300s

# Show status
echo ""
echo "🎉 Deployment complete!"
echo ""
echo "📊 Service Status:"
kubectl get pods -n $NAMESPACE
echo ""
echo "🌐 Services:"
kubectl get services -n $NAMESPACE
echo ""
echo "📍 Access the services:"
echo "   Ontology Core: kubectl port-forward -n $NAMESPACE service/ontology-core-service 3001:3001"
echo "   PostgreSQL:    kubectl port-forward -n $NAMESPACE service/postgres-service 5432:5432"
echo "   Redis:         kubectl port-forward -n $NAMESPACE service/redis-service 6379:6379"
echo ""
echo "🔍 View logs:"
echo "   kubectl logs -n $NAMESPACE -l app=ontology-core -f"
echo ""
echo "🩺 Health check:"
echo "   kubectl port-forward -n $NAMESPACE service/ontology-core-service 3001:3001"
echo "   curl http://localhost:3001/api/health"