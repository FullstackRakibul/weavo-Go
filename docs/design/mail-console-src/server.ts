import express, { Request, Response } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import type {
  ApiKeyEntry,
  DeliveryLogEntry,
  MailCategory,
  MailPriority,
  MailSendRequest,
  MailTemplate,
  MaskingProfile,
} from './src/types/mail.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

const maskingProfiles: MaskingProfile[] = [
  {
    id: 'prof_noreply',
    name: 'No-Reply Notifications',
    displayName: 'System Notifications',
    maskedAddress: 'noreply@hameemgroup.com',
    replyTo: 'helpdesk@hameemgroup.com',
    smtpAuthUser: 'smtp-relay@hameemgroup.com',
    defaultPriority: 'Normal',
    category: 'Notification',
    isDefault: true,
    verifiedDomain: true,
    notes: 'Primary masked sender for automated system notifications and alerts.',
  },
  {
    id: 'prof_important_ops',
    name: 'Critical Operations & Alerts',
    displayName: 'IT Operations Alert',
    maskedAddress: 'alerts@hameemgroup.com',
    replyTo: 'oncall-it@hameemgroup.com',
    smtpAuthUser: 'smtp-relay@hameemgroup.com',
    defaultPriority: 'Critical',
    category: 'Important',
    isDefault: false,
    verifiedDomain: true,
    notes: 'High-priority masked sender with X-Priority: 1 and Importance: high headers.',
  },
  {
    id: 'prof_compliance',
    name: 'HR & OT Compliance',
    displayName: 'Compliance & Audit Desk',
    maskedAddress: 'compliance-noreply@hameemgroup.com',
    replyTo: 'hr.compliance@hameemgroup.com',
    smtpAuthUser: 'smtp-relay@hameemgroup.com',
    defaultPriority: 'High',
    category: 'Compliance',
    isDefault: false,
    verifiedDomain: true,
    notes: 'Used by hameemWorkerService for scheduled OT Compliance and audit reports.',
  },
  {
    id: 'prof_security',
    name: 'Security & Auth Gateway',
    displayName: 'Security Verification',
    maskedAddress: 'security@domain.com',
    replyTo: 'noreply@domain.com',
    smtpAuthUser: 'smtp-relay@domain.com',
    defaultPriority: 'High',
    category: 'Transactional',
    isDefault: false,
    verifiedDomain: true,
    notes: 'Generic masked domain profile for OTP codes, password resets, and login notices.',
  },
];

