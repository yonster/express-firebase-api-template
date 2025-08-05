import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { 
  getChatSessions, 
  deleteChatSession, 
  updateSessionTitle, 
  type ChatSession 
} from '../lib/chatApi';

interface ChatSessionSidebarProps {
  currentSessionId?: string;
  onSessionSelect: (session: ChatSession | null) => void;
  onNewSession: () => void;
}

export const ChatSessionSidebar: React.FC<ChatSessionSidebarProps> = ({
  currentSessionId,
  onSessionSelect,
  onNewSession
}) => {
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: sessions = [], isLoading, error } = useQuery({
    queryKey: ['chatSessions'],
    queryFn: getChatSessions,
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: isAuthenticated && !authLoading // Only fetch when authenticated
  });

  const deleteSessionMutation = useMutation({
    mutationFn: deleteChatSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatSessions'] });
      // If the deleted session was current, clear selection
      if (currentSessionId && sessions.find(s => s.id === currentSessionId)) {
        onSessionSelect(null);
      }
    },
    onError: (error) => {
      console.error('Failed to delete session:', error);
      alert('Failed to delete chat session');
    }
  });

  const updateTitleMutation = useMutation({
    mutationFn: ({ sessionId, title }: { sessionId: string; title: string }) =>
      updateSessionTitle(sessionId, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatSessions'] });
      setEditingSessionId(null);
    },
    onError: (error) => {
      console.error('Failed to update title:', error);
      alert('Failed to update session title');
    }
  });

  const handleDelete = (sessionId: string, title: string) => {
    if (confirm(`Delete "${title}"?`)) {
      deleteSessionMutation.mutate(sessionId);
    }
  };

  const startEditing = (session: ChatSession) => {
    setEditingSessionId(session.id);
    setEditTitle(session.title);
  };

  const saveTitle = () => {
    if (editingSessionId && editTitle.trim()) {
      updateTitleMutation.mutate({
        sessionId: editingSessionId,
        title: editTitle.trim()
      });
    }
  };

  const cancelEditing = () => {
    setEditingSessionId(null);
    setEditTitle('');
  };

  if (error) {
    return (
      <div className="w-80 bg-white border-r border-gray-200 p-4">
        <div className="text-red-600 text-sm">
          Failed to load chat history
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2" />
            Chat History
          </h2>
          <button
            onClick={onNewSession}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            title="New conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto">
        {(isLoading || authLoading) ? (
          <div className="p-4 text-center text-gray-600">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
            Loading conversations...
          </div>
        ) : !isAuthenticated ? (
          <div className="p-4 text-center text-gray-500">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm">Please log in to see your conversations</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs text-gray-400 mt-1">Start a new chat to begin</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`group relative p-3 rounded-lg cursor-pointer transition-colors ${
                  currentSessionId === session.id
                    ? 'bg-blue-50 border border-blue-200'
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => onSessionSelect(session)}
              >
                {editingSessionId === session.id ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 text-sm border border-gray-300 rounded px-2 py-1"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveTitle();
                        if (e.key === 'Escape') cancelEditing();
                      }}
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        saveTitle();
                      }}
                      className="p-1 text-green-600 hover:bg-green-50 rounded"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelEditing();
                      }}
                      className="p-1 text-gray-600 hover:bg-gray-50 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {session.title}
                        </h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs text-gray-500">
                            {session.messageCount} messages
                          </span>
                          <span className="text-xs text-gray-400">•</span>
                          <span className="text-xs text-gray-500">
                            {new Date(session.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1 ml-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditing(session);
                          }}
                          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          title="Rename"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(session.id, session.title);
                          }}
                          className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    
                    {session.messages.length > 0 && (
                      <div className="mt-2 text-xs text-gray-600 line-clamp-2">
                        {session.messages[0]?.content?.substring(0, 100)}
                        {session.messages[0]?.content && session.messages[0].content.length > 100 ? '...' : ''}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};