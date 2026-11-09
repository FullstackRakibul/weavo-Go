import { HttpErrorResponse } from '@angular/common/http';

/** Turns an upload/list failure into one plain sentence for the UI. */
export function describeFtpError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return navigator.onLine
        ? "Couldn't reach the file server. It may be down, or it's blocking requests from this site (CORS)."
        : "You're offline. Reconnect and retry.";
    }
    const serverMessage = extractMessage(err.error);
    if (serverMessage) return serverMessage;
    if (err.status === 413) return 'The file is larger than the server accepts.';
    if (err.status === 415) return "The server doesn't accept this file type.";
    if (err.status === 404) return 'Not found on the server.';
    return `The server returned an error (${err.status}).`;
  }
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Retry the upload.';
}

function extractMessage(body: unknown): string | null {
  if (typeof body === 'string') return body.trim() && body.length < 300 ? body.trim() : null;
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  for (const key of ['message', 'Message', 'title', 'error', 'detail']) {
    const value = b[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  const errors = b['errors'];
  if (typeof errors === 'object' && errors !== null) {
    const first = Object.values(errors as Record<string, unknown>)[0];
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0];
  }
  return null;
}
