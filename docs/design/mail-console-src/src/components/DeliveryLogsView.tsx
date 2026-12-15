import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Paperclip, RotateCw, Search } from 'lucide-react';
import type { DeliveryLogEntry, MailPriority } from '../types/mail';

interface DeliveryLogsViewProps {
  logs: DeliveryLogEntry[];
  onRetrySuccess: (updated: DeliveryLogEntry) => void;
}

export const DeliveryLogsView: React.FC<DeliveryLogsViewProps> = ({ logs, onRetrySuccess }) => {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | MailPriority>('All');
  const [selectedId, setSelectedId] = useState<string>(logs[0]?.id || '');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (priorityFilter !== 'All' && entry.priority !== priorityFilter) return false;
      if (!q) return true;
      return [
        entry.subject,
        entry.maskedFrom,
        entry.messageId,
        entry.apiKeyName,
        ...entry.to,
        ...entry.cc,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [logs, search, priorityFilter]);

  const selectedLog = filteredLogs.find((l) => l.id === selectedId) || filteredLogs[0];

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await fetch(`/api/v1/logs/${id}/retry`, { method: 'POST' });
      if (res.ok) {
        const updated = (await res.json()) as DeliveryLogEntry;
        onRetrySuccess(updated);
      }
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Delivery Logs &amp; Audit Trail</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect every dispatched message, masked header, SMTP latency, and retry attempt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipient, subject, or Message-ID"
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['All', 'Critical', 'High', 'Normal', 'Low'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  priorityFilter === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No delivery records match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Subject &amp; Masked From</th>
                    <th className="py-2.5 px-4">Priority</th>
                    <th className="py-2.5 px-4 text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((entry) => {
                    const active = entry.id === selectedLog?.id;
                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedId(entry.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              entry.status === 'Delivered'
                                ? 'text-emerald-700'
                                : entry.status === 'Failed'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {entry.status === 'Delivered' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : entry.status === 'Failed' ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {entry.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 max-w-xs">
                          <div className="font-medium text-slate-900 truncate">{entry.subject}</div>
                          <div className="text-slate-500 font-mono truncate mt-0.5">
                            {entry.maskedFrom} → {entry.to[0]}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span
                            className={
                              entry.priority === 'Critical' || entry.priority === 'High'
                                ? 'text-red-700 font-semibold'
                                : 'text-slate-600'
                            }
                          >
                            {entry.priority}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {entry.latencyMs}ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Detail Inspector */}
        {selectedLog && (
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                  {selectedLog.subject}
                </h3>
                <div className="text-xs text-slate-500 mt-1 font-mono truncate">
                  {selectedLog.messageId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRetry(selectedLog.id)}
                disabled={retryingId === selectedLog.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg shrink-0 cursor-pointer"
              >
                <RotateCw className={`w-3.5 h-3.5 ${retryingId === selectedLog.id ? 'animate-spin' : ''}`} />
                Retry
              </button>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600">
              <div>
                <span className="text-slate-400">Client Key:</span>{' '}
                <span className="font-medium text-slate-800">{selectedLog.apiKeyName}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="tabular-nums">Attempts: {selectedLog.attemptCount}</span>
              </div>
              <div>
                <span className="text-slate-400">Timestamp:</span>{' '}
                <span className="font-mono tabular-nums">
                  {new Date(selectedLog.timestamp).toLocaleString()}
                </span>
              </div>
              {selectedLog.attachments.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                  {selectedLog.attachments.map((a, idx) => (
                    <span key={idx} className="font-mono text-slate-700">
                      {a.fileName}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-1.5">RFC-5322 MIME Headers</div>
              <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed">
                {selectedLog.mimeHeaders}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
