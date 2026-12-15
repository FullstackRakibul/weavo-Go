import React, { useState } from 'react';
import { Check, Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import type { ApiKeyEntry } from '../types/mail';

interface ApiKeysViewProps {
  apiKeys: ApiKeyEntry[];
  onKeyCreated: (key: ApiKeyEntry) => void;
  onKeyRevoked: (id: string) => void;
}

export const ApiKeysView: React.FC<ApiKeysViewProps> = ({
  apiKeys,
  onKeyCreated,
  onKeyRevoked,
}) => {
  const [name, setName] = useState('');
  const [serviceOwner, setServiceOwner] = useState('');
  const [allowImportant, setAllowImportant] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const scopes = allowImportant
      ? ['mail:send', 'mail:important', 'templates:read']
      : ['mail:send', 'templates:read'];

    const res = await fetch('/api/v1/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, serviceOwner, scopes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not issue API key.');
      return;
    }
    onKeyCreated(data);
    setName('');
    setServiceOwner('');
  };

  const handleRevoke = async (id: string) => {
    const res = await fetch(`/api/v1/keys/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onKeyRevoked(id);
    }
  };

  const handleCopy = async (entry: ApiKeyEntry) => {
    await navigator.clipboard.writeText(entry.fullKey);
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Developer Team API Keys</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Issue scoped <span className="font-mono text-slate-700">X-Api-Key</span> credentials for
          internal .NET microservices, worker services, and CI/CD pipelines.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-700 mb-1">Service / App Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Payroll Notification Worker"
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium text-slate-700 mb-1">Owning Team</label>
          <input
            type="text"
            required
            value={serviceOwner}
            onChange={(e) => setServiceOwner(e.target.value)}
            placeholder="e.g. ERP Engineering"
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 pb-2 cursor-pointer">
          <input
            type="checkbox"
            checked={allowImportant}
            onChange={(e) => setAllowImportant(e.target.checked)}
            className="rounded border-slate-300 text-blue-600"
          />
          <span>Allow Important / Critical Priority</span>
        </label>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Issue API Key
        </button>
        {error && <div className="w-full text-xs text-red-600">{error}</div>}
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
              <th className="py-3 px-4">Service Name</th>
              <th className="py-3 px-4">API Key (X-Api-Key)</th>
              <th className="py-3 px-4">Scopes</th>
              <th className="py-3 px-4 text-right">Requests</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {apiKeys.map((k) => (
              <tr key={k.id} className="hover:bg-slate-50">
                <td className="py-3 px-4">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    {k.name}
                  </div>
                  <div className="text-slate-500 mt-0.5">{k.serviceOwner}</div>
                </td>
                <td className="py-3 px-4 font-mono text-slate-700">
                  {k.fullKey.slice(0, 14)}••••••{k.fullKey.slice(-4)}
                </td>
                <td className="py-3 px-4 text-slate-600">{k.scopes.join(' · ')}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                  {k.requestCount}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(k)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
                    >
                      {copiedId === k.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === k.id ? 'Copied' : 'Copy'}
                    </button>
                    {apiKeys.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(k.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                        aria-label={`Revoke ${k.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
