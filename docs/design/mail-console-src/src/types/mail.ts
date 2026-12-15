export type MailPriority = 'Critical' | 'High' | 'Normal' | 'Low';
export type MailCategory = 'Important' | 'Notification' | 'Compliance' | 'Transactional';
export type DeliveryStatus = 'Delivered' | 'Queued' | 'Retrying' | 'Failed';

export interface MaskingProfile {
  id: string;
  name: string;
  displayName: string;
  maskedAddress: string;
  replyTo: string;
  smtpAuthUser: string;
  defaultPriority: MailPriority;
  category: MailCategory;
  isDefault: boolean;
  verifiedDomain: boolean;
  notes: string;
}

export interface MailAttachmentInput {
  fileName: string;
  contentType: string;
  contentBase64?: string;
  sizeBytes: number;
}

export interface MailTemplate {
  id: string;
  name: string;
  category: MailCategory;
  defaultPriority: MailPriority;
  description: string;
  subjectTemplate: string;
  variables: {
    key: string;
    label: string;
    defaultValue: string;
  }[];
  htmlTemplate: string;
}

export interface MailSendRequest {
  profileId?: string;
  fromDisplayName?: string;
  fromMaskedAddress?: string;
  replyTo?: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body?: string;
  isHtml: boolean;
  priority: MailPriority;
  category: MailCategory;
  templateId?: string;
  templateVariables?: Record<string, string>;
  attachments?: MailAttachmentInput[];
  idempotencyKey?: string;
  queueAsync?: boolean;
}

export interface DeliveryLogEntry {
  id: string;
  messageId: string;
  idempotencyKey?: string;
  timestamp: string;
  status: DeliveryStatus;
  priority: MailPriority;
  category: MailCategory;
  maskedFrom: string;
  smtpEnvelopeFrom: string;
  replyTo?: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  renderedHtml: string;
  isHtml: boolean;
  attachments: { fileName: string; contentType: string; sizeBytes: number }[];
  mimeHeaders: string;
  latencyMs: number;
  apiKeyName: string;
  attemptCount: number;
  errorMessage?: string;
}

export interface ApiKeyEntry {
  id: string;
  name: string;
  serviceOwner: string;
  prefix: string;
  fullKey: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string;
  requestCount: number;
}
