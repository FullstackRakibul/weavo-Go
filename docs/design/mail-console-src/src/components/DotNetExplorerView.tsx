import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, Folder } from 'lucide-react';
import { DOTNET_PROJECT_FILES } from '../data/dotnetProjectFiles';

interface DotNetExplorerViewProps {
  onDownloadZip: () => void;
  isDownloading: boolean;
}

export const DotNetExplorerView: React.FC<DotNetExplorerViewProps> = ({
  onDownloadZip,
  isDownloading,
}) => {
  const [selectedPath, setSelectedPath] = useState<string>(
    'Services/MailKitSmtpSender.cs',
  );
  const [copied, setCopied] = useState(false);

  const activeFile =
    DOTNET_PROJECT_FILES.find((f) => f.path === selectedPath) || DOTNET_PROJECT_FILES[0];

  const folders = Array.from(new Set(DOTNET_PROJECT_FILES.map((f) => f.folder)));

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            .NET 8 ASP.NET Core Solution &amp; Worker Migration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete production C# codebase using MailKit, Channel&lt;T&gt; async queuing, sender
            masking, and your migrated hameemWorkerService client.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {isDownloading ? 'Packaging ZIP...' : 'Download .NET Solution (.zip)'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Solution Tree */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="text-xs font-semibold text-slate-700 border-b border-slate-100 pb-2.5">
            MailRelay.Api (.NET 8)
          </div>
          <div className="space-y-3">
            {folders.map((folder) => {
              const files = DOTNET_PROJECT_FILES.filter((f) => f.folder === folder);
              return (
                <div key={folder} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 px-2">
                    <Folder className="w-3.5 h-3.5 text-slate-400" />
                    <span>{folder}</span>
                  </div>
                  <div className="space-y-0.5">
                    {files.map((file) => {
                      const isActive = file.path === activeFile.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs font-mono rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 text-blue-700 font-medium'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{file.path.split('/').pop()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-slate-900 truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{activeFile.summary}</div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy File'}
            </button>
          </div>

          <pre className="p-5 bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto max-h-[640px]">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
