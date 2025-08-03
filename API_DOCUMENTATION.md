# abFab API Documentation

## Base URL
```
http://localhost:8080/api
```

## OpenAPI/Swagger Schema

### Document Model
```yaml
Document:
  type: object
  properties:
    id:
      type: string
      format: uuid
      description: Unique document identifier
      example: "123e4567-e89b-12d3-a456-426614174000"
    title:
      type: string
      description: Document title
      example: "Business Plan Summary"
    content:
      type: string
      description: Extracted or typed document content
      example: "This document contains..."
    fileName:
      type: string
      description: Original uploaded filename
      example: "business-plan.pdf"
    fileType:
      type: string
      description: Processed file type
      enum: [pdf, docx, xlsx, xls, txt, csv, md, json, rtf]
      example: "pdf"
    fileSize:
      type: integer
      description: File size in bytes
      example: 1048576
    createdAt:
      type: string
      format: date-time
      description: Document creation timestamp
      example: "2025-08-03T10:30:00.000Z"
    updatedAt:
      type: string
      format: date-time
      description: Last update timestamp
      example: "2025-08-03T11:45:00.000Z"
  required:
    - id
    - title
    - content
    - createdAt
    - updatedAt
```

### Error Model
```yaml
Error:
  type: object
  properties:
    error:
      type: string
      description: Error message
      example: "Document not found"
```

## API Endpoints

### 1. Health Check
```yaml
/health:
  get:
    summary: Health check endpoint
    responses:
      200:
        description: Server is healthy
        content:
          application/json:
            schema:
              type: object
              properties:
                status:
                  type: string
                  example: "ok"
                timestamp:
                  type: string
                  format: date-time
                  example: "2025-08-03T10:30:00.000Z"
```

### 2. Get Supported File Types
```yaml
/documents/supported-types:
  get:
    summary: Get list of supported file types for upload
    responses:
      200:
        description: List of supported file types
        content:
          application/json:
            schema:
              type: object
              properties:
                supportedTypes:
                  type: array
                  items:
                    type: string
                  example: ["text/plain", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
                maxFileSize:
                  type: string
                  example: "10MB"
```

### 3. List Documents
```yaml
/documents:
  get:
    summary: Get all documents
    responses:
      200:
        description: List of all documents
        content:
          application/json:
            schema:
              type: array
              items:
                $ref: '#/components/schemas/Document'
      500:
        description: Server error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

### 4. Get Single Document
```yaml
/documents/{id}:
  get:
    summary: Get a specific document by ID
    parameters:
      - name: id
        in: path
        required: true
        schema:
          type: string
          format: uuid
        description: Document ID
    responses:
      200:
        description: Document details
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Document'
      404:
        description: Document not found
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
      500:
        description: Server error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

### 5. Create Document
```yaml
/documents:
  post:
    summary: Create a new document manually
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              title:
                type: string
                description: Document title
                example: "Meeting Notes"
              content:
                type: string
                description: Document content
                example: "These are the meeting notes..."
            required:
              - title
              - content
    responses:
      201:
        description: Document created successfully
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Document'
      400:
        description: Invalid input
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
      500:
        description: Server error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

### 6. Upload File
```yaml
/documents/upload:
  post:
    summary: Upload and process a file to create a document
    requestBody:
      required: true
      content:
        multipart/form-data:
          schema:
            type: object
            properties:
              file:
                type: string
                format: binary
                description: File to upload and process
            required:
              - file
    responses:
      201:
        description: File uploaded and processed successfully
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Document'
      400:
        description: No file uploaded or unsupported file type
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
      500:
        description: File processing error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

### 7. Update Document
```yaml
/documents/{id}:
  put:
    summary: Update an existing document
    parameters:
      - name: id
        in: path
        required: true
        schema:
          type: string
          format: uuid
        description: Document ID
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              title:
                type: string
                description: Updated document title
              content:
                type: string
                description: Updated document content
    responses:
      200:
        description: Document updated successfully
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Document'
      404:
        description: Document not found
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
      500:
        description: Server error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

### 8. Delete Document
```yaml
/documents/{id}:
  delete:
    summary: Delete a document
    parameters:
      - name: id
        in: path
        required: true
        schema:
          type: string
          format: uuid
        description: Document ID
    responses:
      204:
        description: Document deleted successfully
      404:
        description: Document not found
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
      500:
        description: Server error
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Error'
```

## File Processing Capabilities

### Supported File Types
- **Text**: `.txt`, `.csv`, `.json`, `.md`, `.rtf`
- **PDF**: `.pdf` (text extraction using pdfjs-dist)
- **Microsoft Office**: `.docx`, `.xlsx`, `.xls`

### File Size Limits
- Maximum upload size: **10MB**
- Processed in memory with automatic cleanup

### Processing Features
- **PDF**: Full text extraction from all pages
- **DOCX**: Text extraction preserving basic formatting
- **XLSX/XLS**: Data extraction from all sheets with sheet names
- **Text files**: Direct content reading with UTF-8 encoding