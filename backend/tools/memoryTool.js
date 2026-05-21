const { v4: uuidv4 } = require('uuid');
const { saveMemory, getMemories } = require('../memory/database');

const saveMemoryTool = {
  name: 'save_memory',
  async execute({ content, memory_type, importance = 5 }) {
    try {
      const id = uuidv4();
      saveMemory({ id, memoryType: memory_type, content, importance, tags: [memory_type] });
      return { success: true, id, message: `Memory saved: "${content.slice(0, 50)}..."` };
    } catch (error) {
      return { error: error.message };
    }
  }
};

const getMemoriesTool = {
  name: 'get_memories',
  async execute({ memory_type = 'all' }) {
    try {
      const type = memory_type === 'all' ? null : memory_type;
      const memories = getMemories(type, 20);
      return { memories, count: memories.length };
    } catch (error) {
      return { error: error.message };
    }
  }
};

module.exports = { saveMemoryTool, getMemoriesTool };
