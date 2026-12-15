import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Code2,
  Download,
  FileCode2,
  KeyRound,
  LayoutTemplate,
  Mail,
  Menu,
  Send,
  Shield,
  X,
} from 'lucide-react';
import { WorkbenchView } from './components/WorkbenchView';
import { MaskingProfilesView } from './components/MaskingProfilesView';
import { TemplatesView } from './components/TemplatesView';
import { DeliveryLogsView } from './components/DeliveryLogsView';
import { ApiKeysView } from './components/ApiKeysView';
import { DotNetExplorerView } from './components/DotNetExplorerView';
import { downloadDotNetSolutionZip } from './utils/zipExport';
import type {
  ApiKeyEntry,
  DeliveryLogEntry,
  MailTemplate,
  MaskingProfile,
} from './types/mail';

type NavSection = 'workbench' | 'profiles' | 'templates' | 'logs' | 'keys' | 'dotnet';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Send }[] = [
  { id: 'workbench', label: 'API Workbench', icon: Send },
  { id: 'profiles', label: 'Masking Profiles', icon: Shield },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'logs', label: 'Delivery Logs', icon: Activity },
  { id: 'keys', label: 'API Keys', icon: KeyRound },
  { id: 'dotnet', label: '.NET 8 Codebase', icon: Code2 },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('workbench');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [profiles, setProfiles] = useState<MaskingProfile[]>([]);
  const [templates, setTemplates] = useState<MailTemplate[]>([]);
  const [logs, setLogs] = useState<DeliveryLogEntry[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [preselectedTemplateId, setPreselectedTemplateId] = useState<string | null>(null);
  const [preselectedProfileId, setPreselectedProfileId] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [profRes, tplRes, logsRes, keysRes] = await Promise.all([
        fetch('/api/v1/profiles'),
        fetch('/api/v1/templates'),
        fetch('/api/v1/logs'),
        fetch('/api/v1/keys'),
      ]);

      if (!profRes.ok || !tplRes.ok || !logsRes.ok || !keysRes.ok) {
        throw new Error('Failed to load MailRelay workspace configuration.');
      }

      const [profData, tplData, logsData, keysData] = await Promise.all([
        profRes.json(),
        tplRes.json(),
        logsRes.json(),
        keysRes.json(),
      ]);

      setProfiles(profData);
      setTemplates(tplData);
      setLogs(logsData);
      setApiKeys(keysData);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to MailRelay API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleDownloadSolution = async () => {
    setIsDownloadingZip(true);
    try {
      await downloadDotNetSolutionZip();
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleDispatched = (entry: DeliveryLogEntry) => {
    setLogs((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
    // Refresh key request counters cleanly
    fetch('/api/v1/keys')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setApiKeys(data);
      })
      .catch(() => {});
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'API Workbench';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-15 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-sm tracking-tight text-slate-900 whitespace-nowrap">
            MailRelay .NET
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'logs' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {logs.length}
                  </span>
                )}
                {item.id === 'profiles' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {profiles.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 text-xs text-slate-500">
          <div className="font-medium text-slate-700 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Target Stack</span>
          </div>
          <div className="flex justify-between">
            <span>Runtime</span>
            <span className="font-mono text-slate-800">.NET 8 / MailKit</span>
          </div>
          <div className="flex justify-between">
            <span>Queue</span>
            <span className="font-mono text-slate-800">Channel&lt;T&gt;</span>
          </div>
          <div className="flex justify-between">
            <span>Masking</span>
            <span className="font-mono text-slate-800">RFC-5322 From</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="font-display font-bold text-sm text-slate-900">MailRelay .NET</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb Left + 1 Primary Action Right */}
        <header className="h-15 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                MailRelay Studio
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNavLabel}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSolution}
            disabled={isDownloadingZip}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloadingZip ? 'Packaging...' : 'Download .NET Solution'}</span>
          </button>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="h-12 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
                <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
              </div>
            </div>
          ) : loadError ? (
            <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-red-700 space-y-3">
              <div>{loadError}</div>
              <button
                type="button"
                onClick={fetchAllData}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeSection === 'workbench' && (
                <WorkbenchView
                  profiles={profiles}
                  templates={templates}
                  apiKeys={apiKeys}
                  preselectedTemplateId={preselectedTemplateId}
                  preselectedProfileId={preselectedProfileId}
                  onDispatched={handleDispatched}
                />
              )}

              {activeSection === 'profiles' && (
                <MaskingProfilesView
                  profiles={profiles}
                  onProfileCreated={(p) => setProfiles((prev) => [p, ...prev])}
                  onProfileDeleted={(id) => setProfiles((prev) => prev.filter((p) => p.id !== id))}
                  onUseInWorkbench={(profileId) => {
                    setPreselectedProfileId(profileId);
                    setActiveSection('workbench');
                  }}
                />
              )}

              {activeSection === 'templates' && (
                <TemplatesView
                  templates={templates}
                  onLoadTemplateInWorkbench={(tplId) => {
                    setPreselectedTemplateId(tplId);
                    setActiveSection('workbench');
                  }}
                />
              )}

              {activeSection === 'logs' && (
                <DeliveryLogsView
                  logs={logs}
                  onRetrySuccess={(updated) =>
                    setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
                  }
                />
              )}

              {activeSection === 'keys' && (
                <ApiKeysView
                  apiKeys={apiKeys}
                  onKeyCreated={(key) => setApiKeys((prev) => [key, ...prev])}
                  onKeyRevoked={(id) => setApiKeys((prev) => prev.filter((k) => k.id !== id))}
                />
              )}

              {activeSection === 'dotnet' && (
                <DotNetExplorerView
                  onDownloadZip={handleDownloadSolution}
                  isDownloading={isDownloadingZip}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
