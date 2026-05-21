import React, { useEffect, useState } from 'react';
import { Wrench, Play, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import clsx from 'clsx';

const TOOL_EXAMPLES = {
  web_search: { query: 'latest developments in artificial intelligence 2024' },
  calculator: { expression: 'sqrt(144) + PI * 5^2' },
  code_runner: { code: 'import statistics\ndata = [23, 45, 12, 67, 34, 89, 56]\nprint(f"Mean: {statistics.mean(data):.2f}")\nprint(f"Median: {statistics.median(data)}")\nprint(f"Stdev: {statistics.stdev(data):.2f}")' },
  get_weather: { location: 'London, UK' },
  get_datetime: { timezone: 'Asia/Kolkata', format: 'human' },
  analyze_text: { text: 'This is a fantastic and wonderful AI agent platform. I love using it every day!', analysis_type: 'full' },
  json_processor: { data: '{"name":"Agent","version":"1.0","features":["memory","tools","streaming"]}', operation: 'format' },
  get_memories: { memory_type: 'all' }
};

export default function ToolsPage() {
  const [tools, setTools] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [inputs, setInputs] = useState({});
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState({});

  useEffect(() => {
    api.get('/tools').then(({ data }) => {
      setTools(data.tools);
      const initial = {};
      data.tools.forEach(t => {
        initial[t.name] = JSON.stringify(TOOL_EXAMPLES[t.name] || {}, null, 2);
      });
      setInputs(initial);
    });
  }, []);

  async function executeTool(name) {
    setLoading(l => ({ ...l, [name]: true }));
    try {
      const input = JSON.parse(inputs[name] || '{}');
      const { data } = await api.post('/tools/execute', { tool_name: name, input });
      setResults(r => ({ ...r, [name]: { data: data.result, error: null, time: new Date().toLocaleTimeString() } }));
    } catch (err) {
      setResults(r => ({ ...r, [name]: { data: null, error: err.response?.data?.error || err.message, time: new Date().toLocaleTimeString() } }));
    } finally {
      setLoading(l => ({ ...l, [name]: false }));
    }
  }

  const toolIcons = { web_search: '🔍', calculator: '🧮', code_runner: '💻', get_weather: '🌤️', get_datetime: '⏰', analyze_text: '📊', json_processor: '📋', save_memory: '💾', get_memories: '🧠' };

  return (
    <div className="flex flex-col h-full bg-gray-950 p-6 overflow-y-auto">
      <div className="max-w-3xl mx-auto w-full">
        <div className="flex items-center gap-3 mb-6">
          <Wrench size={24} className="text-brand-400" />
          <div>
            <h1 className="text-xl font-bold text-white">Tool Playground</h1>
            <p className="text-gray-500 text-sm">Test agent tools directly</p>
          </div>
        </div>

        <div className="space-y-3">
          {tools.map(tool => (
            <motion.div key={tool.name} className="glass rounded-xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === tool.name ? null : tool.name)}
                className="w-full flex items-center gap-3 p-4 text-left hover:bg-white/5 transition-all"
              >
                <span className="text-xl">{toolIcons[tool.name] || '🔧'}</span>
                <div className="flex-1">
                  <p className="font-medium text-white text-sm">{tool.name}</p>
                  <p className="text-gray-500 text-xs">{tool.description}</p>
                </div>
                {expanded === tool.name ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </button>

              <AnimatePresence>
                {expanded === tool.name && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    exit={{ height: 0 }}
                    className="overflow-hidden border-t border-gray-800"
                  >
                    <div className="p-4 space-y-3">
                      <div>
                        <label className="text-xs text-gray-500 font-medium block mb-1">Input JSON</label>
                        <textarea
                          value={inputs[tool.name] || '{}'}
                          onChange={e => setInputs(i => ({ ...i, [tool.name]: e.target.value }))}
                          className="w-full input-field font-mono text-xs h-28 resize-none"
                        />
                      </div>
                      <button
                        onClick={() => executeTool(tool.name)}
                        disabled={loading[tool.name]}
                        className="btn-primary text-sm flex items-center gap-2"
                      >
                        <Play size={14} />
                        {loading[tool.name] ? 'Running...' : 'Execute Tool'}
                      </button>

                      {results[tool.name] && (
                        <div>
                          <label className="text-xs text-gray-500 font-medium block mb-1">
                            Result — {results[tool.name].time}
                          </label>
                          <pre className={clsx(
                            'text-xs p-3 rounded-lg overflow-x-auto max-h-48',
                            results[tool.name].error ? 'bg-red-900/20 text-red-300 border border-red-800/30' : 'bg-gray-900 text-green-300 border border-gray-700'
                          )}>
                            {results[tool.name].error
                              ? results[tool.name].error
                              : JSON.stringify(results[tool.name].data, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
