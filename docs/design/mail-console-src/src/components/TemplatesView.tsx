import React, { useState } from 'react';
import { ArrowUpRight, Code2, Eye } from 'lucide-react';
import type { MailTemplate } from '../types/mail';

interface TemplatesViewProps {
  templates: MailTemplate[];
  onLoadTemplateInWorkbench: (templateId: string) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  onLoadTemplateInWorkbench,
}) => {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id || '');
  const [showSource, setShowSource] = useState<boolean>(false);

  const selected = templates.find((t) => t.id === selectedId) || templates[0];

  const renderSampleHtml = (tpl: MailTemplate): string => {
    const vars: Record<string, string> = {};
    for (const v of tpl.variables) {
      vars[v.key] = v.defaultValue;
    }
    return tpl.htmlTemplate.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left List */}
      <div className="lg:col-span-4 space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Notification Templates</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pre-built responsive HTML templates for Important Mail, Compliance, and OTP flows.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {templates.map((tpl) => {
            const active = tpl.id === selected?.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedId(tpl.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${active ? 'text-blue-700' : 'text-slate-900'}`}>
                    {tpl.name}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {tpl.category} · {tpl.defaultPriority} Priority · {tpl.variables.length} variables
                </div>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">{tpl.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Preview */}
      {selected && (
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{selected.name}</h3>
              <div className="text-xs text-slate-500 font-mono mt-0.5">
                templateId: {selected.id}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setShowSource(false)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    !showSource ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Rendered
                </button>
                <button
                  type="button"
                  onClick={() => setShowSource(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    showSource ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  HTML Source
                </button>
              </div>

              <button
                type="button"
                onClick={() => onLoadTemplateInWorkbench(selected.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Use in Workbench</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              <span>
                <strong className="text-slate-800">Variables:</strong>{' '}
                {selected.variables.map((v) => `{{${v.key}}}`).join(', ')}
              </span>
            </div>

            {showSource ? (
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                {selected.htmlTemplate}
              </pre>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 overflow-x-auto">
                <div dangerouslySetInnerHTML={{ __html: renderSampleHtml(selected) }} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
