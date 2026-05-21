// jsonTool.js
const jsonTool = {
  name: 'json_processor',
  async execute({ data, operation }) {
    try {
      switch (operation) {
        case 'parse':
        case 'validate': {
          const parsed = JSON.parse(data);
          return { valid: true, parsed, keys: Object.keys(parsed), type: Array.isArray(parsed) ? 'array' : typeof parsed };
        }
        case 'format': {
          const parsed = JSON.parse(data);
          return { formatted: JSON.stringify(parsed, null, 2) };
        }
        case 'minify': {
          const parsed = JSON.parse(data);
          return { minified: JSON.stringify(parsed) };
        }
        default:
          return { error: `Unknown operation: ${operation}` };
      }
    } catch (error) {
      return { valid: false, error: `JSON error: ${error.message}` };
    }
  }
};

module.exports = jsonTool;
