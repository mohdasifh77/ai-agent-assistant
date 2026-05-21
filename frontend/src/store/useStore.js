import { create } from 'zustand';
import api from '../services/api';

const useStore = create((set, get) => ({
  // Conversations
  conversations: [],
  activeConversationId: null,
  messages: {},
  
  // UI State
  isLoading: false,
  isStreaming: false,
  streamingContent: '',
  streamingTools: [],
  
  // Models
  availableModels: [],
  selectedModel: 'gpt-4o-mini',
  
  // Memory
  memories: [],
  
  // Stats
  stats: null,
  
  // WebSocket
  ws: null,
  wsConnected: false,

  // ---- Actions ----

  setModel: (model) => set({ selectedModel: model }),

  loadConversations: async () => {
    try {
      const { data } = await api.get('/agent/conversations');
      set({ conversations: data.conversations });
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  },

  loadModels: async () => {
    try {
      const { data } = await api.get('/agent/models');
      const models = data.models;
      set({ availableModels: models });
      if (models.length > 0 && !get().selectedModel) {
        set({ selectedModel: models[0].id });
      }
    } catch (err) {
      console.error('Failed to load models:', err);
    }
  },

  loadMessages: async (conversationId) => {
    try {
      const { data } = await api.get(`/agent/conversations/${conversationId}/messages`);
      set(state => ({
        messages: { ...state.messages, [conversationId]: data.messages }
      }));
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  },

  createConversation: async (title = 'New Chat') => {
    const { data } = await api.post('/agent/conversations', {
      title,
      model: get().selectedModel
    });
    set(state => ({
      conversations: [data.conversation, ...state.conversations],
      activeConversationId: data.conversation.id,
      messages: { ...state.messages, [data.conversation.id]: [] }
    }));
    return data.conversation;
  },

  setActiveConversation: async (id) => {
    set({ activeConversationId: id });
    const existing = get().messages[id];
    if (!existing || existing.length === 0) {
      await get().loadMessages(id);
    }
  },

  deleteConversation: async (id) => {
    await api.delete(`/agent/conversations/${id}`);
    set(state => ({
      conversations: state.conversations.filter(c => c.id !== id),
      activeConversationId: state.activeConversationId === id ? null : state.activeConversationId,
      messages: Object.fromEntries(Object.entries(state.messages).filter(([k]) => k !== id))
    }));
  },

  addMessage: (conversationId, message) => {
    set(state => ({
      messages: {
        ...state.messages,
        [conversationId]: [...(state.messages[conversationId] || []), message]
      }
    }));
  },

  updateConversationTitle: async (id, title) => {
    await api.patch(`/agent/conversations/${id}`, { title });
    set(state => ({
      conversations: state.conversations.map(c => c.id === id ? { ...c, title } : c)
    }));
  },

  sendMessage: async (message) => {
    const { activeConversationId, selectedModel, ws, wsConnected } = get();
    let convId = activeConversationId;

    // Create conversation if none exists
    if (!convId) {
      const conv = await get().createConversation(message.slice(0, 50));
      convId = conv.id;
    }

    // Add user message immediately
    const userMsg = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: message,
      created_at: new Date().toISOString()
    };
    get().addMessage(convId, userMsg);

    // Use WebSocket if connected, otherwise REST
    if (ws && wsConnected) {
      set({ isStreaming: true, streamingContent: '', streamingTools: [] });
      ws.send(JSON.stringify({
        action: 'chat',
        message,
        conversationId: convId,
        model: selectedModel
      }));
    } else {
      set({ isLoading: true });
      try {
        const { data } = await api.post('/agent/chat', {
          message,
          conversationId: convId,
          model: selectedModel
        });
        const assistantMsg = {
          id: `resp-${Date.now()}`,
          role: 'assistant',
          content: data.response,
          created_at: new Date().toISOString(),
          toolsUsed: data.toolsUsed
        };
        get().addMessage(convId, assistantMsg);

        // Update title if first message
        const msgs = get().messages[convId] || [];
        if (msgs.filter(m => m.role === 'user').length === 1) {
          get().updateConversationTitle(convId, message.slice(0, 50));
        }
      } finally {
        set({ isLoading: false });
      }
    }
  },

  connectWebSocket: () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/agent`;
    
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      set({ ws, wsConnected: true });
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const state = get();
      const convId = data.conversationId || state.activeConversationId;

      switch (data.type) {
        case 'delta':
          set(s => ({ streamingContent: s.streamingContent + (data.content || '') }));
          break;
        case 'tool_use':
          set(s => ({ streamingTools: [...s.streamingTools, data] }));
          break;
        case 'done':
          const finalContent = get().streamingContent;
          if (finalContent && convId) {
            get().addMessage(convId, {
              id: `ws-${Date.now()}`,
              role: 'assistant',
              content: finalContent,
              created_at: new Date().toISOString(),
              toolsUsed: data.toolsUsed || []
            });
          }
          set({ isStreaming: false, streamingContent: '', streamingTools: [] });
          break;
        case 'conversation_created':
          get().loadConversations();
          break;
        case 'error':
          set({ isStreaming: false, isLoading: false });
          console.error('Agent error:', data.error);
          break;
      }
    };

    ws.onclose = () => {
      set({ wsConnected: false, ws: null });
      setTimeout(() => get().connectWebSocket(), 3000); // Reconnect
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
      ws.close();
    };
  },

  loadMemories: async () => {
    try {
      const { data } = await api.get('/memory');
      set({ memories: data.memories });
    } catch (err) {
      console.error('Failed to load memories:', err);
    }
  },

  deleteMemory: async (id) => {
    await api.delete(`/memory/${id}`);
    set(state => ({ memories: state.memories.filter(m => m.id !== id) }));
  },

  loadStats: async () => {
    try {
      const { data } = await api.get('/agent/stats');
      set({ stats: data.stats });
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }
}));

export default useStore;
