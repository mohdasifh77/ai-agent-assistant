const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const logger = require('./logger');

let openaiClient = null;
let anthropicClient = null;

function getOpenAI() {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

function getAnthropic() {
  if (!anthropicClient && process.env.ANTHROPIC_API_KEY) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

function isAnthropicModel(model) {
  return model.startsWith('claude');
}

// Convert OpenAI-style tools to Anthropic format
function convertToolsForAnthropic(tools) {
  return tools.map(t => ({
    name: t.function.name,
    description: t.function.description,
    input_schema: t.function.parameters
  }));
}

// Unified chat function
async function chat({ model, messages, tools = [], stream = false }) {
  if (isAnthropicModel(model)) {
    return chatAnthropic({ model, messages, tools, stream });
  } else {
    return chatOpenAI({ model, messages, tools, stream });
  }
}

async function chatOpenAI({ model, messages, tools, stream }) {
  const client = getOpenAI();
  if (!client) throw new Error('OpenAI API key not configured. Add OPENAI_API_KEY to .env file.');

  const params = {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2000
  };

  if (tools && tools.length > 0) {
    params.tools = tools;
    params.tool_choice = 'auto';
  }

  if (stream) {
    params.stream = true;
    const streamResponse = await client.chat.completions.create(params);
    return { stream: streamResponse };
  }

  const response = await client.chat.completions.create(params);
  const choice = response.choices[0];

  return {
    message: choice.message,
    toolCalls: choice.message.tool_calls || [],
    usage: response.usage,
    finishReason: choice.finish_reason
  };
}

async function chatAnthropic({ model, messages, tools, stream }) {
  const client = getAnthropic();
  if (!client) throw new Error('Anthropic API key not configured. Add ANTHROPIC_API_KEY to .env file.');

  // Extract system message
  const systemMsg = messages.find(m => m.role === 'system');
  const nonSystemMsgs = messages.filter(m => m.role !== 'system');

  const params = {
    model,
    max_tokens: 2000,
    messages: nonSystemMsgs.map(m => ({
      role: m.role === 'tool' ? 'user' : m.role,
      content: m.role === 'tool'
        ? [{ type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content }]
        : m.content || ''
    }))
  };

  if (systemMsg) params.system = systemMsg.content;
  if (tools && tools.length > 0) params.tools = convertToolsForAnthropic(tools);

  if (stream) {
    const streamResponse = await client.messages.stream(params);
    return { stream: streamResponse };
  }

  const response = await client.messages.create(params);

  const textContent = response.content.find(b => b.type === 'text');
  const toolUseBlocks = response.content.filter(b => b.type === 'tool_use');

  // Convert Anthropic tool_use to OpenAI-style tool_calls
  const toolCalls = toolUseBlocks.map(b => ({
    id: b.id,
    type: 'function',
    function: { name: b.name, arguments: JSON.stringify(b.input) }
  }));

  return {
    message: { content: textContent?.text || '', role: 'assistant' },
    toolCalls,
    usage: { total_tokens: (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0) },
    finishReason: response.stop_reason
  };
}

function extractDelta(chunk) {
  // OpenAI delta
  if (chunk.choices?.[0]?.delta?.content) return chunk.choices[0].delta.content;
  // Anthropic delta
  if (chunk.type === 'content_block_delta' && chunk.delta?.text) return chunk.delta.text;
  return null;
}

function getAvailableModels() {
  const models = [];
  if (process.env.OPENAI_API_KEY) {
    models.push(
      { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', tier: 'premium' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai', tier: 'standard' },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'openai', tier: 'basic' }
    );
  }
  if (process.env.ANTHROPIC_API_KEY) {
    models.push(
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'anthropic', tier: 'premium' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', provider: 'anthropic', tier: 'standard' }
    );
  }
  return models;
}

module.exports = { chat, extractDelta, getAvailableModels };
