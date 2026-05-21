const { v4: uuidv4 } = require('uuid');
const AgentEngine = require('../agents/agentEngine');
const { createConversation, getConversation, getMessages } = require('../memory/database');
const logger = require('../models/logger');

function send(ws, data) {
  try {
    if (ws.readyState === 1) ws.send(JSON.stringify(data));
  } catch (err) {
    logger.error('WS send error:', err);
  }
}

async function wsHandler(ws, req) {
  logger.info('WebSocket client connected');
  send(ws, { type: 'connected', message: 'AI Agent ready' });

  ws.on('message', async (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return send(ws, { type: 'error', error: 'Invalid JSON' });
    }

    const { action } = data;

    if (action === 'chat') {
      const { message, conversationId, model } = data;
      if (!message) return send(ws, { type: 'error', error: 'Message required' });

      let convId = conversationId;
      const selectedModel = model || process.env.DEFAULT_MODEL || 'gpt-4o-mini';

      if (!convId) {
        convId = uuidv4();
        createConversation(convId, message.slice(0, 50), selectedModel);
        send(ws, { type: 'conversation_created', conversationId: convId });
      }

      const history = getMessages(convId, 20)
        .filter(m => m.role !== 'tool')
        .map(m => ({ role: m.role, content: m.content }));

      send(ws, { type: 'start', conversationId: convId });

      const agent = new AgentEngine({
        conversationId: convId,
        model: selectedModel,
        streamCallback: (event) => send(ws, { ...event, conversationId: convId })
      });

      try {
        const result = await agent.run(message, history);
        send(ws, {
          type: 'done',
          conversationId: convId,
          toolsUsed: result.toolsUsed,
          iterations: result.iterations,
          duration: result.duration
        });
      } catch (err) {
        logger.error('WS agent error:', err);
        send(ws, { type: 'error', error: err.message });
      }
    }

    if (action === 'ping') {
      send(ws, { type: 'pong', timestamp: new Date().toISOString() });
    }
  });

  ws.on('close', () => logger.info('WebSocket client disconnected'));
  ws.on('error', (err) => logger.error('WebSocket error:', err));
}

module.exports = wsHandler;