const mailTemplates: MailTemplate[] = [
  {
    id: 'tpl_ot_compliance',
    name: 'OT Compliance Report',
    category: 'Compliance',
    defaultPriority: 'High',
    description: 'Upgraded responsive HTML report replacing EmailTemplateBuilder.BuildOTComplianceEmail.',
    subjectTemplate: 'OT Compliance Alert — {{unitName}} ({{otType}} hrs) · {{startDate}} to {{endDate}}',
    variables: [
      { key: 'unitName', label: 'Unit Name', defaultValue: 'Ha-Meem Denim Unit 02' },
      { key: 'otType', label: 'OT Threshold Band', defaultValue: '64-70' },
      { key: 'startDate', label: 'Period Start', defaultValue: '2026-12-05' },
      { key: 'endDate', label: 'Period End', defaultValue: '2026-12-12' },
      { key: 'flaggedCount', label: 'Flagged Employees', defaultValue: '14' },
    ],
    htmlTemplate: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background: #0f172a; color: #ffffff; padding: 20px 24px;">
    <div style="font-size: 12px; color: #94a3b8; letter-spacing: 0.04em;">COMPLIANCE NOTIFICATION</div>
    <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 600;">OT Compliance Exception Summary</h1>
  </div>
  <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
    <p style="margin-top: 0;">Automated compliance review detected overtime thresholds requiring supervisor verification for <strong>{{unitName}}</strong>.</p>
    <table style="width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13px;">
      <tr>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b; width: 40%;">Production Unit</td>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; font-weight: 600;">{{unitName}}</td>
      </tr>
      <tr>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b;">OT Hour Band</td>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; font-weight: 600; color: #b45309;">{{otType}} Hours</td>
      </tr>
      <tr>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b;">Audit Window</td>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0;">{{startDate}} to {{endDate}}</td>
      </tr>
      <tr>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b;">Flagged Records</td>
        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; font-weight: 600; color: #dc2626;">{{flaggedCount}} Personnel</td>
      </tr>
    </table>
    <p style="margin-bottom: 0; color: #475569;">Please review the attached compliance sheet or sign in to the HR Audit Portal before 17:00.</p>
  </div>
  <div style="background: #f8fafc; padding: 14px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
    Sent via MailRelay .NET Service · Do not reply directly to this masked address.
  </div>
</div>`,
  },
  {
    id: 'tpl_critical_incident',
    name: 'Important Incident Alert',
    category: 'Important',
    defaultPriority: 'Critical',
    description: 'High-priority engineering alert for service degradation, DB failover, or worker failure.',
    subjectTemplate: '[CRITICAL] {{serviceName}} — {{incidentTitle}}',
    variables: [
      { key: 'serviceName', label: 'Service Name', defaultValue: 'hameemWorkerService' },
      { key: 'incidentTitle', label: 'Incident Summary', defaultValue: 'SMTP Relay Queue Threshold Exceeded' },
      { key: 'environment', label: 'Environment', defaultValue: 'Production (Asia-South)' },
      { key: 'actionUrl', label: 'Runbook Link', defaultValue: 'https://ops.hameemgroup.com/incidents/409' },
    ],
    htmlTemplate: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #fecaca; border-radius: 8px; overflow: hidden;">
  <div style="background: #991b1b; color: #ffffff; padding: 18px 24px;">
    <div style="font-size: 12px; color: #fecaca; font-weight: 600;">HIGH IMPORTANCE · {{environment}}</div>
    <h1 style="margin: 6px 0 0; font-size: 19px; font-weight: 600;">{{incidentTitle}}</h1>
  </div>
  <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
    <p style="margin-top: 0;">Service <strong>{{serviceName}}</strong> raised a critical notification requiring immediate engineering acknowledgement.</p>
    <div style="background: #fef2f2; border: 1px solid #fee2e2; border-radius: 6px; padding: 14px 16px; margin: 16px 0; font-family: monospace; font-size: 13px; color: #7f1d1d;">
      Service: {{serviceName}}<br/>
      Environment: {{environment}}<br/>
      Priority Header: X-Priority: 1 (Highest)
    </div>
    <a href="{{actionUrl}}" style="display: inline-block; background: #dc2626; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600; font-size: 13px;">Open Incident Console</a>
  </div>
</div>`,
  },
  {
    id: 'tpl_dev_notification',
    name: 'Developer Deployment Notice',
    category: 'Notification',
    defaultPriority: 'Normal',
    description: 'Clean developer team notification for CI/CD releases, schema migrations, or API notices.',
    subjectTemplate: 'Release {{version}} deployed to {{environment}} by {{author}}',
    variables: [
      { key: 'version', label: 'Release Version', defaultValue: 'v2.4.0' },
      { key: 'environment', label: 'Target Environment', defaultValue: 'Staging-NET8' },
      { key: 'author', label: 'Triggered By', defaultValue: 'rakibul.it@hameemgroup.com' },
      { key: 'notes', label: 'Changelog Summary', defaultValue: 'Enabled MailKit sender masking and Channel<T> async dispatch queue.' },
    ],
    htmlTemplate: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background: #1e293b; color: #ffffff; padding: 18px 24px;">
    <div style="font-size: 12px; color: #94a3b8;">DEPLOYMENT NOTIFICATION</div>
    <h1 style="margin: 6px 0 0; font-size: 19px; font-weight: 600;">Release {{version}} · {{environment}}</h1>
  </div>
  <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
    <p style="margin-top: 0;">A new build has completed verification and rolled out cleanly.</p>
    <p><strong>Triggered by:</strong> {{author}}</p>
    <p><strong>Summary:</strong> {{notes}}</p>
  </div>
</div>`,
  },
  {
    id: 'tpl_security_otp',
    name: 'Security Verification Code',
    category: 'Transactional',
    defaultPriority: 'High',
    description: 'Masked noreply@domain.com verification code for internal developer portals and ERP login.',
    subjectTemplate: '{{otpCode}} is your verification code for {{appName}}',
    variables: [
      { key: 'appName', label: 'Application Name', defaultValue: 'Ha-Meem Internal Portal' },
      { key: 'otpCode', label: 'One-Time Code', defaultValue: '849201' },
      { key: 'expiryMinutes', label: 'Expiry (Minutes)', defaultValue: '10' },
    ],
    htmlTemplate: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 28px;">
  <h2 style="margin: 0 0 12px; font-size: 18px; color: #0f172a;">{{appName}} Verification</h2>
  <p style="color: #475569; font-size: 14px; line-height: 1.6;">Use the single-use verification code below to authorize your session. This code expires in {{expiryMinutes}} minutes.</p>
  <div style="margin: 22px 0; padding: 16px; background: #f1f5f9; border-radius: 6px; text-align: center; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.2em; color: #0f172a;">
    {{otpCode}}
  </div>
  <p style="margin-bottom: 0; font-size: 12px; color: #64748b;">If you did not request this code, please contact IT Security immediately.</p>
</div>`,
  },
];

