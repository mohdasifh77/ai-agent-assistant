// memoryRoutes.js
const express = require('express');
const router = express.Router();
const { getMemories, saveMemory, deleteMemory } = require('../memory/database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const { type } = req.query;
  const memories = getMemories(type || null, 50);
  res.json({ memories });
});

router.post('/', (req, res) => {
  const { content, memory_type, importance } = req.body;
  if (!content || !memory_type) return res.status(400).json({ error: 'content and memory_type required' });
  const id = uuidv4();
  saveMemory({ id, memoryType: memory_type, content, importance: importance || 5 });
  res.json({ success: true, id });
});

router.delete('/:id', (req, res) => {
  deleteMemory(req.params.id);
  res.json({ success: true });
});

module.exports = router;
