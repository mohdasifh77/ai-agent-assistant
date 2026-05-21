// toolRoutes.js
const express = require('express');
const router = express.Router();
const toolRegistry = require('../tools/toolRegistry');

router.get('/', (req, res) => {
  const tools = toolRegistry.getAll().map(t => ({
    name: t.function.name,
    description: t.function.description,
    parameters: t.function.parameters
  }));
  res.json({ tools });
});

router.post('/execute', async (req, res) => {
  const { tool_name, input } = req.body;
  const tool = toolRegistry.get(tool_name);
  if (!tool) return res.status(404).json({ error: `Tool '${tool_name}' not found` });
  try {
    const result = await tool.execute(input || {});
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
