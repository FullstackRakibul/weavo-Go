/**
 * Name sanitising for the upload name fields:
 * trim, collapse whitespace to "-", strip \ / : * ? " < > |, no extension.
 */
export function sanitizeName(input: string): string {
  return input
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
}

/** "My Photo (1).JPG" → "My-Photo-(1)" */
export function nameWithoutExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  const stem = dot > 0 ? fileName.slice(0, dot) : fileName;
  return sanitizeName(stem);
}

/** Folder names follow the same rules (they become a path segment on the server). */
export const sanitizeFolder = sanitizeName;
