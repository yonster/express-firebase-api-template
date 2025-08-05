import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, AlertCircle } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChatSessionSidebar } from './ChatSessionSidebar';
import { 
  sendChatMessage, 
  createChatSession, 
  type ChatSession
} from '../lib/chatApi';

export const ChatBotWithHistory: React.FC = () => {
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages]);

  const sendMessageMutation = useMutation({
    mutationFn: async ({ message, sessionId }: { message: string; sessionId?: string }) => {
      return sendChatMessage(message, true, sessionId, currentSession?.messages || []);
    },
    onSuccess: (data) => {
      if (data.session) {
        setCurrentSession(data.session);
      }
      setError(null);
      // Force refetch instead of just invalidating
      queryClient.refetchQueries({ queryKey: ['chatSessions'] });
    },
    onError: (error) => {
      setError(error instanceof Error ? error.message : 'Failed to send message');
    }
  });

  const createSessionMutation = useMutation({
    mutationFn: createChatSession,
    onSuccess: (session) => {
      setCurrentSession(session);
      // Force refetch instead of just invalidating
      queryClient.refetchQueries({ queryKey: ['chatSessions'] });
    },
    onError: (error) => {
      setError(error instanceof Error ? error.message : 'Failed to create session');
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sendMessageMutation.isPending) return;

    const message = input.trim();
    setInput('');
    setError(null);

    try {
      if (!currentSession) {
        // Create new session with the first message
        const newSession = await createSessionMutation.mutateAsync(message);
        // Now send the message to the newly created session
        await sendMessageMutation.mutateAsync({ 
          message, 
          sessionId: newSession.id 
        });
      } else {
        // Send message to existing session
        await sendMessageMutation.mutateAsync({ 
          message, 
          sessionId: currentSession.id 
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleSessionSelect = (session: ChatSession | null) => {
    setCurrentSession(session);
    setError(null);
  };

  const handleNewSession = () => {
    setCurrentSession(null);
    setError(null);
  };

  const isLoading = sendMessageMutation.isPending || createSessionMutation.isPending;

  return (
    <div className="flex h-full bg-gray-50">
      {/* Chat Session Sidebar */}
      <ChatSessionSidebar
        currentSessionId={currentSession?.id}
        onSessionSelect={handleSessionSelect}
        onNewSession={handleNewSession}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="font-semibold text-gray-900">
                {currentSession ? currentSession.title : 'New Conversation'}
              </h1>
              <p className="text-sm text-gray-600">
                {currentSession 
                  ? `${currentSession.messageCount} messages`
                  : 'Start a conversation with AI'
                }
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!currentSession || currentSession.messages.length === 0 ? (
            <div className="text-center py-12">
              <Bot className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {currentSession ? 'Start the conversation' : 'Welcome to AI Chat'}
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Ask questions about your documents, get help with analysis, or just have a conversation. 
                Your chat history will be saved automatically.
              </p>
            </div>
          ) : (
            currentSession.messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start space-x-3 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="w-5 h-5 text-blue-600" />
                  </div>
                )}
                
                <div
                  className={`max-w-3xl rounded-lg p-4 ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white ml-12'
                      : 'bg-white border border-gray-200'
                  }`}
                >
                  <div className="prose prose-sm max-w-none">
                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                  </div>
                  
                  {message.role === 'assistant' && message.contextUsed && message.contextSources && message.contextSources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        <strong>Sources:</strong> {message.contextSources.join(', ')}
                      </div>
                    </div>
                  )}
                  
                  <div className="text-xs opacity-70 mt-2">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                </div>
                
                {message.role === 'user' && (
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                )}
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5 text-blue-600" />
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="text-gray-600">AI is thinking...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-4 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        )}

        {/* Input Form */}
        <div className="bg-white border-t border-gray-200 p-4">
          <form onSubmit={handleSubmit} className="flex space-x-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={currentSession ? "Continue the conversation..." : "Start a new conversation..."}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};