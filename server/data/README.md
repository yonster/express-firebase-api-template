# Data Directory - Development Storage

⚠️ **SECURITY WARNING**: This directory contains user data and should NEVER be committed to version control.

## Setup Instructions

1. **Copy example files to create your local data store:**
   ```bash
   cp users.json.example users.json
   cp organizations.json.example organizations.json
   ```

2. **The application will automatically create organization-specific files:**
   - `documents/{domain}.json` - Documents for each organization
   - `vectors/{domain}.json` - Vector embeddings for each organization

## Production Considerations

For production deployment, replace this file-based storage with:
- **PostgreSQL** for user/organization data
- **Cloud storage** (S3, Google Cloud Storage) for documents
- **Vector database** (Pinecone, Weaviate) for embeddings
- **Encrypted storage** for all personally identifiable information (PII)

## Data Privacy

- All files in this directory contain PII and are excluded from git
- Never commit actual user emails, names, or personal information
- Use example/placeholder data for development and testing