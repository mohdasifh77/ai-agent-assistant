// Calculator Tool
const { create, all } = require('mathjs');
const math = create(all);

const calculatorTool = {
  name: 'calculator',
  async execute({ expression }) {
    try {
      const result = math.evaluate(expression);
      return {
        expression,
        result: typeof result === 'object' ? result.toString() : result,
        type: typeof result
      };
    } catch (error) {
      return { error: `Calculation error: ${error.message}`, expression };
    }
  }
};

module.exports = calculatorTool;
