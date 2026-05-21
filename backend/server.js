require('dotenv').config();
const express = require('express');
const expressWs = require('express-ws');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const logger = require('./models/logger');
const { initDatabase } = require('./memory/database');
const agentRouter = require('./api/agentRoutes');
const memoryRouter = require('./api/memoryRoutes');
const toolRouter = require('./api/toolRoutes');
const wsHandler = require('./api/wsHandler');

const app = express();
expressWs(app);

// Ensure directories exist
['./data', './logs'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Security
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 50,
  message: { error: 'Too many requests, please slow down.' }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// API Routes
app.use('/api/agent', agentRouter);
app.use('/api/memory', memoryRouter);
app.use('/api/tools', toolRouter);

// WebSocket for real-time streaming
app.ws('/ws/agent', wsHandler);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    models: {
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY
    }
  });
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server
const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await initDatabase();
    logger.info('✅ Database initialized');

    app.listen(PORT, () => {
      logger.info(`🚀 AI Agent Server running on http://localhost:${PORT}`);
      logger.info(`🤖 Models: OpenAI=${!!process.env.OPENAI_API_KEY}, Anthropic=${!!process.env.ANTHROPIC_API_KEY}`);
      logger.info(`📡 WebSocket: ws://localhost:${PORT}/ws/agent`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
