# abFab - AI Document Processing Assistant

A modern AI-powered document management and processing platform showcasing enterprise-ready architecture patterns. Built with React 18, TypeScript, Express.js, and OpenAI integration to demonstrate scalable full-stack development practices.

## ✨ Key Features

### 🤖 **AI-Powered Document Processing**
- **Multi-Format Support**: PDF, DOCX, XLSX, TXT, CSV, JSON, RTF, Markdown
- **Intelligent Text Extraction**: Advanced parsing with pdfjs-dist, mammoth, and xlsx libraries
- **Context-Aware AI Chat**: OpenAI GPT-3.5 integration with document context injection
- **Real-time Processing**: Queue-based file processing with progress tracking

### 📄 **Document Management**
- **Complete CRUD Operations**: Create, read, update, delete documents via REST API
- **Drag-and-Drop Upload**: Intuitive file upload with validation and progress indicators
- **Smart Storage**: JSON-based development storage with migration path to cloud databases
- **File Type Validation**: Client and server-side validation for supported formats

### 🔐 **Security & Privacy**
- **Client-Side API Key Management**: Secure localStorage-based OpenAI key storage
- **Input Validation**: Comprehensive file type, size, and content validation
- **CORS Protection**: Configurable origin controls for secure API access
- **Automatic Cleanup**: Temporary file removal and memory management

