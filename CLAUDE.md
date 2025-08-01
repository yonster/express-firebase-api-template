# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**abFab** is a test project for creating an AI-based web application that will serve as the foundation for **Fabrion** - an AI-powered supply chain management platform. This is a sample implementation to validate the core architecture before building the full application.

## Architecture

This project follows the Fabrion MVP architecture described in the onboarding guide:

### Core Stack
- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS
- **Backend**: Express.js with API routes
- **AI Integration**: OpenAI API with streaming responses
- **UI Components**: Radix UI components for accessibility
- **State Management**: TanStack Query + React Hooks + localStorage

### Key Features to Implement
- Basic React App with modern tooling
- OpenAI API-based chatbot component with streaming support
- RAG system: Upload, view, edit, and remove context documents
- Document storage in backend database (future: Firebase/S3)
- User preferences and history persistence

## Development Commands

Based on the Fabrion architecture guide, the following commands should be implemented:

```bash
# Development (runs both frontend and backend)
npm run dev

# Build commands
npm run build           # Production build
npm run build:server    # Server-only build
npm run preview         # Preview production build

# Testing (when implemented)
npm test               # Run test suite
npm run test:unit      # Unit tests only
```

## Application Structure

Expected file structure based on Fabrion architecture:

```
abFab/
├── client/                 # React frontend
│   ├── pages/             # Main application pages
│   ├── components/        # React components
│   │   ├── canvas/        # Content display components
│   │   ├── charts/        # Visualization components
│   │   └── ui/            # Radix UI components
│   └── lib/               # Utilities and integrations
│       ├── openai.ts      # OpenAI API integration
│       ├── storage-manager.ts
│       └── text-formatter.ts
├── server/                # Express backend
│   ├── index.ts          # Main server
│   └── routes/           # API endpoints
├── shared/               # Shared types and utilities
└── public/               # Static assets
```

## Key Implementation Patterns

### AI Integration
- Wrap user prompts with visualization instructions for chart generation
- Use streaming responses for real-time content updates
- Implement graceful fallbacks when API key is missing
- Store OpenAI API key in localStorage as `openai_api_key`

### Component Architecture
- Use React.memo for performance-critical components
- Implement consistent prop interfaces across similar components
- Follow the Canvas card system for content display
- Use error boundaries for graceful error handling

### Data Visualization
- Support for multiple chart types using a unified interface
- Parse AI responses for `<visualize>` tags containing chart data
- Integrate with Recharts for 2D visualizations
- Consider Three.js for 3D graphs and D3.js for geographic maps

### State Management
- Central state management in main application component
- Use TanStack Query for server state
- Implement StorageManager for localStorage persistence
- Handle streaming updates with coordinated state changes

## Environment Setup

Required environment variables:
```bash
# Required for AI functionality
VITE_OPENAI_API_KEY=sk-...

# Development
VITE_API_BASE_URL=http://localhost:8080

# Production
VITE_API_BASE_URL=https://your-domain.com
```

## Business Context

This is a supply chain management application focused on:
- Supplier risk assessment and analysis
- Supply shortage management and mitigation
- Price variance monitoring and analysis
- Interactive data visualization for procurement decisions

The AI agents should be designed around these supply chain use cases, with specialized workflows for risk assessment, shortage analysis, and price monitoring.

## Next Steps

After local development is complete, the application will be deployed with:
- CI/CD pipeline on GCP/AWS
- Git versioning
- Production-level security implementation
- Collaboration with DevOps team (Melvin) for hosting setup