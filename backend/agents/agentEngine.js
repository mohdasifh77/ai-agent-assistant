const { v4: uuidv4 } = require('uuid');
const logger = require('../models/logger');
const { saveMessage, saveMemory, logToolExecution } = require('../memory/database');
const toolRegistry = require('../tools/toolRegistry');
const aiClient = require('../models/aiClient');

const SYSTEM_PROMPT = `You are an advanced AI Agent Assistant with the following capabilities:

1. **ReAct Reasoning**: Think step-by-step before acting. Use the format:
   - Thought: Your reasoning about what to do
   - Action: Which tool to use and why
   - Observation: What the tool returned
   - Final Answer: Your conclusion

2. **Available Tools**: You have access to web search, calculator, code executor, weather, file analysis, and memory tools.

3. **Memory**: You can remember important facts about users and past conversations.

4. **Code Generation**: You can write and explain code in any language.

5. **Task Decomposition**: Break complex tasks into smaller steps.

Always be helpful, accurate, and transparent about your reasoning process.
When using tools, explain what you're doing and why.
If you're unsure, say so and offer alternatives.

Current date/time: {{DATETIME}}
`;

class AgentEngine {
  constructor(options = {}) {
    this.maxIterations = options.maxIterations || parseInt(process.env.MAX_AGENT_ITERATIONS) || 10;
    this.model = options.model || process.env.DEFAULT_MODEL || 'gpt-4o-mini';
    this.conversationId = options.conversationId;
    this.streamCallback = options.streamCallback || null;
    this.tools = toolRegistry.getAll();
  }