const apiKeys: ApiKeyEntry[] = [
  {
    id: 'key_dev_01',
    name: 'hameemWorkerService Prod',
    serviceOwner: 'ERP & Compliance Team',
    prefix: 'hm_live_',
    fullKey: 'hm_live_9f82c1a4e7b03d5512a9',
    scopes: ['mail:send', 'mail:important', 'templates:read'],
    createdAt: '2026-11-18T09:30:00Z',
    lastUsedAt: '2026-12-12T06:45:12Z',
    requestCount: 1428,
  },
  {
    id: 'key_dev_02',
    name: 'Helpdesk Alerting API',
    serviceOwner: 'IT Operations',
    prefix: 'hm_live_',
    fullKey: 'hm_live_3c44b8d109fa22e8710b',
    scopes: ['mail:send', 'mail:important'],
    createdAt: '2026-12-01T14:15:00Z',
    lastUsedAt: '2026-12-12T06:12:04Z',
    requestCount: 389,
  },
];

function buildMimeMessage(params: {
  messageId: string;
  dateStr: string;
  displayName: string;
  maskedAddress: string;
  smtpEnvelopeFrom: string;
  replyTo?: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  priority: MailPriority;
  category: MailCategory;
  attachments: { fileName: string; contentType: string; sizeBytes: number }[];
}): string {
  const xPriority =
    params.priority === 'Critical' || params.priority === 'High'
      ? '1 (Highest)'
      : params.priority === 'Low'
        ? '5 (Lowest)'
        : '3 (Normal)';
  const importance =
    params.priority === 'Critical' || params.priority === 'High'
      ? 'high'
      : params.priority === 'Low'
        ? 'low'
        : 'normal';

  const lines = [
    `Message-ID: ${params.messageId}`,
    `Date: ${params.dateStr}`,
    `From: "${params.displayName}" <${params.maskedAddress}>`,
    `Sender: <${params.smtpEnvelopeFrom}>`,
    params.replyTo ? `Reply-To: <${params.replyTo}>` : null,
    `To: ${params.to.join(', ')}`,
    params.cc.length > 0 ? `Cc: ${params.cc.join(', ')}` : null,
    params.bcc.length > 0 ? `Bcc: [redacted: ${params.bcc.length} recipient(s)]` : null,
    `Subject: ${params.subject}`,
    `X-Priority: ${xPriority}`,
    `Importance: ${importance}`,
    `X-Mail-Category: ${params.category}`,
    `X-Masked-Identity: true`,
    `MIME-Version: 1.0`,
    params.attachments.length > 0
      ? `Content-Type: multipart/mixed; boundary="----=_Part_MailRelay_${params.messageId.slice(1, 9)}"`
      : `Content-Type: text/html; charset=utf-8`,
  ].filter(Boolean);

  return lines.join('\n');
}

