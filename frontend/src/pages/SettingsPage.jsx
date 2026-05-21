import React, { useEffect, useState } from 'react';
import { Settings, Server, Bot, Activity, Key, CheckCircle, XCircle } from 'lucide-react';
import api from '../services/api';
import useStore from '../store/useStore';
import clsx from 'clsx';

export default function SettingsPage() {
  const [health, setHealth] = useState(null);
  const { stats, loadStats, availableModels, selectedModel, setModel } = useStore();

  useEffect(() => {
    api.get('/health').then(({ data }) => setHealth(data));
    loadStats();
  }, []);

  const StatusIcon = ({ ok }) => ok
    ? <CheckCircle size={16} className="text-green-400" />
    : <XCircle size={16} className="text-red-400" />;

  return (
    <div className="flex flex-col h-full bg-gray-950 p-6 overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-3 mb-6">
          <Settings size={24} className="text-brand-400" />
          <h1 className="text-xl font-bold text-white">Settings</h1>
        </div>

        {/* System Health */}
        <div className="glass rounded-xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Server size={18} className="text-brand-400" />
            <h2 className="font-semibold text-white">System Status</h2>
            {health && <span className={clsx('ml-auto text-xs px-2 py-1 rounded-full', health.status === 'healthy' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400')}>{health.status}</span>}
          </div>
          {health && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">OpenAI API</span>
                <div className="flex items-center gap-2">
                  <StatusIcon ok={health.models?.openai} />
                  <span className={clsx('text-xs', health.models?.openai ? 'text-green-400' : 'text-gray-500')}>
                    {health.models?.openai ? 'Connected' : 'Not configured'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Anthropic API</span>
                <div className="flex items-center gap-2">
                  <StatusIcon ok={health.models?.anthropic} />
                  <span className={clsx('text-xs', health.models?.anthropic ? 'text-green-400' : 'text-gray-500')}>
                    {health.models?.anthropic ? 'Connected' : 'Not configured'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Backend version</span>
                <span className="text-xs text-gray-400">{health.version}</span>
              </div>
            </div>
          )}
        </div>

        {/* Model selection */}
        <div className="glass rounded-xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Bot size={18} className="text-brand-400" />
            <h2 className="font-semibold text-white">Default Model</h2>
          </div>
          <div className="grid gap-2">
            {availableModels.map(m => (
              <button
                key={m.id}
                onClick={() => setModel(m.id)}
                className={clsx(
                  'flex items-center justify-between p-3 rounded-lg border transition-all text-left',
                  selectedModel === m.id
                    ? 'bg-brand-600/20 border-brand-600/50 text-white'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600'
                )}
              >
                <div>
                  <p className="font-medium text-sm">{m.name}</p>
                  <p className="text-xs opacity-60">{m.provider} · {m.tier}</p>
                </div>
                {selectedModel === m.id && <CheckCircle size={16} className="text-brand-400" />}
              </button>
            ))}
            {availableModels.length === 0 && (
              <div className="text-center py-4 text-gray-500 text-sm">
                No models available. Add API keys to .env file.
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="glass rounded-xl p-5 mb-4">
            <div className="flex items-center gap-2 mb-4">
              <Activity size={18} className="text-brand-400" />
              <h2 className="font-semibold text-white">Usage Statistics</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total Conversations', value: stats.conversations },
                { label: 'Total Messages', value: stats.messages },
                { label: 'Memories Stored', value: stats.memories },
                { label: 'Tool Executions', value: stats.toolExecutions },
                { label: 'Total Tokens Used', value: (stats.totalTokens || 0).toLocaleString() }
              ].map(s => (
                <div key={s.label} className="bg-gray-900 rounded-lg p-3">
                  <p className="text-brand-400 font-bold text-lg">{s.value}</p>
                  <p className="text-gray-500 text-xs">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* API Key instructions */}
        <div className="glass rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Key size={18} className="text-brand-400" />
            <h2 className="font-semibold text-white">API Configuration</h2>
          </div>
          <div className="space-y-3 text-sm text-gray-400">
            <p>Add your API keys to the <code className="bg-gray-800 px-1.5 py-0.5 rounded text-brand-300">.env</code> file in the project root:</p>
            <pre className="bg-gray-900 rounded-lg p-3 text-xs text-green-300 border border-gray-700 overflow-x-auto">
{`# Get from: platform.openai.com
OPENAI_API_KEY=sk-...

# Get from: console.anthropic.com
ANTHROPIC_API_KEY=sk-ant-...`}
            </pre>
            <p>Restart the backend after updating the .env file.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
