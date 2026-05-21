# 🤖 AI Agent Assistant Platform

A **production-grade, full-stack AI Agent** with multi-model support (GPT-4 + Claude), real-time streaming, persistent memory, and a powerful tool ecosystem — all in one beautiful React dashboard.

![AI Agent Platform](https://img.shields.io/badge/AI-Agent%20Platform-6366f1?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🧠 **ReAct Agent** | Think → Act → Observe loop with multi-step reasoning |
| 🔄 **Real-time Streaming** | WebSocket-based token streaming with live tool use display |
| 🛠️ **9 Built-in Tools** | Web Search, Calculator, Python Runner, Weather, Memory, Text Analysis, JSON, DateTime |
| 💾 **Persistent Memory** | SQLite-based long-term memory with importance scoring |
| 🤖 **Multi-Model** | OpenAI GPT-4o/mini + Anthropic Claude 3.5/Haiku (use either or both) |
| 📊 **Tool Playground** | Test any tool directly from the UI |
| 🐳 **Docker Ready** | One-command deployment with Docker Compose |
| 📝 **Conversation History** | Full persistent chat history with search |
| 🔒 **Security** | Rate limiting, helmet, sandboxed code execution |

---

## 🏗️ Architecture

```
ai-agent-assistant/
├── backend/
│   ├── agents/         # ReAct agent engine
│   ├── api/            # REST + WebSocket routes
│   ├── memory/         # SQLite database layer
│   ├── models/         # AI client (OpenAI + Anthropic)
│   ├── tools/          # 9 agent tools
│   └── server.js       # Express server
├── frontend/
│   └── src/
│       ├── components/ # Layout, UI components
│       ├── pages/      # Chat, Memory, Tools, Settings
│       ├── store/      # Zustand global state
│       └── services/   # API client
├── docker/             # Dockerfiles + Nginx config
└── docker-compose.yml
```

---

## 🚀 Quick Start (No Docker)

### Prerequisites
- **Node.js 18+** — https://nodejs.org
- **Python 3** — https://python.org (for code runner tool)
- **Git** — https://git-scm.com
- **API Key** — OpenAI OR Anthropic (at least one)

### Step 1: Clone the project
```bash
git clone https://github.com/YOUR_USERNAME/ai-agent-assistant.git
cd ai-agent-assistant
```

### Step 2: Install dependencies
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..
```

### Step 3: Configure environment
```bash
# Copy example env file
cp .env.example .env
```

Open `.env` and add your API key(s):
```env
OPENAI_API_KEY=sk-...           # Get from: platform.openai.com/api-keys
ANTHROPIC_API_KEY=sk-ant-...    # Get from: console.anthropic.com
DEFAULT_MODEL=gpt-4o-mini
```

### Step 4: Run the project
```bash
# Terminal 1 — Start backend
node backend/server.js

# Terminal 2 — Start frontend
cd frontend && npm run dev
```

### Step 5: Open the app
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001/api/health

---

## 🐳 Docker Deployment (Recommended)

### Prerequisites
- **Docker Desktop** installed and running

### Step 1: Configure environment
```bash
cp .env.example .env
# Edit .env and add your API keys
```

### Step 2: Build and run
```bash
docker-compose up --build
```

### Step 3: Access the app
- App: http://localhost:5173
- API: http://localhost:3001/api/health

### Stop the app
```bash
docker-compose down
```

---

## 🛠️ Available Tools

| Tool | Description | Free? |
|------|-------------|-------|
| `web_search` | DuckDuckGo instant answers | ✅ Free |
| `calculator` | Math expressions via mathjs | ✅ Free |
| `code_runner` | Sandboxed Python execution | ✅ Free |
| `get_weather` | Open-Meteo weather API | ✅ Free |
| `save_memory` | Store facts to SQLite | ✅ Free |
| `get_memories` | Retrieve stored memories | ✅ Free |
| `analyze_text` | Sentiment, keywords, readability | ✅ Free |
| `json_processor` | Parse/format/validate JSON | ✅ Free |
| `get_datetime` | Current time in any timezone | ✅ Free |

---

## 💬 Example Prompts

```
"Search for the latest news about large language models"
"Calculate the monthly payment for a $300,000 mortgage at 6.5% for 30 years"
"Write a Python script that generates the Fibonacci sequence to 100"
"What's the current weather in Mumbai and Chennai?"
"Remember that I prefer concise responses and I work as a software engineer"
"Analyze this text for sentiment: [paste any text]"
"What time is it right now in Tokyo, London, and New York?"
```

---

## 📁 Project Structure Details

### Backend (`/backend`)
- **`server.js`** — Express + WebSocket server
- **`agents/agentEngine.js`** — Core ReAct agent loop
- **`models/aiClient.js`** — Unified OpenAI/Anthropic client
- **`memory/database.js`** — SQLite with better-sqlite3
- **`tools/`** — Each tool is a standalone module
- **`api/`** — REST routes + WebSocket handler

### Frontend (`/frontend/src`)
- **`App.jsx`** — Router setup
- **`components/Layout.jsx`** — Sidebar + navigation
- **`pages/ChatPage.jsx`** — Main chat interface with streaming
- **`pages/MemoryPage.jsx`** — Memory management
- **`pages/ToolsPage.jsx`** — Tool playground
- **`pages/SettingsPage.jsx`** — Config + stats
- **`store/useStore.js`** — Zustand state management

---

## 🔧 Configuration Options

Edit `.env` to customize behavior:

```env
MAX_AGENT_ITERATIONS=10    # Max tool-use iterations per message
AGENT_TIMEOUT_MS=60000     # Agent timeout in milliseconds
MAX_MEMORY_ITEMS=100       # Max memories to retrieve
RATE_LIMIT_MAX_REQUESTS=50 # API requests per minute
LOG_LEVEL=info             # Logging level
```

---

## 🌐 Adding More Tools

Create a new file in `backend/tools/`:

```javascript
const myTool = {
  name: 'my_tool',
  async execute({ param1, param2 }) {
    // Your tool logic here
    return { result: 'output' };
  }
};
module.exports = myTool;
```

Then register it in `backend/tools/toolRegistry.js`.

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request
