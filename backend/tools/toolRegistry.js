const webSearchTool = require('./webSearchTool');
const calculatorTool = require('./calculatorTool');
const codeRunnerTool = require('./codeRunnerTool');
const weatherTool = require('./weatherTool');
const memoryTool = require('./memoryTool');
const textAnalysisTool = require('./textAnalysisTool');
const jsonTool = require('./jsonTool');
const datetimeTool = require('./datetimeTool');

const tools = {
  web_search: webSearchTool,
  calculator: calculatorTool,
  code_runner: codeRunnerTool,
  get_weather: weatherTool,
  save_memory: memoryTool.saveMemoryTool,
  get_memories: memoryTool.getMemoriesTool,
  analyze_text: textAnalysisTool,
  json_processor: jsonTool,
  get_datetime: datetimeTool
};

// OpenAI-compatible tool definitions
const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'web_search',
      description: 'Search the web for current information, news, facts, or any topic. Use when you need up-to-date information.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The search query' },
          max_results: { type: 'integer', description: 'Maximum results to return (default 5)', default: 5 }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculator',
      description: 'Perform mathematical calculations, evaluate expressions, and solve math problems.',
      parameters: {
        type: 'object',
        properties: {
          expression: { type: 'string', description: 'Mathematical expression to evaluate, e.g. "2 + 2", "sqrt(16)", "PI * r^2"' }
        },
        required: ['expression']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'code_runner',
      description: 'Execute Python code safely in a sandbox and return the output. Use for calculations, data processing, algorithms.',
      parameters: {
        type: 'object',
        properties: {
          code: { type: 'string', description: 'Python code to execute' },
          language: { type: 'string', description: 'Programming language (default: python)', default: 'python' }
        },
        required: ['code']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Get current weather information for any city or location.',
      parameters: {
        type: 'object',
        properties: {
          location: { type: 'string', description: 'City name or location, e.g. "London, UK" or "New York"' }
        },
        required: ['location']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'save_memory',
      description: 'Save an important piece of information to long-term memory for future reference.',
      parameters: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'The information to remember' },
          memory_type: { type: 'string', enum: ['fact', 'preference', 'context', 'skill'], description: 'Type of memory' },
          importance: { type: 'integer', description: 'Importance level 1-10', minimum: 1, maximum: 10 }
        },
        required: ['content', 'memory_type']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_memories',
      description: 'Retrieve previously saved memories and facts.',
      parameters: {
        type: 'object',
        properties: {
          memory_type: { type: 'string', enum: ['fact', 'preference', 'context', 'skill', 'all'], description: 'Type of memories to retrieve' }
        },
        required: []
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'analyze_text',
      description: 'Analyze text for sentiment, keywords, word count, readability, and other metrics.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Text to analyze' },
          analysis_type: { type: 'string', enum: ['sentiment', 'keywords', 'summary', 'full'], description: 'Type of analysis', default: 'full' }
        },
        required: ['text']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'json_processor',
      description: 'Parse, validate, format, or query JSON data.',
      parameters: {
        type: 'object',
        properties: {
          data: { type: 'string', description: 'JSON string to process' },
          operation: { type: 'string', enum: ['parse', 'validate', 'format', 'minify'], description: 'Operation to perform' }
        },
        required: ['data', 'operation']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_datetime',
      description: 'Get current date and time in various formats and timezones.',
      parameters: {
        type: 'object',
        properties: {
          timezone: { type: 'string', description: 'Timezone name, e.g. "America/New_York", "UTC", "Asia/Tokyo"', default: 'UTC' },
          format: { type: 'string', description: 'Output format: iso, human, unix', default: 'human' }
        },
        required: []
      }
    }
  }
];

module.exports = {
  getAll: () => toolDefinitions,
  get: (name) => tools[name],
  list: () => Object.keys(tools)
};
