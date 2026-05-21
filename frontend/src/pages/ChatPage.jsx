import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Send, StopCircle, Bot, User, Wrench, ChevronDown, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import clsx from 'clsx';
import useStore from '../store/useStore';

// Welcome screen
function WelcomeScreen({ onSend }) {
  const suggestions = [
    { icon: '🔍', text: 'Search the web for latest AI news' },
    { icon: '🧮', text: 'Calculate compound interest for 10 years at 8%' },
    { icon: '🌤️', text: 'What\'s the weather in Tokyo right now?' },
    { icon: '🐍', text: 'Write a Python function to find prime numbers' },
    { icon: '📊', text: 'Analyze this text for sentiment and keywords' },
    { icon: '⏰', text: 'What time is it in New York and London?' }
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="w-20 h-20 bg-brand-600/20 border border-brand-600/30 rounded-2xl flex items-center justify-center mx-auto mb-6 agent-active">
          <Bot size={40} className="text-brand-400" />
        </div>
        <h2 className="text-3xl font-bold gradient-text mb-3">AI Agent Assistant</h2>
        <p className="text-gray-400 text-lg mb-8 max-w-md">
          Powered by GPT-4 & Claude. I can search the web, run code, check weather, analyze text, and remember things for you.
        </p>

        <div className="grid grid-cols-2 gap-3 max-w-lg">
          {suggestions.map((s, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onSend(s.text)}
              className="glass text-left px-4 py-3 rounded-xl hover:border-brand-600/50 hover:bg-brand-600/5 transition-all group"
            >
              <span className="text-xl mr-2">{s.icon}</span>
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{s.text}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

// Tool use display
function ToolUseBadge({ tool }) {
  const [expanded, setExpanded] = useState(false);
  const toolColors = {
    web_search: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    calculator: 'bg-green-500/20 text-green-300 border-green-500/30',
    code_runner: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    get_weather: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    save_memory: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    get_memories: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    analyze_text: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    default: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
  };

  const color = toolColors[tool.toolName] || toolColors.default;

  return (
    <div className={clsx('border rounded-lg text-xs mb-2', color)}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 px-3 py-1.5 w-full text-left"
      >
        <Wrench size={11} />
        <span className="font-medium">{tool.toolName}</span>
        <ChevronDown size={11} className={clsx('ml-auto transition-transform', expanded && 'rotate-180')} />
      </button>
      {expanded && (
        <div className="px-3 pb-2 border-t border-current/20 mt-1 pt-2">
          {tool.input && (
            <div className="mb-1">
              <span className="opacity-60">Input: </span>
              <code className="opacity-90 text-xs">
                {typeof tool.input === 'string' ? tool.input : JSON.stringify(tool.input, null, 1)}
              </code>
            </div>
          )}
          {tool.output && (
            <div>
              <span className="opacity-60">Result: </span>
              <code className="opacity-90 text-xs break-all">
                {typeof tool.output === 'string' ? tool.output : JSON.stringify(tool.output, null, 1)}
              </code>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Message component
function Message({ msg }) {
  const isUser = msg.role === 'user';

  const codeComponent = ({ node, inline, className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || '');
    return !inline && match ? (
      <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" {...props}>
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className={className} {...props}>{children}</code>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={clsx('flex gap-3 px-4 py-2', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      {/* Avatar */}
      <div className={clsx(
        'w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-sm font-bold mt-1',
        isUser ? 'bg-brand-600 text-white' : 'bg-gray-800 text-brand-400 border border-gray-700'
      )}>
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>

      {/* Content */}
      <div className={clsx('max-w-[85%]', isUser ? 'items-end' : 'items-start', 'flex flex-col gap-1')}>
        {msg.toolCalls && msg.toolCalls.length > 0 && (
          <div className="w-full">
            {msg.toolCalls.map((t, i) => <ToolUseBadge key={i} tool={t} />)}
          </div>
        )}

        <div className={isUser ? 'msg-user' : 'msg-assistant'}>
          {isUser ? (
            <p className="text-gray-100 text-sm leading-relaxed">{msg.content}</p>
          ) : (
            <div className="prose-dark text-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: codeComponent }}>
                {msg.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {msg.toolsUsed && msg.toolsUsed.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {msg.toolsUsed.map((t, i) => (
              <span key={i} className="tool-badge bg-gray-800 text-gray-400 border border-gray-700">
                <Wrench size={10} /> {t}
              </span>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-600 px-1">
          {new Date(msg.created_at).toLocaleTimeString()}
        </p>
      </div>
    </motion.div>
  );
}

// Streaming indicator
function StreamingMessage({ content, tools }) {
  return (
    <div className="flex gap-3 px-4 py-2">
      <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center bg-gray-800 text-brand-400 border border-gray-700 mt-1 agent-active">
        <Bot size={15} />
      </div>
      <div className="max-w-[85%] flex flex-col gap-1">
        {tools.map((t, i) => <ToolUseBadge key={i} tool={t} />)}
        {content ? (
          <div className="msg-assistant">
            <div className="prose-dark text-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
            <span className="typing-cursor" />
          </div>
        ) : (
          <div className="msg-assistant flex items-center gap-2 py-2">
            <div className="flex gap-1">
              <div className="w-2 h-2 bg-brand-400 rounded-full dot-1"></div>
              <div className="w-2 h-2 bg-brand-400 rounded-full dot-2"></div>
              <div className="w-2 h-2 bg-brand-400 rounded-full dot-3"></div>
            </div>
            <span className="text-sm text-gray-500">Agent thinking...</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { conversationId } = useParams();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const {
    messages, activeConversationId, setActiveConversation,
    sendMessage, isLoading, isStreaming, streamingContent, streamingTools,
    availableModels, selectedModel, setModel
  } = useStore();

  const convId = conversationId || activeConversationId;
  const currentMessages = messages[convId] || [];
  const showStreaming = (isLoading || isStreaming);

  useEffect(() => {
    if (conversationId) setActiveConversation(conversationId);
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages, streamingContent]);

  const handleSend = useCallback(async (text) => {
    const msg = (text || input).trim();
    if (!msg || showStreaming) return;
    setInput('');
    await sendMessage(msg);
  }, [input, showStreaming, sendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isEmpty = currentMessages.length === 0 && !showStreaming;

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-900/50">
        <div className="flex items-center gap-3">
          <Zap size={16} className="text-brand-400" />
          <h2 className="font-semibold text-gray-200 text-sm">
            {convId ? `Conversation` : 'New Chat'}
          </h2>
        </div>
        <select
          value={selectedModel}
          onChange={e => setModel(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {availableModels.length === 0 && <option value="">No models configured</option>}
          {availableModels.map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4">
        {isEmpty ? (
          <WelcomeScreen onSend={handleSend} />
        ) : (
          <>
            {currentMessages.map(msg => <Message key={msg.id} msg={msg} />)}
            {showStreaming && <StreamingMessage content={streamingContent} tools={streamingTools} />}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-800 bg-gray-900/50">
        <div className="flex gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
              rows={1}
              disabled={showStreaming}
              className="w-full input-field resize-none py-3 pr-4 min-h-[48px] max-h-[200px] text-sm"
              style={{ height: 'auto' }}
              onInput={e => {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
              }}
            />
          </div>
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || showStreaming}
            className="btn-primary px-4 h-12 self-end flex items-center gap-2"
          >
            {showStreaming ? <StopCircle size={18} /> : <Send size={18} />}
          </button>
        </div>
        <p className="text-center text-xs text-gray-600 mt-2">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
