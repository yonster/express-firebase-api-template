// config.ts - Production configuration
export const API_BASE_URL = 'https://abfab-server-478313796422.us-central1.run.app';

export const API_ENDPOINTS = {
  auth: {
    login: `${API_BASE_URL}/api/auth/google`,
    logout: `${API_BASE_URL}/api/auth/logout`,
    me: `${API_BASE_URL}/api/auth/me`,
  },
  documents: `${API_BASE_URL}/api/documents`,
  chat: `${API_BASE_URL}/api/chat`,
} as const;