const seedLogs: DeliveryLogEntry[] = [
  {
    id: 'log_1004',
    messageId: '<8a4f2c91.20261212@hameemgroup.com>',
    idempotencyKey: 'ot-unit02-20261212',
    timestamp: '2026-12-12T06:45:12Z',
    status: 'Delivered',
    priority: 'High',
    category: 'Compliance',
    maskedFrom: '"Compliance & Audit Desk" <compliance-noreply@hameemgroup.com>',
    smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
    replyTo: 'hr.compliance@hameemgroup.com',
    to: ['rakibul.it@hameemgroup.com'],
    cc: ['hameem.helpdesk@hameemgroup.com'],
    bcc: [],
    subject: 'OT Compliance Alert — Ha-Meem Denim Unit 02 (64-70 hrs) · 2026-12-05 to 2026-12-12',
    renderedHtml: '<p>OT Compliance summary for Ha-Meem Denim Unit 02 (64-70 hours, 14 flagged records).</p>',
    isHtml: true,
    attachments: [
      { fileName: 'ot_compliance_unit02.csv', contentType: 'text/csv', sizeBytes: 18420 },
    ],
    mimeHeaders: buildMimeMessage({
      messageId: '<8a4f2c91.20261212@hameemgroup.com>',
      dateStr: 'Sat, 12 Dec 2026 06:45:12 +0000',
      displayName: 'Compliance & Audit Desk',
      maskedAddress: 'compliance-noreply@hameemgroup.com',
      smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
      replyTo: 'hr.compliance@hameemgroup.com',
      to: ['rakibul.it@hameemgroup.com'],
      cc: ['hameem.helpdesk@hameemgroup.com'],
      bcc: [],
      subject: 'OT Compliance Alert — Ha-Meem Denim Unit 02 (64-70 hrs)',
      priority: 'High',
      category: 'Compliance',
      attachments: [{ fileName: 'ot_compliance_unit02.csv', contentType: 'text/csv', sizeBytes: 18420 }],
    }),
    latencyMs: 142,
    apiKeyName: 'hameemWorkerService Prod',
    attemptCount: 1,
  },
  {
    id: 'log_1003',
    messageId: '<5c19e02b.20261212@hameemgroup.com>',
    timestamp: '2026-12-12T06:12:04Z',
    status: 'Delivered',
    priority: 'Critical',
    category: 'Important',
    maskedFrom: '"IT Operations Alert" <alerts@hameemgroup.com>',
    smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
    replyTo: 'oncall-it@hameemgroup.com',
    to: ['rakibul.it@hameemgroup.com', 'infra-oncall@hameemgroup.com'],
    cc: [],
    bcc: [],
    subject: '[CRITICAL] Primary SQL Worker — Connection Pool Saturation',
    renderedHtml: '<p>High importance operational alert triggered by Helpdesk Alerting API.</p>',
    isHtml: true,
    attachments: [],
    mimeHeaders: buildMimeMessage({
      messageId: '<5c19e02b.20261212@hameemgroup.com>',
      dateStr: 'Sat, 12 Dec 2026 06:12:04 +0000',
      displayName: 'IT Operations Alert',
      maskedAddress: 'alerts@hameemgroup.com',
      smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
      replyTo: 'oncall-it@hameemgroup.com',
      to: ['rakibul.it@hameemgroup.com', 'infra-oncall@hameemgroup.com'],
      cc: [],
      bcc: [],
      subject: '[CRITICAL] Primary SQL Worker — Connection Pool Saturation',
      priority: 'Critical',
      category: 'Important',
      attachments: [],
    }),
    latencyMs: 96,
    apiKeyName: 'Helpdesk Alerting API',
    attemptCount: 1,
  },
  {
    id: 'log_1002',
    messageId: '<1b72d44a.20261212@domain.com>',
    timestamp: '2026-12-12T05:18:39Z',
    status: 'Delivered',
    priority: 'Normal',
    category: 'Notification',
    maskedFrom: '"System Notifications" <noreply@hameemgroup.com>',
    smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
    replyTo: 'helpdesk@hameemgroup.com',
    to: ['dev-team@hameemgroup.com'],
    cc: [],
    bcc: [],
    subject: 'Release v2.4.0 deployed to Staging-NET8',
    renderedHtml: '<p>Release v2.4.0 completed verification and deployed cleanly.</p>',
    isHtml: true,
    attachments: [{ fileName: 'test_attachment.txt', contentType: 'text/plain', sizeBytes: 312 }],
    mimeHeaders: buildMimeMessage({
      messageId: '<1b72d44a.20261212@domain.com>',
      dateStr: 'Sat, 12 Dec 2026 05:18:39 +0000',
      displayName: 'System Notifications',
      maskedAddress: 'noreply@hameemgroup.com',
      smtpEnvelopeFrom: 'smtp-relay@hameemgroup.com',
      replyTo: 'helpdesk@hameemgroup.com',
      to: ['dev-team@hameemgroup.com'],
      cc: [],
      bcc: [],
      subject: 'Release v2.4.0 deployed to Staging-NET8',
      priority: 'Normal',
      category: 'Notification',
      attachments: [{ fileName: 'test_attachment.txt', contentType: 'text/plain', sizeBytes: 312 }],
    }),
    latencyMs: 118,
    apiKeyName: 'hameemWorkerService Prod',
    attemptCount: 1,
  },
];

