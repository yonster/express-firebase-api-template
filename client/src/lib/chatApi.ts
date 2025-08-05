// chatApi.ts - Chat session API utilities
import { API_ENDPOINTS } from './config';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  contextUsed?: boolean;
  contextSources?: string[];
}

export interface ChatSession {
  id: string;
  userId: string;
  organizationDomain: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface ChatSessionStats {
  totalSessions: number;
  totalMessages: number;
  oldestSession?: string;
  newestSession?: string;
}

// Get all chat sessions for the current user
export const getChatSessions = async (): Promise<ChatSession[]> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/sessions`, {
    credentials: 'include'
  });
  
  if (!response.ok) {
    throw new Error('Failed to load chat sessions');
  }
  
  const data = await response.json();
  return data.sessions;
};

// Get a specific chat session
export const getChatSession = async (sessionId: string): Promise<ChatSession> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/sessions/${sessionId}`, {
    credentials: 'include'
  });
  
  if (!response.ok) {
    throw new Error('Failed to load chat session');
  }
  
  const data = await response.json();
  return data.session;
};

// Create a new chat session
export const createChatSession = async (firstMessage: string): Promise<ChatSession> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ firstMessage })
  });
  
  if (!response.ok) {
    throw new Error('Failed to create chat session');
  }
  
  const data = await response.json();
  return data.session;
};

// Delete a chat session
export const deleteChatSession = async (sessionId: string): Promise<void> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/sessions/${sessionId}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  
  if (!response.ok) {
    throw new Error('Failed to delete chat session');
  }
};

// Update session title
export const updateSessionTitle = async (sessionId: string, title: string): Promise<void> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/sessions/${sessionId}/title`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ title })
  });
  
  if (!response.ok) {
    throw new Error('Failed to update session title');
  }
};

// Get chat session statistics
export const getChatSessionStats = async (): Promise<ChatSessionStats> => {
  const response = await fetch(`${API_ENDPOINTS.chat}/stats`, {
    credentials: 'include'
  });
  
  if (!response.ok) {
    throw new Error('Failed to load chat statistics');
  }
  
  const data = await response.json();
  return data.stats;
};

// Send a chat message (with optional session support)
export const sendChatMessage = async (
  message: string, 
  useContext: boolean = true,
  sessionId?: string,
  conversationHistory: ChatMessage[] = []
): Promise<{
  message: string;
  contextUsed: boolean;
  contextSources: string[];
  organizationDomain: string;
  organizationName: string;
  session?: ChatSession;
}> => {
  const response = await fetch(API_ENDPOINTS.chat, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      message,
      useContext,
      sessionId,
      conversationHistory
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to send message');
  }
  
  return response.json();
};