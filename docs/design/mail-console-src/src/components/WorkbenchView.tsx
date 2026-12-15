import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  Check,
  Code2,
  Copy,
  Eye,
  FileJson2,
  FileText,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  ApiKeyEntry,
  DeliveryLogEntry,
  MailAttachmentInput,
  MailCategory,
  MailPriority,
  MailSendRequest,
  MailTemplate,
  MaskingProfile,
} from '../types/mail';

interface WorkbenchViewProps {
  profiles: MaskingProfile[];
  templates: MailTemplate[];
  apiKeys: ApiKeyEntry[];
  preselectedTemplateId?: string | null;
  preselectedProfileId?: string | null;
  onDispatched: (entry: DeliveryLogEntry) => void;
}

type RequestInputMode = 'json' | 'visual';
type InspectorTab = 'response' | 'preview' | 'mime' | 'code';
type ComposeMode = 'template' | 'custom';
type CodeLanguage = 'csharp' | 'curl' | 'fetch' | 'python';

export const WorkbenchView: React.FC<WorkbenchViewProps> = ({
  profiles,
  templates,
  apiKeys,
  preselectedTemplateId,
  preselectedProfileId,
  onDispatched,
}) => {
  const defaultProfile = profiles.find((p) => p.isDefault) || profiles[0];

  const [requestInputMode, setRequestInputMode] = useState<RequestInputMode>('json');
  const [selectedApiKey, setSelectedApiKey] = useState<string>(apiKeys[0]?.fullKey || '');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(defaultProfile?.id || '');
  const [fromDisplayName, setFromDisplayName] = useState<string>(
    defaultProfile?.displayName || 'System Notifications',
  );
  const [fromMaskedAddress, setFromMaskedAddress] = useState<string>(
    defaultProfile?.maskedAddress || 'noreply@hameemgroup.com',
  );
  const [replyTo, setReplyTo] = useState<string>(
    defaultProfile?.replyTo || 'helpdesk@hameemgroup.com',
  );

  const [priority, setPriority] = useState<MailPriority>('High');
  const [category, setCategory] = useState<MailCategory>('Important');

  const [toInput, setToInput] = useState<string>('rakibul.it@hameemgroup.com');
  const [ccInput, setCcInput] = useState<string>('hameem.helpdesk@hameemgroup.com');
  const [bccInput, setBccInput] = useState<string>('');

  const [composeMode, setComposeMode] = useState<ComposeMode>('custom');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    preselectedTemplateId || templates[0]?.id || '',
  );
  const [templateVars, setTemplateVars] = useState<Record<string, string>>({});

  const [customSubject, setCustomSubject] = useState<string>(
    'Important Notice — Production Release & Security Verification',
  );
  const [customBody, setCustomBody] = useState<string>(
    '<h2>System Notification</h2>\n<p>This message was sent via the <strong>MailRelay JSON API</strong> using the masked sender <code>noreply@hameemgroup.com</code>.</p>',
  );
  const [isHtml, setIsHtml] = useState<boolean>(true);
  const [queueAsync, setQueueAsync] = useState<boolean>(true);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [attachments, setAttachments] = useState<MailAttachmentInput[]>([
    {
      fileName: 'test_attachment.txt',
      contentType: 'text/plain',
      sizeBytes: 312,
    },
  ]);

  const [rawJsonText, setRawJsonText] = useState<string>('');
  const [jsonSyntaxError, setJsonSyntaxError] = useState<string | null>(null);

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('response');
  const [codeLang, setCodeLang] = useState<CodeLanguage>('csharp');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastHttpResponse, setLastHttpResponse] = useState<{
    statusCode: number;
    latencyMs: number;
    body: unknown;
    delivery?: DeliveryLogEntry;
  } | null>(null);

  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedEndpoint, setCopiedEndpoint] = useState<boolean>(false);

  const endpointUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/mail/send`
      : '/api/v1/mail/send';

  useEffect(() => {
    if (!selectedApiKey && apiKeys.length > 0) {
      setSelectedApiKey(apiKeys[0].fullKey);
    }
  }, [apiKeys, selectedApiKey]);

  useEffect(() => {
    if (preselectedTemplateId) {
      setComposeMode('template');
      setSelectedTemplateId(preselectedTemplateId);
    }
  }, [preselectedTemplateId]);

  const handleProfileChange = (profileId: string) => {
    setSelectedProfileId(profileId);
    const found = profiles.find((p) => p.id === profileId);
    if (found) {
      setFromDisplayName(found.displayName);
      setFromMaskedAddress(found.maskedAddress);
      setReplyTo(found.replyTo);
      setPriority(found.defaultPriority);
      setCategory(found.category);
    }
  };

  useEffect(() => {
    if (preselectedProfileId) {
      handleProfileChange(preselectedProfileId);
    }
  }, [preselectedProfileId]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0],
    [templates, selectedTemplateId],
  );

  useEffect(() => {
    if (!activeTemplate) return;
    const defaults: Record<string, string> = {};
    for (const v of activeTemplate.variables) {
      defaults[v.key] = v.defaultValue;
    }
    setTemplateVars(defaults);
  }, [activeTemplate]);

  const parseEmails = (raw: string): string[] =>
    raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const visualPayload = useMemo<MailSendRequest>(() => {
    const ccList = parseEmails(ccInput);
    const bccList = parseEmails(bccInput);

    return {
      ...(selectedProfileId ? { profileId: selectedProfileId } : {}),
      fromDisplayName,
      fromMaskedAddress,
      ...(replyTo ? { replyTo } : {}),
      to: parseEmails(toInput),
      ...(ccList.length > 0 ? { cc: ccList } : {}),
      ...(bccList.length > 0 ? { bcc: bccList } : {}),
      ...(composeMode === 'template' && activeTemplate
        ? {
            templateId: activeTemplate.id,
            templateVariables: templateVars,
            subject: '',
            isHtml: true,
          }
        : {
            subject: customSubject,
            body: customBody,
            isHtml,
          }),
      priority,
      category,
      queueAsync,
      ...(idempotencyKey.trim() ? { idempotencyKey: idempotencyKey.trim() } : {}),
      ...(attachments.length > 0 ? { attachments } : {}),
    };
  }, [
    selectedProfileId,
    fromDisplayName,
    fromMaskedAddress,
    replyTo,
    toInput,
    ccInput,
    bccInput,
    composeMode,
    activeTemplate,
    templateVars,
    customSubject,
    customBody,
    isHtml,
    priority,
    category,
    queueAsync,
    idempotencyKey,
    attachments,
  ]);

  // Keep raw JSON initialized and synced whenever Visual Builder changes
  useEffect(() => {
    if (requestInputMode === 'visual' || !rawJsonText) {
      const cleanPayload = { ...visualPayload };
      if (!cleanPayload.subject && cleanPayload.templateId) {
        delete (cleanPayload as Partial<MailSendRequest>).subject;
      }
      setRawJsonText(JSON.stringify(cleanPayload, null, 2));
      setJsonSyntaxError(null);
    }
  }, [visualPayload, requestInputMode]);

  const parsedJsonPayload = useMemo<Partial<MailSendRequest>>(() => {
    if (requestInputMode === 'visual') return visualPayload;
    try {
      const parsed = JSON.parse(rawJsonText);
      return parsed && typeof parsed === 'object' ? parsed : visualPayload;
    } catch {
      return visualPayload;
    }
  }, [requestInputMode, rawJsonText, visualPayload]);

  const activeProfile = useMemo(() => {
    const pid = parsedJsonPayload.profileId || selectedProfileId;
    return profiles.find((p) => p.id === pid) || defaultProfile;
  }, [profiles, parsedJsonPayload.profileId, selectedProfileId, defaultProfile]);

  const previewDisplayName = parsedJsonPayload.fromDisplayName || activeProfile?.displayName || 'System Notifications';
  const previewMaskedAddress = parsedJsonPayload.fromMaskedAddress || activeProfile?.maskedAddress || 'noreply@domain.com';
  const previewReplyTo = parsedJsonPayload.replyTo || activeProfile?.replyTo || '';
  const previewPriority: MailPriority = parsedJsonPayload.priority || 'Normal';
  const previewCategory: MailCategory = parsedJsonPayload.category || 'Notification';
  const previewTo = parsedJsonPayload.to || [];
  const previewCc = parsedJsonPayload.cc || [];
  const previewBcc = parsedJsonPayload.bcc || [];
  const previewAttachments = parsedJsonPayload.attachments || [];

  const previewTemplateObj = useMemo(
    () => templates.find((t) => t.id === parsedJsonPayload.templateId),
    [templates, parsedJsonPayload.templateId],
  );

  const resolvedPreviewSubject = useMemo(() => {
    if (parsedJsonPayload.subject) return parsedJsonPayload.subject;
    if (previewTemplateObj) {
      const vars = parsedJsonPayload.templateVariables || {};
      return previewTemplateObj.subjectTemplate.replace(/\{\{(\w+)\}\}/g, (_, k: string) => {
        const def = previewTemplateObj.variables.find((v) => v.key === k)?.defaultValue || '';
        return vars[k] ?? def;
      });
    }
    return '(No subject)';
  }, [parsedJsonPayload.subject, parsedJsonPayload.templateVariables, previewTemplateObj]);

  const resolvedPreviewHtml = useMemo(() => {
    if (previewTemplateObj) {
      const vars = parsedJsonPayload.templateVariables || {};
      return previewTemplateObj.htmlTemplate.replace(/\{\{(\w+)\}\}/g, (_, k: string) => {
        const def = previewTemplateObj.variables.find((v) => v.key === k)?.defaultValue || '';
        const val = vars[k] ?? def;
        return val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      });
    }
    const bodyText = parsedJsonPayload.body || '';
    const htmlFlag = parsedJsonPayload.isHtml ?? true;
    if (htmlFlag) return bodyText;
    const escaped = bodyText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<pre style="white-space:pre-wrap;font-family:inherit;">${escaped}</pre>`;
  }, [parsedJsonPayload, previewTemplateObj]);

  const liveMimePreview = useMemo(() => {
    const domain = previewMaskedAddress.split('@')[1] || 'domain.com';
    const xPriority =
      previewPriority === 'Critical' || previewPriority === 'High'
        ? '1 (Highest)'
        : previewPriority === 'Low'
          ? '5 (Lowest)'
          : '3 (Normal)';
    const importance =
      previewPriority === 'Critical' || previewPriority === 'High'
        ? 'high'
        : previewPriority === 'Low'
          ? 'low'
          : 'normal';

    return [
      `Message-ID: <preview.${Date.now().toString(36)}@${domain}>`,
      `Date: ${new Date().toUTCString()}`,
      `From: "${previewDisplayName}" <${previewMaskedAddress}>`,
      `Sender: <${activeProfile?.smtpAuthUser || 'smtp-relay@hameemgroup.com'}>`,
      previewReplyTo ? `Reply-To: <${previewReplyTo}>` : null,
      `To: ${previewTo.join(', ') || '(none)'}`,
      previewCc.length > 0 ? `Cc: ${previewCc.join(', ')}` : null,
      previewBcc.length > 0 ? `Bcc: [hidden: ${previewBcc.length} recipient(s)]` : null,
      `Subject: ${resolvedPreviewSubject}`,
      `X-Priority: ${xPriority}`,
      `Importance: ${importance}`,
      `X-Mail-Category: ${previewCategory}`,
      `X-Masked-Identity: true`,
      `MIME-Version: 1.0`,
      previewAttachments.length > 0
        ? `Content-Type: multipart/mixed; boundary="----=_Part_MailRelay"`
        : `Content-Type: ${(parsedJsonPayload.isHtml ?? true) ? 'text/html' : 'text/plain'}; charset=utf-8`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [
    previewMaskedAddress,
    previewDisplayName,
    activeProfile,
    previewReplyTo,
    previewTo,
    previewCc,
    previewBcc,
    resolvedPreviewSubject,
    previewPriority,
    previewCategory,
    previewAttachments.length,
    parsedJsonPayload.isHtml,
  ]);

  const activeJsonString = useMemo(() => {
    if (requestInputMode === 'json') return rawJsonText;
    const cleanPayload = { ...visualPayload };
    if (!cleanPayload.subject && cleanPayload.templateId) {
      delete (cleanPayload as Partial<MailSendRequest>).subject;
    }
    return JSON.stringify(cleanPayload, null, 2);
  }, [requestInputMode, rawJsonText, visualPayload]);

  const csharpSnippet = useMemo(() => {
    return `using System.Net.Http.Json;
using System.Text;

using var http = new HttpClient();
http.DefaultRequestHeaders.Add("X-Api-Key", "${selectedApiKey || 'YOUR_API_KEY'}");

var jsonPayload = """
${activeJsonString}
""";

using var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");
var response = await http.PostAsync("${endpointUrl}", content);
var responseJson = await response.Content.ReadAsStringAsync();

Console.WriteLine($"HTTP {(int)response.StatusCode}: {responseJson}");`;
  }, [selectedApiKey, activeJsonString, endpointUrl]);

  const curlSnippet = useMemo(() => {
    return `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "X-Api-Key: ${selectedApiKey || 'YOUR_API_KEY'}" \\
  -d '${activeJsonString}'`;
  }, [endpointUrl, selectedApiKey, activeJsonString]);

  const fetchSnippet = useMemo(() => {
    return `const response = await fetch("${endpointUrl}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Api-Key": "${selectedApiKey || 'YOUR_API_KEY'}"
  },
  body: JSON.stringify(${activeJsonString})
});

const data = await response.json();
console.log(response.status, data);`;
  }, [endpointUrl, selectedApiKey, activeJsonString]);

  const pythonSnippet = useMemo(() => {
    return `import requests

response = requests.post(
    "${endpointUrl}",
    headers={
        "Content-Type": "application/json",
        "X-Api-Key": "${selectedApiKey || 'YOUR_API_KEY'}",
    },
    json=${activeJsonString.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None')}
)

print(response.status_code, response.json())`;
  }, [endpointUrl, selectedApiKey, activeJsonString]);

  const handleJsonChange = (val: string) => {
    setRawJsonText(val);
    try {
      JSON.parse(val);
      setJsonSyntaxError(null);
    } catch (err) {
      setJsonSyntaxError(err instanceof Error ? err.message : 'Invalid JSON syntax');
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(rawJsonText);
      setRawJsonText(JSON.stringify(parsed, null, 2));
      setJsonSyntaxError(null);
    } catch (err) {
      setJsonSyntaxError(err instanceof Error ? err.message : 'Cannot format invalid JSON');
    }
  };

  const applyJsonPreset = (preset: 'noreply' | 'important' | 'ot' | 'attachment') => {
    let payload: Record<string, unknown>;
    if (preset === 'noreply') {
      payload = {
        fromDisplayName: 'System Notifications',
        fromMaskedAddress: 'noreply@domain.com',
        replyTo: 'support@domain.com',
        to: ['rakibul.it@hameemgroup.com'],
        subject: 'Account Notification — Masked Sender Test',
        body: '<h2>Masked Email</h2><p>Sent from <strong>noreply@domain.com</strong> via JSON API.</p>',
        isHtml: true,
        priority: 'Normal',
        category: 'Notification',
        queueAsync: true,
      };
    } else if (preset === 'important') {
      payload = {
        fromDisplayName: 'IT Operations Alert',
        fromMaskedAddress: 'alerts@hameemgroup.com',
        replyTo: 'oncall-it@hameemgroup.com',
        to: ['rakibul.it@hameemgroup.com'],
        cc: ['hameem.helpdesk@hameemgroup.com'],
        subject: '[IMPORTANT] Database Failover Verification Required',
        body: '<h3>Action Required</h3><p>Primary SQL worker detected elevated lock contention.</p>',
        isHtml: true,
        priority: 'Critical',
        category: 'Important',
        queueAsync: false,
      };
    } else if (preset === 'ot') {
      payload = {
        profileId: 'prof_compliance',
        fromDisplayName: 'Compliance & Audit Desk',
        fromMaskedAddress: 'compliance-noreply@hameemgroup.com',
        to: ['rakibul.it@hameemgroup.com'],
        cc: ['hameem.helpdesk@hameemgroup.com'],
        templateId: 'tpl_ot_compliance',
        templateVariables: {
          unitName: 'Test Unit',
          otType: '64-70',
          startDate: '2026-12-05',
          endDate: '2026-12-12',
          flaggedCount: '14',
        },
        priority: 'High',
        category: 'Compliance',
        idempotencyKey: `ot-unit-${Date.now().toString(36)}`,
        queueAsync: true,
      };
    } else {
      payload = {
        fromDisplayName: 'Ha-Meem Build Service',
        fromMaskedAddress: 'noreply@hameemgroup.com',
        to: ['rakibul.it@hameemgroup.com'],
        subject: 'Daily Audit Export Attached',
        body: '<p>Please review the attached compliance text report.</p>',
        isHtml: true,
        priority: 'Normal',
        category: 'Notification',
        attachments: [
          {
            fileName: 'test_attachment.txt',
            contentType: 'text/plain',
            contentBase64: btoa('MailRelay JSON API attachment verification.\nGenerated cleanly.'),
          },
        ],
        queueAsync: true,
      };
    }

    setRequestInputMode('json');
    setRawJsonText(JSON.stringify(payload, null, 2));
    setJsonSyntaxError(null);
  };

  const handleAddSampleAttachment = () => {
    const idx = attachments.length + 1;
    setAttachments((prev) => [
      ...prev,
      {
        fileName: `report_${idx}.csv`,
        contentType: 'text/csv',
        sizeBytes: 4280,
      },
    ]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachments((prev) => [
      ...prev,
      {
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      },
    ]);
    e.target.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (requestInputMode === 'json' && jsonSyntaxError) {
      setErrorMsg(`Fix JSON syntax before sending: ${jsonSyntaxError}`);
      return;
    }

    setIsSending(true);
    const t0 = performance.now();

    try {
      const response = await fetch('/api/v1/mail/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': selectedApiKey,
        },
        body: activeJsonString,
      });

      const elapsed = Math.round(performance.now() - t0);
      const data = await response.json();

      setLastHttpResponse({
        statusCode: response.status,
        latencyMs: elapsed,
        body: data,
        delivery: response.ok ? data.delivery : undefined,
      });
      setInspectorTab('response');

      if (!response.ok) {
        setErrorMsg(data.detail || data.error || `Request failed with HTTP ${response.status}`);
        setIsSending(false);
        return;
      }

      if (data.delivery) {
        onDispatched(data.delivery);
      }
    } catch {
      setErrorMsg('Network error communicating with /api/v1/mail/send.');
    } finally {
      setIsSending(false);
    }
  };

  const handleCopySnippet = async () => {
    const text =
      codeLang === 'csharp'
        ? csharpSnippet
        : codeLang === 'curl'
          ? curlSnippet
          : codeLang === 'fetch'
            ? fetchSnippet
            : pythonSnippet;
    await navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyEndpoint = async () => {
    await navigator.clipboard.writeText(endpointUrl);
    setCopiedEndpoint(true);
    setTimeout(() => setCopiedEndpoint(false), 1600);
  };

  return (
    <div className="space-y-5">
      {/* Live External JSON Endpoint Banner */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="text-xs font-mono font-semibold text-blue-700 bg-blue-50 px-2 py-1 rounded-md shrink-0">
            POST
          </span>
          <code className="text-xs font-mono text-slate-900 truncate">{endpointUrl}</code>
          <span className="text-xs text-slate-400 hidden md:inline">·</span>
          <span className="text-xs text-slate-500 hidden md:inline">
            Accepts JSON body + <span className="font-mono text-slate-700">X-Api-Key</span> header
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyEndpoint}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedEndpoint ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedEndpoint ? 'Copied URL' : 'Copy Endpoint URL'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Request Builder (JSON Request Mode OR Visual Builder Mode) */}
        <form
          onSubmit={handleSend}
          className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRequestInputMode('json')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  requestInputMode === 'json'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Braces className="w-3.5 h-3.5" />
                JSON Request
              </button>
              <button
                type="button"
                onClick={() => setRequestInputMode('visual')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  requestInputMode === 'visual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Visual Form
              </button>
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {isSending
                ? 'Sending JSON...'
                : requestInputMode === 'json'
                  ? 'Send JSON Request'
                  : 'Send via API'}
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Header Auth Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Request Header: <span className="font-mono">X-Api-Key</span>
            </label>
            <select
              value={selectedApiKey}
              onChange={(e) => setSelectedApiKey(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {apiKeys.map((k) => (
                <option key={k.id} value={k.fullKey}>
                  {k.name} — {k.fullKey}
                </option>
              ))}
              <option value="invalid_key_test">Simulate Invalid Key (Test 401 JSON Error)</option>
            </select>
          </div>

          {requestInputMode === 'json' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  JSON Request Body (<span className="font-mono">application/json</span>)
                </span>
                <button
                  type="button"
                  onClick={handleFormatJson}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Format JSON
                </button>
              </div>

              {/* Quick JSON Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 mr-1">Presets:</span>
                <button
                  type="button"
                  onClick={() => applyJsonPreset('noreply')}
                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  noreply@domain.com
                </button>
                <button
                  type="button"
                  onClick={() => applyJsonPreset('important')}
                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  Important Alert + CC
                </button>
                <button
                  type="button"
                  onClick={() => applyJsonPreset('ot')}
                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  OT Compliance Template
                </button>
                <button
                  type="button"
                  onClick={() => applyJsonPreset('attachment')}
                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  Base64 Attachment
                </button>
              </div>

              <textarea
                rows={18}
                spellCheck={false}
                value={rawJsonText}
                onChange={(e) => handleJsonChange(e.target.value)}
                className={`w-full p-4 bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed rounded-lg border focus:outline-none focus:ring-2 ${
                  jsonSyntaxError
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-slate-800 focus:ring-blue-500'
                }`}
              />

              {jsonSyntaxError ? (
                <div className="text-xs text-red-600 font-mono">
                  JSON Syntax Error: {jsonSyntaxError}
                </div>
              ) : (
                <div className="text-xs text-slate-500">
                  Edit any JSON property (<span className="font-mono">fromMaskedAddress</span>,{' '}
                  <span className="font-mono">to</span>, <span className="font-mono">cc</span>,{' '}
                  <span className="font-mono">priority</span>, <span className="font-mono">templateId</span>)
                  and send directly to the API.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Masking Profile */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Masking Profile Preset
                </label>
                <select
                  value={selectedProfileId}
                  onChange={(e) => handleProfileChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.maskedAddress})
                    </option>
                  ))}
                </select>
              </div>

              {/* Sender Masking Overrides */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Sender Masking Identity</span>
                  <span className="text-slate-500 font-mono truncate">
                    SMTP Auth: {activeProfile?.smtpAuthUser || 'smtp-relay@hameemgroup.com'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Display Name</label>
                    <input
                      type="text"
                      value={fromDisplayName}
                      onChange={(e) => setFromDisplayName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Masked Email</label>
                    <input
                      type="email"
                      value={fromMaskedAddress}
                      onChange={(e) => setFromMaskedAddress(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Reply-To</label>
                    <input
                      type="email"
                      value={replyTo}
                      onChange={(e) => setReplyTo(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
              </div>

              {/* Priority & Category */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Priority
                  </label>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['Critical', 'High', 'Normal', 'Low'] as MailPriority[]).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setPriority(level)}
                        className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          priority === level
                            ? level === 'Critical' || level === 'High'
                              ? 'bg-red-600 text-white'
                              : 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['Important', 'Notification', 'Compliance', 'Transactional'] as MailCategory[]).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate cursor-pointer ${
                            category === cat
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cat}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {/* Recipients */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    To Recipients (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={toInput}
                    onChange={(e) => setToInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">CC</label>
                    <input
                      type="text"
                      value={ccInput}
                      onChange={(e) => setCcInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">BCC</label>
                    <input
                      type="text"
                      value={bccInput}
                      onChange={(e) => setBccInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Content Source Switch */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-medium text-slate-700">Payload Content</label>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setComposeMode('custom')}
                      className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        composeMode === 'custom' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Custom Body
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposeMode('template')}
                      className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        composeMode === 'template' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      HTML Template
                    </button>
                  </div>
                </div>

                {composeMode === 'template' ? (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <select
                      value={selectedTemplateId}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name} — {tpl.category}
                        </option>
                      ))}
                    </select>
                    {activeTemplate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {activeTemplate.variables.map((v) => (
                          <div key={v.key}>
                            <label className="block text-xs text-slate-600 mb-1">{v.label}</label>
                            <input
                              type="text"
                              value={templateVars[v.key] ?? v.defaultValue}
                              onChange={(e) =>
                                setTemplateVars((prev) => ({
                                  ...prev,
                                  [v.key]: e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      placeholder="Email subject"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <textarea
                      rows={4}
                      value={customBody}
                      onChange={(e) => setCustomBody(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isHtml}
                        onChange={(e) => setIsHtml(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      HTML Body
                    </label>
                  </div>
                )}
              </div>

              {/* Attachments */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700">
                    Attachments ({attachments.length})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddSampleAttachment}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add CSV
                    </button>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer">
                      <Paperclip className="w-3.5 h-3.5" />
                      Attach
                      <input type="file" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>
                {attachments.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50">
                    {attachments.map((att, idx) => (
                      <div
                        key={`${att.fileName}-${idx}`}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="font-mono text-slate-800 truncate">{att.fileName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    value={idempotencyKey}
                    onChange={(e) => setIdempotencyKey(e.target.value)}
                    placeholder="Optional idempotencyKey"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={queueAsync}
                      onChange={(e) => setQueueAsync(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Async queue (202 Accepted)</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Right: JSON Response, Inbox Preview, Raw MIME, and External Client Code */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50 overflow-x-auto">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setInspectorTab('response')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inspectorTab === 'response'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileJson2 className="w-3.5 h-3.5" />
                JSON Response
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('preview')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inspectorTab === 'preview'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Inbox Preview
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('mime')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inspectorTab === 'mime'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                MIME Headers
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('code')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  inspectorTab === 'code'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                External Clients
              </button>
            </div>
          </div>

          {inspectorTab === 'response' && (
            <div className="p-6 space-y-4">
              {lastHttpResponse ? (
                <>
                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono font-semibold ${
                          lastHttpResponse.statusCode < 300 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        HTTP {lastHttpResponse.statusCode}{' '}
                        {lastHttpResponse.statusCode === 202
                          ? 'Accepted'
                          : lastHttpResponse.statusCode === 200
                            ? 'OK'
                            : 'Error'}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">Content-Type: application/json</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600">
                      {lastHttpResponse.latencyMs}ms
                    </span>
                  </div>
                  <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono leading-relaxed overflow-x-auto max-h-[540px]">
                    {JSON.stringify(lastHttpResponse.body, null, 2)}
                  </pre>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="text-xs text-slate-600 leading-relaxed">
                    Click <strong className="text-slate-900">Send JSON Request</strong> to execute a
                    live <span className="font-mono text-slate-800">POST /api/v1/mail/send</span>{' '}
                    call and inspect the JSON response returned to external callers.
                  </div>
                  <div className="text-xs font-medium text-slate-700">
                    Expected Success Response Schema (HTTP 202 / 200)
                  </div>
                  <pre className="p-4 bg-slate-900 text-slate-300 rounded-lg text-xs font-mono leading-relaxed overflow-x-auto">
{`{
  "deduplicated": false,
  "status": "Queued",
  "messageId": "<a81f4c90.179709@hameemgroup.com>",
  "maskedFrom": "\\"System Notifications\\" <noreply@hameemgroup.com>",
  "delivery": {
    "id": "log_91c2a0f1",
    "priority": "High",
    "category": "Important",
    "to": ["rakibul.it@hameemgroup.com"],
    "latencyMs": 74
  }
}`}
                  </pre>
                </div>
              )}
            </div>
          )}

          {inspectorTab === 'preview' && (
            <div className="p-6 space-y-4">
              {(previewPriority === 'Critical' || previewPriority === 'High') && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 font-medium">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    Marked as {previewPriority} Importance — Delivered with X-Priority: 1 (Highest)
                  </span>
                </div>
              )}

              <div className="border-b border-slate-200 pb-4 space-y-2">
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {resolvedPreviewSubject}
                </h3>

                <div className="text-xs space-y-1 text-slate-600">
                  <div className="flex items-baseline gap-2">
                    <span className="text-slate-400 w-16 shrink-0">From</span>
                    <span className="font-medium text-slate-900">
                      {previewDisplayName}{' '}
                      <span className="font-mono text-slate-600">&lt;{previewMaskedAddress}&gt;</span>
                    </span>
                  </div>
                  {previewReplyTo && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-slate-400 w-16 shrink-0">Reply-To</span>
                      <span className="font-mono text-slate-700">{previewReplyTo}</span>
                    </div>
                  )}
                  <div className="flex items-baseline gap-2">
                    <span className="text-slate-400 w-16 shrink-0">To</span>
                    <span className="font-mono text-slate-700">{previewTo.join(', ') || '—'}</span>
                  </div>
                  {previewCc.length > 0 && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-slate-400 w-16 shrink-0">Cc</span>
                      <span className="font-mono text-slate-700">{previewCc.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 overflow-x-auto">
                <div
                  className="text-sm text-slate-800"
                  dangerouslySetInnerHTML={{ __html: resolvedPreviewHtml }}
                />
              </div>

              {previewAttachments.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    Attachments ({previewAttachments.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {previewAttachments.map((att, i) => (
                      <div
                        key={`${att.fileName}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono bg-slate-100 border border-slate-200 rounded-md text-slate-700"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                        <span>{att.fileName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {inspectorTab === 'mime' && (
            <div className="p-6 space-y-4">
              <div className="text-xs text-slate-600 leading-relaxed">
                MailKit separates the masked public <span className="font-mono text-slate-900">From</span>{' '}
                header (<span className="font-mono">{previewMaskedAddress}</span>) from the authenticated
                SMTP <span className="font-mono text-slate-900">Sender</span> relay account.
              </div>
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono leading-relaxed overflow-x-auto">
                {liveMimePreview}
              </pre>
            </div>
          )}

          {inspectorTab === 'code' && (
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'csharp', label: '.NET C#' },
                      { id: 'curl', label: 'cURL' },
                      { id: 'fetch', label: 'Fetch / JS' },
                      { id: 'python', label: 'Python' },
                    ] as const
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setCodeLang(lang.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        codeLang === lang.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono leading-relaxed overflow-x-auto max-h-[540px]">
                {codeLang === 'csharp'
                  ? csharpSnippet
                  : codeLang === 'curl'
                    ? curlSnippet
                    : codeLang === 'fetch'
                      ? fetchSnippet
                      : pythonSnippet}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