const deliveryLogs: DeliveryLogEntry[] = [...seedLogs];

function interpolateTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key] ?? '';
    return escapeHtml(val);
  });
}

function authenticateApiKey(req: Request): ApiKeyEntry | null {
  const headerKey = req.header('X-Api-Key') || req.header('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!headerKey) return null;
  return apiKeys.find((k) => k.fullKey === headerKey.trim()) ?? null;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use('/api', (req: Request, res: Response, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).send();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));

  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      res.status(400).json({
        title: 'Invalid JSON Payload',
        status: 400,
        detail: 'Request body must be valid JSON matching the MailSendRequest schema.',
      });
      return;
    }
    next(err);
  });

  app.get('/api/v1/health', (_req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      runtime: 'Express API Simulation (.NET 8 Contract Mirror)',
      profilesCount: maskingProfiles.length,
      templatesCount: mailTemplates.length,
      totalDispatched: deliveryLogs.length,
    });
  });

  app.get('/api/v1/profiles', (_req: Request, res: Response) => {
    res.json(maskingProfiles);
  });

  app.post('/api/v1/profiles', (req: Request, res: Response) => {
    const { name, displayName, maskedAddress, replyTo, smtpAuthUser, defaultPriority, category, notes } =
      req.body as Partial<MaskingProfile>;

    if (!name?.trim() || !displayName?.trim() || !maskedAddress?.trim() || !isValidEmail(maskedAddress)) {
      res.status(400).json({ error: 'Valid profile name, display name, and masked email address are required.' });
      return;
    }

    if (replyTo && !isValidEmail(replyTo)) {
      res.status(400).json({ error: 'Reply-To address must be a valid email.' });
      return;
    }

    const newProfile: MaskingProfile = {
      id: `prof_${crypto.randomBytes(4).toString('hex')}`,
      name: name.trim(),
      displayName: displayName.trim(),
      maskedAddress: maskedAddress.trim().toLowerCase(),
      replyTo: (replyTo || maskedAddress).trim().toLowerCase(),
      smtpAuthUser: (smtpAuthUser || 'smtp-relay@hameemgroup.com').trim(),
      defaultPriority: defaultPriority || 'Normal',
      category: category || 'Notification',
      isDefault: false,
      verifiedDomain: true,
      notes: notes?.trim() || 'Custom developer masking profile.',
    };

    maskingProfiles.unshift(newProfile);
    res.status(201).json(newProfile);
  });

  app.delete('/api/v1/profiles/:id', (req: Request, res: Response) => {
    const idx = maskingProfiles.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Masking profile not found.' });
      return;
    }
    if (maskingProfiles[idx].isDefault) {
      res.status(400).json({ error: 'Cannot delete the default masking profile.' });
      return;
    }
    maskingProfiles.splice(idx, 1);
    res.status(204).send();
  });

  app.get('/api/v1/templates', (_req: Request, res: Response) => {
    res.json(mailTemplates);
  });

  app.get('/api/v1/keys', (_req: Request, res: Response) => {
    res.json(apiKeys);
  });

  app.post('/api/v1/keys', (req: Request, res: Response) => {
    const { name, serviceOwner, scopes } = req.body as {
      name?: string;
      serviceOwner?: string;
      scopes?: string[];
    };
    if (!name?.trim() || !serviceOwner?.trim()) {
      res.status(400).json({ error: 'Key name and service owner are required.' });
      return;
    }
    const generated = `hm_live_${crypto.randomBytes(10).toString('hex')}`;
    const entry: ApiKeyEntry = {
      id: `key_${crypto.randomBytes(4).toString('hex')}`,
      name: name.trim(),
      serviceOwner: serviceOwner.trim(),
      prefix: 'hm_live_',
      fullKey: generated,
      scopes: Array.isArray(scopes) && scopes.length > 0 ? scopes : ['mail:send'],
      createdAt: new Date().toISOString(),
      requestCount: 0,
    };
    apiKeys.unshift(entry);
    res.status(201).json(entry);
  });

  app.delete('/api/v1/keys/:id', (req: Request, res: Response) => {
    const idx = apiKeys.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'API key not found.' });
      return;
    }
    if (apiKeys.length <= 1) {
      res.status(400).json({ error: 'At least one active API key must remain.' });
      return;
    }
    apiKeys.splice(idx, 1);
    res.status(204).send();
  });

  app.get('/api/v1/logs', (req: Request, res: Response) => {
    const priorityFilter = req.query.priority as string | undefined;
    const categoryFilter = req.query.category as string | undefined;
    const search = (req.query.q as string | undefined)?.toLowerCase().trim();

    const filtered = deliveryLogs.filter((entry) => {
      if (priorityFilter && priorityFilter !== 'All' && entry.priority !== priorityFilter) return false;
      if (categoryFilter && categoryFilter !== 'All' && entry.category !== categoryFilter) return false;
      if (search) {
        const hay = [
          entry.subject,
          entry.maskedFrom,
          ...entry.to,
          ...entry.cc,
          entry.messageId,
          entry.apiKeyName,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json(filtered);
  });

  app.post('/api/v1/logs/:id/retry', (req: Request, res: Response) => {
    const log = deliveryLogs.find((l) => l.id === req.params.id);
    if (!log) {
      res.status(404).json({ error: 'Log entry not found.' });
      return;
    }
    log.attemptCount += 1;
    log.status = 'Delivered';
    log.timestamp = new Date().toISOString();
    log.latencyMs = Math.floor(75 + Math.random() * 85);
    res.json(log);
  });

  app.post('/api/v1/mail/send', (req: Request, res: Response) => {
    const startTime = Date.now();
    const matchedKey = authenticateApiKey(req);
    if (!matchedKey) {
      res.status(401).json({
        type: 'https://tools.ietf.org/html/rfc9110#section-15.5.2',
        title: 'Unauthorized',
        status: 401,
        detail: 'Missing or invalid X-Api-Key header. Select or copy an active developer API key.',
      });
      return;
    }

    const payload = req.body as MailSendRequest;
    const toList = (payload.to || []).map((e) => e.trim()).filter(Boolean);
    const ccList = (payload.cc || []).map((e) => e.trim()).filter(Boolean);
    const bccList = (payload.bcc || []).map((e) => e.trim()).filter(Boolean);

    if (toList.length === 0 || !toList.every(isValidEmail)) {
      res.status(400).json({
        title: 'Validation Failed',
        status: 400,
        detail: 'At least one valid recipient email in "to" is required.',
      });
      return;
    }

    if (![...ccList, ...bccList].every(isValidEmail)) {
      res.status(400).json({
        title: 'Validation Failed',
        status: 400,
        detail: 'All CC and BCC addresses must be valid email addresses.',
      });
      return;
    }

    if (payload.idempotencyKey?.trim()) {
      const existing = deliveryLogs.find(
        (l) => l.idempotencyKey && l.idempotencyKey === payload.idempotencyKey?.trim(),
      );
      if (existing) {
        res.status(200).json({
          deduplicated: true,
          message: 'Idempotency key matched an already dispatched message.',
          delivery: existing,
        });
        return;
      }
    }

    const profile =
      maskingProfiles.find((p) => p.id === payload.profileId) ??
      maskingProfiles.find((p) => p.isDefault) ??
      maskingProfiles[0];

    const displayName = (payload.fromDisplayName || profile.displayName).trim();
    const maskedAddress = (payload.fromMaskedAddress || profile.maskedAddress).trim();
    const replyTo = (payload.replyTo || profile.replyTo).trim();

    if (!isValidEmail(maskedAddress)) {
      res.status(400).json({
        title: 'Invalid Masking Address',
        status: 400,
        detail: 'Masked sender address must be a valid email (e.g. noreply@domain.com).',
      });
      return;
    }

    let finalSubject = (payload.subject || '').trim();
    let finalBody = payload.body || '';

    if (payload.templateId) {
      const tpl = mailTemplates.find((t) => t.id === payload.templateId);
      if (!tpl) {
        res.status(404).json({ title: 'Template Not Found', status: 404, detail: 'Unknown templateId.' });
        return;
      }
      const vars: Record<string, string> = {};
      for (const v of tpl.variables) {
        vars[v.key] = payload.templateVariables?.[v.key] ?? v.defaultValue;
      }
      if (!finalSubject) {
        finalSubject = tpl.subjectTemplate.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '');
      }
      finalBody = interpolateTemplate(tpl.htmlTemplate, vars);
    }

    if (!finalSubject) {
      res.status(400).json({
        title: 'Validation Failed',
        status: 400,
        detail: 'Email subject cannot be empty.',
      });
      return;
    }

    const priority: MailPriority = payload.priority || profile.defaultPriority || 'Normal';
    const category: MailCategory = payload.category || profile.category || 'Notification';
    const isHtml = payload.isHtml ?? true;
    const attachments = (payload.attachments || []).map((a) => ({
      fileName: a.fileName,
      contentType: a.contentType || 'application/octet-stream',
      sizeBytes: a.sizeBytes || (a.contentBase64 ? Math.ceil((a.contentBase64.length * 3) / 4) : 0),
    }));

    const domainPart = maskedAddress.split('@')[1] || 'domain.com';
    const messageId = `<${crypto.randomBytes(6).toString('hex')}.${Date.now()}@${domainPart}>`;
    const nowIso = new Date().toISOString();
    const dateStr = new Date().toUTCString();

    const mimeHeaders = buildMimeMessage({
      messageId,
      dateStr,
      displayName,
      maskedAddress,
      smtpEnvelopeFrom: profile.smtpAuthUser,
      replyTo,
      to: toList,
      cc: ccList,
      bcc: bccList,
      subject: finalSubject,
      priority,
      category,
      attachments,
    });

    const renderedHtml = isHtml
      ? finalBody
      : `<pre style="font-family: inherit; white-space: pre-wrap;">${escapeHtml(finalBody)}</pre>`;

    const simulatedLatency = Math.max(48, Date.now() - startTime + Math.floor(45 + Math.random() * 90));
    const entry: DeliveryLogEntry = {
      id: `log_${crypto.randomBytes(4).toString('hex')}`,
      messageId,
      idempotencyKey: payload.idempotencyKey?.trim() || undefined,
      timestamp: nowIso,
      status: payload.queueAsync ? 'Queued' : 'Delivered',
      priority,
      category,
      maskedFrom: `"${displayName}" <${maskedAddress}>`,
      smtpEnvelopeFrom: profile.smtpAuthUser,
      replyTo,
      to: toList,
      cc: ccList,
      bcc: bccList,
      subject: finalSubject,
      renderedHtml,
      isHtml,
      attachments,
      mimeHeaders,
      latencyMs: simulatedLatency,
      apiKeyName: matchedKey.name,
      attemptCount: 1,
    };

    matchedKey.lastUsedAt = nowIso;
    matchedKey.requestCount += 1;
    deliveryLogs.unshift(entry);

    if (payload.queueAsync) {
      setTimeout(() => {
        entry.status = 'Delivered';
      }, 900);
    }

    res.status(payload.queueAsync ? 202 : 200).json({
      deduplicated: false,
      status: entry.status,
      messageId: entry.messageId,
      maskedFrom: entry.maskedFrom,
      delivery: entry,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MailRelay .NET Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