### 🎨 **Modern UI/UX**
- **Responsive Design**: Mobile-first approach with TailwindCSS
- **Accessible Components**: Radix UI primitives with WCAG compliance
- **Real-time Updates**: TanStack Query for optimistic updates and caching
- **Loading States**: Comprehensive feedback for all async operations

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │◄──►│  Express Server │◄──►│   OpenAI API    │
│   (Port 3000)   │    │   (Port 8080)   │    │   (External)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ localStorage    │    │ File Storage    │    │ Document        │
│ (API Keys)      │    │ (JSON + Files)  │    │ Processing      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 📁 Project Structure
```
abFab/
├── client/                     # React 18 + TypeScript + Vite
│   ├── src/
│   │   ├── components/        # React components
│   │   │   ├── DocumentManager.tsx    # Document CRUD interface
│   │   │   ├── ChatBot.tsx            # AI chat with context
│   │   │   ├── FileUpload.tsx         # Drag-and-drop upload
│   │   │   └── ApiKeyModal.tsx        # Secure key management
│   │   ├── lib/              # Core utilities
│   │   │   ├── openai.ts             # OpenAI API integration
│   │   │   └── storage-manager.ts    # Browser storage abstraction
│   │   └── pages/            # Application routes
├── server/                    # Express.js + TypeScript
│   ├── src/
│   │   ├── routes/           # REST API endpoints
│   │   │   └── documents.ts          # Document CRUD operations
│   │   ├── utils/            # Business logic
│   │   │   └── fileProcessor.ts      # Multi-format file processing
│   │   └── index.ts          # Server entry point
│   └── data/                 # Development storage
│       ├── documents.json            # Document metadata
│       └── uploads/                  # Temporary file processing
└── shared/                   # Common TypeScript types
```

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** (for modern ES modules and TypeScript support)
- **npm or yarn** (package management)
- **OpenAI API Key** (from [platform.openai.com](https://platform.openai.com/api-keys))

### Installation & Setup
```bash
# Clone and install dependencies
git clone <repository-url>
cd abFab
npm install

# Start development servers (runs both frontend and backend)
npm run dev

# 🌐 Frontend: http://localhost:3000
# 🔧 Backend API: http://localhost:8080
# 📚 API Health: http://localhost:8080/api/health
```

### 🔑 API Key Configuration
The application uses **client-side API key storage** for security and privacy:

1. **Open the app** at `http://localhost:3000`
2. **API Key Modal** appears automatically on first visit
3. **Enter your OpenAI API key** (starts with `sk-...`)
4. **Key is stored locally** in your browser's localStorage
5. **Start chatting** with your documents!

> 🔒 **Privacy**: Your API key never leaves your browser and is never sent to our servers.

## 📖 How to Use

### 📄 Document Management
1. **Navigate to Documents tab** in the application
2. **Upload files** using drag-and-drop or click to browse:
   - **Supported formats**: PDF, DOCX, XLSX, TXT, CSV, JSON, RTF, Markdown
   - **File size limit**: 10MB per file
   - **Auto-processing**: Text extraction happens automatically
3. **Manage documents**:
   - ✏️ **Edit**: Update document titles and content
   - 🗑️ **Delete**: Remove documents you no longer need
   - 👁️ **View**: See extracted content and metadata

### 🤖 AI Chat Interface
1. **Navigate to AI Chat tab**
2. **Ask questions** about your uploaded documents:
   - 📊 **Document analysis**: "What are the key points in this report?"
   - 📝 **Content summarization**: "Summarize the main findings"
   - 🔍 **Data extraction**: "What are the financial figures mentioned?"
   - ❓ **Q&A**: "What does this document say about supply chain risks?"
3. **Context-aware responses**: AI automatically uses your uploaded documents for better answers

### 🔌 REST API Endpoints
Perfect for integration and automation:

```bash
GET    /api/health                     # System health check
GET    /api/documents                  # List all documents
GET    /api/documents/:id              # Get specific document
POST   /api/documents                  # Create new document (manual)
POST   /api/documents/upload           # Upload & process file
PUT    /api/documents/:id              # Update document
DELETE /api/documents/:id              # Delete document
GET    /api/documents/supported-types  # Get supported file formats
```

## 🛠️ Development Commands

```bash
# 🚀 Development
npm run dev              # Start both frontend and backend with hot reload
npm run typecheck        # TypeScript validation across entire codebase

# 🏗️ Production Builds  
npm run build           # Build entire application for production
npm run build:client    # Build frontend only
npm run build:server    # Build backend only
npm run preview         # Preview production build locally

# 🧪 Testing & Quality (when implemented)
npm test               # Run test suite
npm run test:unit      # Unit tests only
npm run lint           # Code linting and formatting
```

## 🔧 Technology Stack

### **Frontend Architecture**
- **React 18.3.1** - Modern React with concurrent features and Suspense
- **TypeScript 5.6.2** - Type safety and enhanced developer experience  
- **Vite 6.0.1** - Lightning-fast development server and optimized builds
- **TailwindCSS 3.4.14** - Utility-first CSS framework with custom design system

### **Backend Architecture**  
- **Express.js 4.21.1** - Lightweight, proven web framework
- **Node.js** - JavaScript runtime with excellent I/O performance
- **TypeScript** - Shared language across full stack for consistency
- **Multer** - Secure multipart/form-data handling for file uploads

### **State & UI Management**
- **TanStack Query 5.62.2** - Powerful server state management with caching
- **Radix UI** - Accessible, unstyled UI primitives  
- **Lucide React** - Beautiful, consistent icon library
- **React Hooks** - Modern state management patterns

### **AI & Document Processing**
- **OpenAI API (GPT-3.5)** - Industry-leading language model integration
- **pdfjs-dist** - Mozilla's PDF.js for robust PDF text extraction
- **mammoth** - Microsoft Word (.docx) document processing  
- **xlsx** - Excel spreadsheet parsing and data extraction

### **Storage & Data**
- **File-based JSON** - Development storage with atomic operations
- **localStorage** - Secure client-side API key management
- **Future-ready** - Clean abstractions for cloud database migration

## 🎯 Strategic Advantages

### **Why This Architecture**
- **📈 Developer Velocity**: Modern tooling enables rapid iteration and feature development
- **🏢 Enterprise Compatible**: Technologies chosen for long-term scalability and enterprise adoption
- **💰 Cost Efficient**: Optimized resource utilization with excellent unit economics
- **🔧 Maintainable**: Clear separation of concerns and modular, testable design
- **🔌 Integration Ready**: Standard REST APIs and clean abstractions for external systems

### **Enterprise Readiness**
- **🛡️ Security Foundation**: Input validation, CORS protection, and secure key management
- **📊 Scalability Patterns**: Stateless design, efficient caching, and horizontal scaling support  
- **🔄 Migration Ready**: Clean abstractions for database, authentication, and cloud services
- **📋 Compliance Path**: Architecture supports SOC2, ISO 27001, and industry-specific requirements

## 🗺️ Roadmap & Future Enhancements

### **Phase 1: Core Platform** ✅
- [x] Multi-format document processing
- [x] AI chat with context injection  
- [x] Secure client-side API key management
- [x] REST API with comprehensive CRUD operations

### **Phase 2: Scale & Polish** 🔄
- [ ] Database migration (PostgreSQL + Redis)
- [ ] Enhanced file processing pipeline
- [ ] Advanced error handling and logging
- [ ] Performance optimization and caching

### **Phase 3: Enterprise Features** 📋
- [ ] User authentication and authorization
- [ ] Multi-tenant architecture
- [ ] Advanced analytics and reporting
- [ ] SOC2 compliance and security auditing

### **Phase 4: Platform Extension** 🚀
- [ ] Microservices architecture
- [ ] Advanced AI features and model selection
- [ ] Real-time collaboration features
- [ ] Mobile application support

## 📚 Documentation

- **[Architecture Analysis](./ARCHITECTURE_ANALYSIS.md)** - Comprehensive technical evaluation and enterprise readiness assessment
- **[Executive Walkthrough](./EXECUTIVE_WALKTHROUGH.md)** - Detailed component breakdown and strategic technology choices  
- **[API Documentation](./API_DOCUMENTATION.md)** - Complete OpenAPI/Swagger-ready endpoint documentation
- **[Migration Guide](./MIGRATION_CHECKLIST.md)** - Containerization and Firebase integration roadmap
- **[Environment Setup](./ENVIRONMENT_SETUP.md)** - Configuration management for development and production

## 🤝 Contributing

This project demonstrates modern full-stack development practices and enterprise architecture patterns. The codebase is designed for:
- **Learning**: Clear examples of React, TypeScript, and Node.js best practices
- **Extension**: Modular architecture that's easy to build upon
- **Production**: Enterprise-ready patterns with security and scalability in mind

---