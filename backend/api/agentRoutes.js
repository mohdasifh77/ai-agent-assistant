const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const AgentEngine = require('../agents/agentEngine');
const { createConversation, getConversation, getAllConversations,
        updateConversationTitle, deleteConversation, getMessages, getStats } = require('../memory/database');
const { getAvailableModels } = require('../models/aiClient');
const logger = require('../models/logger');

// GET /api/agent/conversations
router.get('/conversations', (req, res) => {
  try {
    const conversations = getAllConversations();
    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agent/conversations
router.post('/conversations', (req, res) => {
  try {
    const { title = 'New Chat', model = process.env.DEFAULT_MODEL || 'gpt-4o-mini' } = req.body;
    const id = uuidv4();
    const conversation = createConversation(id, title, model);
    res.json({ conversation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agent/conversations/:id/messages
router.get('/conversations/:id/messages', (req, res) => {
  try {
    const messages = getMessages(req.params.id, 100);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/agent/conversations/:id
router.delete('/conversations/:id', (req, res) => {
  try {
    deleteConversation(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/agent/conversations/:id
router.patch('/conversations/:id', (req, res) => {
  try {
    const { title } = req.body;
    if (title) updateConversationTitle(req.params.id, title);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agent/chat (non-streaming)
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationId, model } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    let convId = conversationId;
    if (!convId) {
      convId = uuidv4();
      createConversation(convId, message.slice(0, 50), model || process.env.DEFAULT_MODEL || 'gpt-4o-mini');
    }

    const conversation = getConversation(convId);
    if (!conversation && conversationId) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const history = getMessages(convId, 20).map(m => ({
      role: m.role === 'tool' ? 'tool' : m.role,
      content: m.content
    })).filter(m => m.role !== 'tool'); // exclude tool messages from history for simplicity

    const agent = new AgentEngine({
      conversationId: convId,
      model: model || conversation?.model || process.env.DEFAULT_MODEL || 'gpt-4o-mini'
    });

    const result = await agent.run(message, history);
    res.json({ ...result, conversationId: convId });

  } catch (err) {
    logger.error('Chat route error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agent/models
router.get('/models', (req, res) => {
  const models = getAvailableModels();
  res.json({ models });
});

// GET /api/agent/stats
router.get('/stats', (req, res) => {
  try {
    const stats = getStats();
    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
