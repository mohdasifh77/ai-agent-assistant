import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { MessageSquare, Brain, Wrench, Settings, Plus, Trash2, Bot, ChevronLeft, ChevronRight, Wifi, WifiOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const {
    conversations, activeConversationId, setActiveConversation,
    deleteConversation, createConversation, wsConnected, stats
  } = useStore();

  async function handleNewChat() {
    const conv = await createConversation('New Chat');
    navigate(`/chat/${conv.id}`);
  }

  async function handleSelectConv(id) {
    await setActiveConversation(id);
    navigate(`/chat/${id}`);
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (confirm('Delete this conversation?')) {
      await deleteConversation(id);
      if (activeConversationId === id) navigate('/chat');
    }
  }

  const navItems = [
    { to: '/chat', icon: MessageSquare, label: 'Chat' },
    { to: '/memory', icon: Brain, label: 'Memory' },
    { to: '/tools', icon: Wrench, label: 'Tools' },
    { to: '/settings', icon: Settings, label: 'Settings' }
  ];

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden">
      {/* Sidebar */}
      <motion.div
        animate={{ width: sidebarOpen ? 280 : 0 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="flex-shrink-0 overflow-hidden"
      >
        <div className="w-[280px] h-full flex flex-col bg-gray-900 border-r border-gray-800">
          {/* Logo */}
          <div className="p-4 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
                <Bot size={18} className="text-white" />
              </div>
              <div>
                <h1 className="font-bold text-white text-sm">AI Agent</h1>
                <p className="text-xs text-gray-500">Assistant Platform</p>
              </div>
              <div className="ml-auto">
                {wsConnected
                  ? <div className="flex items-center gap-1 text-xs text-green-400"><Wifi size={12} />Live</div>
                  : <div className="flex items-center gap-1 text-xs text-gray-500"><WifiOff size={12} />Off</div>
                }
              </div>
            </div>
          </div>

          {/* Nav */}
          <div className="p-2 border-b border-gray-800">
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all mb-0.5',
                  isActive ? 'bg-brand-600/20 text-brand-300' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                )}
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </div>

          {/* New Chat button */}
          <div className="p-3 border-b border-gray-800">
            <button onClick={handleNewChat} className="w-full btn-primary flex items-center justify-center gap-2 py-2 text-sm">
              <Plus size={15} />
              New Chat
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="px-3 py-2 border-b border-gray-800 grid grid-cols-3 gap-2">
              {[
                { label: 'Chats', value: stats.conversations },
                { label: 'Msgs', value: stats.messages },
                { label: 'Memory', value: stats.memories }
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-brand-400 font-semibold text-sm">{s.value}</div>
                  <div className="text-gray-600 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto p-2">
            <p className="text-xs text-gray-600 font-medium px-2 py-1 uppercase tracking-wide">Recent Chats</p>
            <AnimatePresence>
              {conversations.map(conv => (
                <motion.div
                  key={conv.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  onClick={() => handleSelectConv(conv.id)}
                  className={clsx(
                    'group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all mb-0.5',
                    activeConversationId === conv.id
                      ? 'bg-brand-600/20 border border-brand-600/30'
                      : 'hover:bg-gray-800 border border-transparent'
                  )}
                >
                  <MessageSquare size={13} className="text-gray-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-200 truncate">{conv.title}</p>
                    <p className="text-xs text-gray-600">
                      {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, conv.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-gray-600 transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {conversations.length === 0 && (
              <div className="text-center py-8 text-gray-600 text-sm">
                No conversations yet.<br />Start a new chat!
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Toggle button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-gray-800 border border-gray-700 rounded-r-lg p-1 hover:bg-gray-700 transition-all"
        style={{ left: sidebarOpen ? '280px' : '0px' }}
      >
        {sidebarOpen ? <ChevronLeft size={14} className="text-gray-400" /> : <ChevronRight size={14} className="text-gray-400" />}
      </button>

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
}