  async run(userMessage, conversationHistory = []) {
    const messageId = uuidv4();
    const startTime = Date.now();

    logger.info(`Agent run started: conv=${this.conversationId}, model=${this.model}`);

    // Save user message
    saveMessage({
      id: uuidv4(),
      conversationId: this.conversationId,
      role: 'user',
      content: userMessage
    });

    // Build messages array
    const systemPrompt = SYSTEM_PROMPT.replace('{{DATETIME}}', new Date().toISOString());
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-20), // Keep last 20 messages for context
      { role: 'user', content: userMessage }
    ];

    let iterations = 0;
    let finalResponse = '';
    let allToolCalls = [];
    let allToolResults = [];
    let thinking = [];

    try {
      while (iterations < this.maxIterations) {
        iterations++;
        logger.info(`Agent iteration ${iterations}/${this.maxIterations}`);

        if (this.streamCallback) {
          this.streamCallback({ type: 'thinking', iteration: iterations });
        }

        // Call AI
        const response = await aiClient.chat({
          model: this.model,
          messages,
          tools: this.tools,
          stream: !!this.streamCallback
        });

        if (this.streamCallback && response.stream) {
          // Streaming mode
          let buffer = '';
          for await (const chunk of response.stream) {
            const delta = aiClient.extractDelta(chunk);
            if (delta) {
              buffer += delta;
              this.streamCallback({ type: 'delta', content: delta });
            }
          }
          finalResponse = buffer;
          break;
        }

        const message = response.message;
        const toolCalls = response.toolCalls || [];

        // If no tool calls, we have final answer
        if (!toolCalls || toolCalls.length === 0) {
          finalResponse = message.content || '';
          if (this.streamCallback) {
            this.streamCallback({ type: 'final', content: finalResponse });
          }
          break;
        }

        // Execute tool calls
        messages.push({ role: 'assistant', content: message.content || '', tool_calls: toolCalls });

        const toolResults = [];
        for (const toolCall of toolCalls) {
          const toolResult = await this.executeTool(toolCall);
          toolResults.push(toolResult);
          allToolCalls.push(toolCall);
          allToolResults.push(toolResult);

          if (this.streamCallback) {
            this.streamCallback({
              type: 'tool_use',
              toolName: toolCall.function?.name || toolCall.name,
              input: toolCall.function?.arguments || toolCall.input,
              output: toolResult.output
            });
          }
        }

        // Add tool results to messages
        for (const result of toolResults) {
          messages.push({
            role: 'tool',
            tool_call_id: result.toolCallId,
            content: JSON.stringify(result.output)
          });
        }
      }

      // Auto-extract and save memories
      if (finalResponse) {
        await this.extractMemories(userMessage, finalResponse);
      }

      const duration = Date.now() - startTime;

      // Save assistant message
      saveMessage({
        id: messageId,
        conversationId: this.conversationId,
        role: 'assistant',
        content: finalResponse,
        toolCalls: allToolCalls.length > 0 ? allToolCalls : null,
        toolResults: allToolResults.length > 0 ? allToolResults : null,
        tokensUsed: response?.usage?.total_tokens || 0
      });

      logger.info(`Agent run completed in ${duration}ms after ${iterations} iterations`);

      return {
        success: true,
        response: finalResponse,
        toolsUsed: allToolCalls.map(t => t.function?.name || t.name),
        iterations,
        duration,
        thinking
      };

    } catch (error) {
      logger.error('Agent run error:', error);
      const errorMsg = `I encountered an error: ${error.message}. Please check your API key configuration.`;

      saveMessage({
        id: messageId,
        conversationId: this.conversationId,
        role: 'assistant',
        content: errorMsg
      });

      if (this.streamCallback) {
        this.streamCallback({ type: 'error', error: error.message });
      }

      return { success: false, response: errorMsg, error: error.message };
    }
  }

  async executeTool(toolCall) {
    const toolName = toolCall.function?.name || toolCall.name;
    const rawArgs = toolCall.function?.arguments || toolCall.input || '{}';
    const toolCallId = toolCall.id || uuidv4();
    const startTime = Date.now();

    let args = {};
    try {
      args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : rawArgs;
    } catch (e) {
      args = { input: rawArgs };
    }

    logger.info(`Executing tool: ${toolName}`, args);

    let output = null;
    let success = true;
    let error = null;

    try {
      const tool = toolRegistry.get(toolName);
      if (!tool) {
        output = { error: `Tool '${toolName}' not found` };
        success = false;
      } else {
        output = await tool.execute(args);
      }
    } catch (err) {
      output = { error: err.message };
      success = false;
      error = err.message;
      logger.error(`Tool ${toolName} failed:`, err);
    }

    const executionTimeMs = Date.now() - startTime;

    logToolExecution({
      id: uuidv4(),
      conversationId: this.conversationId,
      messageId: null,
      toolName,
      input: args,
      output,
      executionTimeMs,
      success,
      error
    });

    return { toolCallId, toolName, input: args, output, success, executionTimeMs };
  }

  async extractMemories(userMessage, assistantResponse) {
    try {
      // Simple keyword-based memory extraction (no extra API call)
      const combined = `${userMessage} ${assistantResponse}`;

      const patterns = [
        { pattern: /my name is (\w+)/i, type: 'fact', importance: 8 },
        { pattern: /i (am|work as|am a) ([^.]+)/i, type: 'fact', importance: 7 },
        { pattern: /i prefer ([^.]+)/i, type: 'preference', importance: 6 },
        { pattern: /i (like|love|enjoy|hate|dislike) ([^.]+)/i, type: 'preference', importance: 6 },
        { pattern: /remember that ([^.]+)/i, type: 'context', importance: 9 },
        { pattern: /always ([^.]+) for me/i, type: 'preference', importance: 7 }
      ];

      for (const { pattern, type, importance } of patterns) {
        const match = combined.match(pattern);
        if (match) {
          saveMemory({
            id: uuidv4(),
            conversationId: this.conversationId,
            memoryType: type,
            content: match[0],
            importance,
            tags: [type]
          });
        }
      }
    } catch (err) {
      logger.warn('Memory extraction failed:', err.message);
    }
  }
}

module.exports = AgentEngine;
