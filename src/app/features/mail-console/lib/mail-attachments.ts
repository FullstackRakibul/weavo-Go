/**
 * The one list of attachment types Mail Console accepts. mail-api keeps the
 * same list on its side and also checks each file's first bytes.
 * Macro files (docm, xlsm, pptm) are allowed on purpose (open item 6).
 */

export type AttachmentKind = 'pdf' | 'ole' | 'zip' | 'rtf' | 'text';

/** Extension → the kind of first bytes the file must start with. */
export const ALLOWED_ATTACHMENTS: Readonly<Record<string, AttachmentKind>> = {
  pdf: 'pdf',
  // Word
  doc: 'ole',
  docx: 'zip',
  docm: 'zip',
  rtf: 'rtf',
  odt: 'zip',
  // Excel
  xls: 'ole',
  xlsx: 'zip',
  xlsm: 'zip',
  xlsb: 'zip',
  csv: 'text',
  ods: 'zip',
  // PowerPoint
  ppt: 'ole',
  pptx: 'zip',
  pptm: 'zip',
  odp: 'zip',
  // Text
  txt: 'text',
};

export const ALLOWED_EXTENSIONS: readonly string[] = Object.keys(ALLOWED_ATTACHMENTS);

/** `accept` value for a file input. */
export const ATTACHMENT_ACCEPT = ALLOWED_EXTENSIONS.map((e) => '.' + e).join(',');

/** Lower-case extension without the dot, or '' when there is none. */
export function extensionOf(fileName: string): string {
  const name = cleanFileName(fileName);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

export function isAllowedAttachment(fileName: string): boolean {
  return extensionOf(fileName) in ALLOWED_ATTACHMENTS;
}

/** The file name without any path or control characters. */
export function cleanFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? '';
  return base.replace(/[\u0000-\u001f\u007f]/g, '').trim();
}

/** True when the first bytes match the kind its extension promises. */
export function bytesMatch(kind: AttachmentKind, head: Uint8Array): boolean {
  const starts = (sig: number[]) => sig.every((b, i) => head[i] === b);
  switch (kind) {
    case 'pdf':
      return starts([0x25, 0x50, 0x44, 0x46]); // %PDF
    case 'ole':
      return starts([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'zip':
      return starts([0x50, 0x4b, 0x03, 0x04]); // PK..
    case 'rtf':
      return starts([0x7b, 0x5c, 0x72, 0x74, 0x66]); // {\rtf
    case 'text':
      return !head.includes(0);
  }
}

/** "12 KB", "3.4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
