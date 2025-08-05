// firestoreChatSessions.ts - Chat session management with Firestore
import admin from 'firebase-admin';
import OpenAI from 'openai';

// Initialize Firebase Admin if not already done
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'abfab-2025'
  });
}

const db = admin.firestore();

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

// Generate a session title from the first user message
const generateSessionTitle = async (firstMessage: string, openaiApiKey: string): Promise<string> => {
  try {
    const openai = new OpenAI({ apiKey: openaiApiKey });
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Use smaller model for title generation
      messages: [
        {
          role: 'system',
          content: 'Create a concise 3-6 word title for this conversation topic. Return only the title, no quotes or extra text.'
        },
        {
          role: 'user', 
          content: firstMessage
        }
      ],
      max_tokens: 20,
      temperature: 0.7
    });

    const title = response.choices[0]?.message?.content?.trim();
    return title || 'New Conversation';
  } catch (error) {
    console.error('Error generating session title:', error);
    // Fallback: use first few words of the message
    return firstMessage.split(' ').slice(0, 4).join(' ') + '...';
  }
};

// Get all chat sessions for a user
export const getChatSessions = async (userId: string, organizationDomain: string): Promise<ChatSession[]> => {
  try {
    const snapshot = await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .where('userId', '==', userId)
      .orderBy('updatedAt', 'desc')
      .get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as ChatSession));
  } catch (error) {
    console.error(`Error loading chat sessions for ${userId}:`, error);
    return [];
  }
};

// Get a specific chat session
export const getChatSession = async (sessionId: string, userId: string, organizationDomain: string): Promise<ChatSession | null> => {
  try {
    const doc = await db
      .collection('organizations')
      .doc(organizationDomain)  
      .collection('chatSessions')
      .doc(sessionId)
      .get();
    
    if (!doc.exists) {
      return null;
    }

    const session = { id: doc.id, ...doc.data() } as ChatSession;
    
    // Verify session belongs to the user
    if (session.userId !== userId) {
      console.warn(`Access denied: Session ${sessionId} does not belong to user ${userId}`);
      return null;
    }
    
    return session;
  } catch (error) {
    console.error(`Error loading chat session ${sessionId}:`, error);
    return null;
  }
};

// Create a new chat session
export const createChatSession = async (
  userId: string, 
  organizationDomain: string, 
  firstMessage: string,
  openaiApiKey: string
): Promise<ChatSession> => {
  try {
    const sessionRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .doc();
    
    // Generate title from first message
    const title = await generateSessionTitle(firstMessage, openaiApiKey);
    
    const newSession: ChatSession = {
      id: sessionRef.id,
      userId,
      organizationDomain,
      title,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messageCount: 0
    };
    
    await sessionRef.set(newSession);
    console.log(`Created chat session ${newSession.id} for user ${userId}: "${title}"`);
    
    return newSession;
  } catch (error) {
    console.error('Error creating chat session:', error);
    throw error;
  }
};

// Add a message to a chat session
export const addMessageToSession = async (
  sessionId: string, 
  userId: string, 
  organizationDomain: string, 
  message: Omit<ChatMessage, 'id' | 'timestamp'>
): Promise<ChatSession | null> => {
  try {
    const sessionRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .doc(sessionId);
    
    // First verify the session exists and belongs to the user
    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      throw new Error(`Session ${sessionId} not found`);
    }
    
    const session = sessionDoc.data() as ChatSession;
    if (session.userId !== userId) {
      throw new Error(`Access denied: Session ${sessionId} does not belong to user ${userId}`);
    }
    
    // Create the new message
    const newMessage: ChatMessage = {
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    };
    
    // Update the session with the new message
    const updatedMessages = [...session.messages, newMessage];
    const updatedSession: Partial<ChatSession> = {
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
      messageCount: updatedMessages.length
    };
    
    await sessionRef.update(updatedSession);
    
    // Return the updated session
    return {
      ...session,
      ...updatedSession,
      messages: updatedMessages
    };
  } catch (error) {
    console.error(`Error adding message to session ${sessionId}:`, error);
    return null;
  }
};

// Delete a chat session
export const deleteChatSession = async (sessionId: string, userId: string, organizationDomain: string): Promise<boolean> => {
  try {
    const sessionRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .doc(sessionId);
    
    // Verify session exists and belongs to user
    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      return false;
    }
    
    const session = sessionDoc.data() as ChatSession;
    if (session.userId !== userId) {
      console.warn(`Access denied: Cannot delete session ${sessionId} - does not belong to user ${userId}`);
      return false;
    }
    
    await sessionRef.delete();
    console.log(`Deleted chat session ${sessionId} for user ${userId}`);
    return true;
  } catch (error) {
    console.error(`Error deleting chat session ${sessionId}:`, error);
    return false;
  }
};

// Update session title
export const updateSessionTitle = async (
  sessionId: string, 
  userId: string, 
  organizationDomain: string, 
  newTitle: string
): Promise<boolean> => {
  try {
    const sessionRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .doc(sessionId);
    
    // Verify session exists and belongs to user
    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      return false;
    }
    
    const session = sessionDoc.data() as ChatSession;
    if (session.userId !== userId) {
      console.warn(`Access denied: Cannot update session ${sessionId} - does not belong to user ${userId}`);
      return false;
    }
    
    await sessionRef.update({
      title: newTitle.trim(),
      updatedAt: new Date().toISOString()
    });
    
    console.log(`Updated title for session ${sessionId}: "${newTitle}"`);
    return true;
  } catch (error) {
    console.error(`Error updating session title ${sessionId}:`, error);
    return false;
  }
};

// Get chat session statistics for a user
export const getChatSessionStats = async (userId: string, organizationDomain: string): Promise<{
  totalSessions: number;
  totalMessages: number;
  oldestSession?: string;
  newestSession?: string;
}> => {
  try {
    const snapshot = await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('chatSessions')
      .where('userId', '==', userId)
      .get();
    
    const sessions = snapshot.docs.map(doc => doc.data() as ChatSession);
    
    const totalMessages = sessions.reduce((sum, session) => sum + session.messageCount, 0);
    const sortedByDate = sessions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    
    return {
      totalSessions: sessions.length,
      totalMessages,
      oldestSession: sortedByDate[0]?.createdAt,
      newestSession: sortedByDate[sortedByDate.length - 1]?.createdAt
    };
  } catch (error) {
    console.error(`Error getting chat session stats for ${userId}:`, error);
    return {
      totalSessions: 0,
      totalMessages: 0
    };
  }
};