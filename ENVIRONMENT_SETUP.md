# Local Setup: Docker & Minikube for Client + Server Apps

This guide walks you through installing Docker and Minikube, building the images, and running your fullstack app using Kubernetes.

---

## Prerequisites

Before running the application, make sure you have the following installed:

### 1. Docker

Install Docker from [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)

To verify:

```bash
docker --version
```

### 2. Minikube

Install Minikube from [https://minikube.sigs.k8s.io/docs/start/](https://minikube.sigs.k8s.io/docs/start/)

To verify:

```bash
minikube version
```

---

## Step-by-Step Guide

### 1. Start Minikube

```bash
minikube start
```

Optional: enable the Kubernetes dashboard

```bash
minikube dashboard
```

---

### 2. Point Docker to Minikube's Docker Daemon

This allows your locally built Docker images to be used inside Minikube without pushing to a remote registry:

```bash
eval $(minikube docker-env)
```

---

### 3. Build Docker Images

Run these from the **project root**:

```bash
# Build client image
docker build -t abfab-client ./client

# Build server image
docker build -t abfab-server ./server
```

---

### 4. Apply Kubernetes Manifests

Assuming you have the following files:

```
k8s/
├── client-deployment.yaml
└── server-deployment.yaml
```

Apply them with:

```bash
kubectl apply -f k8s/
```

---

### 5. Access Your App

To expose the client app (e.g. Vite app running on port 5173):

```bash
minikube service client-service
```

This will open the app in your default browser.

To access the server app (if needed):

```bash
minikube service server-service
```

---

### 6. Check Pods and Logs (Optional)

```bash
kubectl get pods
kubectl logs <pod-name>
```

---

### 7. Stop Minikube

```bash
minikube stop
```

---

## 🛠 Notes

- If you change your Dockerfiles, re-run the `docker build` steps with `eval $(minikube docker-env)` still active.
- If using a `.env` file, make sure your Kubernetes manifests mount it as ConfigMaps or environment variables accordingly.
- Be sure your `deployment.yaml` files are using the correct image names: `client-image` and `server-image` (as built locally).

---

## You're Ready!

Your fullstack app should now be running in a local Kubernetes environment via Minikube. Happy hacking!

# To Fix
- [ ] #3 Google Oauth changes possibly needed for kubernetes.