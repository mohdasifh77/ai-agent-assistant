import React, { useEffect, useState } from 'react';
import { Brain, Trash2, Plus, Filter, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../store/useStore';
import api from '../services/api';
import clsx from 'clsx';

export default function MemoryPage() {
  const { memories, loadMemories, deleteMemory } = useStore();
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ content: '', memory_type: 'fact', importance: 5 });

  useEffect(() => { loadMemories(); }, []);

  const filtered = filter === 'all' ? memories : memories.filter(m => m.memory_type === filter);

  const typeColors = {
    fact: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    preference: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    context: 'bg-green-500/20 text-green-300 border-green-500/30',
    skill: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
  };

  async function handleAdd() {
    await api.post('/memory', form);
    await loadMemories();
    setAdding(false);
    setForm({ content: '', memory_type: 'fact', importance: 5 });
  }

  return (
    <div className="flex flex-col h-full bg-gray-950 p-6 overflow-y-auto">
      <div className="max-w-3xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Brain size={24} className="text-brand-400" />
            <div>
              <h1 className="text-xl font-bold text-white">Agent Memory</h1>
              <p className="text-gray-500 text-sm">{memories.length} stored memories</p>
            </div>
          </div>
          <button onClick={() => setAdding(!adding)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={15} /> Add Memory
          </button>
        </div>

        {/* Add form */}
        <AnimatePresence>
          {adding && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass rounded-xl p-4 mb-4"
            >
              <textarea
                value={form.content}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder="What should I remember?"
                className="w-full input-field text-sm mb-3 h-20 resize-none"
              />
              <div className="flex gap-3">
                <select value={form.memory_type} onChange={e => setForm(f => ({ ...f, memory_type: e.target.value }))}
                  className="input-field text-sm flex-1">
                  <option value="fact">Fact</option>
                  <option value="preference">Preference</option>
                  <option value="context">Context</option>
                  <option value="skill">Skill</option>
                </select>
                <select value={form.importance} onChange={e => setForm(f => ({ ...f, importance: parseInt(e.target.value) }))}
                  className="input-field text-sm">
                  {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>Importance {n}</option>)}
                </select>
                <button onClick={handleAdd} className="btn-primary text-sm">Save</button>
                <button onClick={() => setAdding(false)} className="btn-ghost text-sm">Cancel</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter */}
        <div className="flex gap-2 mb-4">
          {['all','fact','preference','context','skill'].map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className={clsx('px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all',
                filter === t ? 'bg-brand-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white')}>
              {t}
            </button>
          ))}
        </div>

        {/* Memory cards */}
        <div className="space-y-3">
          <AnimatePresence>
            {filtered.map(mem => (
              <motion.div key={mem.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="glass rounded-xl p-4 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-gray-200 text-sm mb-2">{mem.content}</p>
                    <div className="flex items-center gap-2">
                      <span className={clsx('tool-badge border', typeColors[mem.memory_type])}>{mem.memory_type}</span>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Star size={11} className="text-yellow-500" />
                        {mem.importance}/10
                      </div>
                      <span className="text-xs text-gray-600">{new Date(mem.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <button onClick={() => deleteMemory(mem.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 hover:text-red-400 text-gray-600 transition-all rounded-lg hover:bg-red-400/10">
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-600">
              <Brain size={40} className="mx-auto mb-3 opacity-30" />
              <p>No memories yet. Start chatting to build memory!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
