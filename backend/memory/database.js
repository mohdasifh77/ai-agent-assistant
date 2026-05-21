const Database = require('better-sqlite3');
const path = require('path');
const logger = require('../models/logger');

let db;

function getDb() {
  return db;
}

async function initDatabase() {
  const dbPath = process.env.DB_PATH || './data/agent_memory.db';
  db = new Database(path.resolve(dbPath));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'New Chat',
      model TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      message_count INTEGER DEFAULT 0,
      total_tokens INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user','assistant','system','tool')),
      content TEXT NOT NULL,
      tool_calls TEXT,
      tool_results TEXT,
      tokens_used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS agent_memory (
      id TEXT PRIMARY KEY,
      conversation_id TEXT,
      memory_type TEXT NOT NULL CHECK(memory_type IN ('fact','preference','context','skill')),
      content TEXT NOT NULL,
      importance INTEGER DEFAULT 5 CHECK(importance BETWEEN 1 AND 10),
      tags TEXT DEFAULT '[]',
      access_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tool_executions (
      id TEXT PRIMARY KEY,
      conversation_id TEXT,
      message_id TEXT,
      tool_name TEXT NOT NULL,
      tool_input TEXT NOT NULL,
      tool_output TEXT,
      execution_time_ms INTEGER,
      success INTEGER DEFAULT 1,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS agent_tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','running','completed','failed','cancelled')),
      priority INTEGER DEFAULT 5,
      result TEXT,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_memory_type ON agent_memory(memory_type);
    CREATE INDEX IF NOT EXISTS idx_tools_conv ON tool_executions(conversation_id);
  `);

  logger.info('Database schema initialized');
  return db;
}

// Conversation operations
function createConversation(id, title, model) {
  const stmt = db.prepare(`
    INSERT INTO conversations (id, title, model) VALUES (?, ?, ?)
  `);
  stmt.run(id, title, model);
  return getConversation(id);
}

function getConversation(id) {
  return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
}

function getAllConversations() {
  return db.prepare(`
    SELECT * FROM conversations ORDER BY updated_at DESC LIMIT 50
  `).all();
}

function updateConversationTitle(id, title) {
  db.prepare('UPDATE conversations SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(title, id);
}

function deleteConversation(id) {
  db.prepare('DELETE FROM conversations WHERE id = ?').run(id);
}

// Message operations
function saveMessage(msg) {
  const stmt = db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, tool_calls, tool_results, tokens_used)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    msg.id, msg.conversationId, msg.role, msg.content,
    JSON.stringify(msg.toolCalls || null),
    JSON.stringify(msg.toolResults || null),
    msg.tokensUsed || 0
  );
  db.prepare(`
    UPDATE conversations SET updated_at = CURRENT_TIMESTAMP, message_count = message_count + 1,
    total_tokens = total_tokens + ? WHERE id = ?
  `).run(msg.tokensUsed || 0, msg.conversationId);
}

function getMessages(conversationId, limit = 50) {
  const rows = db.prepare(`
    SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT ?
  `).all(conversationId, limit);
  return rows.map(r => ({
    ...r,
    tool_calls: r.tool_calls ? JSON.parse(r.tool_calls) : null,
    tool_results: r.tool_results ? JSON.parse(r.tool_results) : null
  }));
}

// Memory operations
function saveMemory(memory) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO agent_memory (id, conversation_id, memory_type, content, importance, tags)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    memory.id, memory.conversationId, memory.memoryType,
    memory.content, memory.importance || 5,
    JSON.stringify(memory.tags || [])
  );
}

function getMemories(type = null, limit = 20) {
  const query = type
    ? db.prepare('SELECT * FROM agent_memory WHERE memory_type = ? ORDER BY importance DESC, updated_at DESC LIMIT ?')
    : db.prepare('SELECT * FROM agent_memory ORDER BY importance DESC, updated_at DESC LIMIT ?');
  const rows = type ? query.all(type, limit) : query.all(limit);
  return rows.map(r => ({ ...r, tags: JSON.parse(r.tags || '[]') }));
}

function deleteMemory(id) {
  db.prepare('DELETE FROM agent_memory WHERE id = ?').run(id);
}

// Tool execution log
function logToolExecution(exec) {
  db.prepare(`
    INSERT INTO tool_executions (id, conversation_id, message_id, tool_name, tool_input, tool_output, execution_time_ms, success, error)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    exec.id, exec.conversationId, exec.messageId, exec.toolName,
    JSON.stringify(exec.input), JSON.stringify(exec.output),
    exec.executionTimeMs, exec.success ? 1 : 0, exec.error || null
  );
}

function getToolExecutions(conversationId) {
  return db.prepare('SELECT * FROM tool_executions WHERE conversation_id = ? ORDER BY created_at DESC').all(conversationId);
}

// Stats
function getStats() {
  return {
    conversations: db.prepare('SELECT COUNT(*) as count FROM conversations').get().count,
    messages: db.prepare('SELECT COUNT(*) as count FROM messages').get().count,
    memories: db.prepare('SELECT COUNT(*) as count FROM agent_memory').get().count,
    toolExecutions: db.prepare('SELECT COUNT(*) as count FROM tool_executions').get().count,
    totalTokens: db.prepare('SELECT SUM(total_tokens) as total FROM conversations').get().total || 0
  };
}

module.exports = {
  initDatabase, getDb,
  createConversation, getConversation, getAllConversations, updateConversationTitle, deleteConversation,
  saveMessage, getMessages,
  saveMemory, getMemories, deleteMemory,
  logToolExecution, getToolExecutions,
  getStats
};
