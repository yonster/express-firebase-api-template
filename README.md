# abFab - AI Document Processing Assistant

A test implementation of an AI-powered document management and processing platform built with React, TypeScript, Vite, Express.js, and OpenAI integration.

## Features

### ✅ Implemented
- **React 18 + TypeScript** frontend with modern tooling
- **Express.js** backend with CRUD API
- **Document Management**: Upload, view, edit, and delete context documents
- **AI Chatbot**: OpenAI GPT-3.5 integration for document analysis and Q&A
- **TailwindCSS** styling with custom design system
- **TanStack Query** for state management
- **Radix UI** components for accessibility
- **File-based storage** for documents (development)

### 🔄 Architecture
```
abFab/
├── client/                 # React 18 + TypeScript frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── lib/           # Utilities and API integration
│   │   └── pages/         # Application pages
├── server/                # Express.js backend
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   └── index.ts       # Server entry point
└── shared/                # Shared types and utilities
```

## Development Setup

### Prerequisites
- Node.js 18+
- npm or yarn
- OpenAI API key

### Installation
```bash
# Install all dependencies
npm run install:all

# Start development servers (runs both frontend and backend)
npm run dev

# Frontend: http://localhost:3000
# Backend: http://localhost:8080
```

### Environment Setup
1. Get an OpenAI API key from https://platform.openai.com/
2. Open the application at http://localhost:3000
3. Click "Set API Key" and enter your OpenAI API key
4. The key is stored locally in your browser

## Usage

### Document Management
1. Navigate to the "Documents" tab
2. Click "Add Document" to create context documents
3. Upload documents and content for AI context
4. Edit or delete documents as needed

### AI Chat
1. Navigate to the "AI Chat" tab
2. Ask questions about your uploaded documents:
   - Document analysis and insights
   - Content summarization
   - Data extraction and processing
   - Question answering from document context

### API Endpoints
- `GET /api/health` - Health check
- `GET /api/documents` - Get all documents
- `POST /api/documents` - Create document
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document

## Build Commands

```bash
# Build for production
npm run build

# Build client only
npm run build:client

# Build server only
npm run build:server

# Preview production build
npm run preview
```

## Technology Stack

- **Frontend**: React 18.3.1, TypeScript 5.6.2, Vite 6.0.1
- **Styling**: TailwindCSS 3.4.14
- **State Management**: TanStack Query 5.62.2
- **UI Components**: Radix UI, Lucide React
- **Backend**: Express.js 4.21.1, Node.js
- **AI Integration**: OpenAI API (GPT-3.5)
- **Data Storage**: File-based JSON (development)

## Next Steps

Future enhancements planned:

- Database integration (Firebase/S3)
- User authentication and preferences
- Advanced visualization components
- Production deployment setup
- CI/CD pipeline integration

## Development Notes

- API key stored in localStorage as `openai_api_key`
- Documents stored locally in `server/data/documents.json`  
- Follows incremental development principle
- Built with modern React patterns and TypeScript strict mode
- Designed for easy extension and scalability