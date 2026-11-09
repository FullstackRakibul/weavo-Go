import { Injectable, signal } from '@angular/core';

export interface FtpToast {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

/**
 * Clipboard + toasts for FTP Clients. There is no app-wide toast service yet;
 * if one lands, point `toast()` at it and delete the outlet component.
 */
@Injectable({ providedIn: 'root' })
export class FtpFeedbackService {
  readonly toasts = signal<FtpToast[]>([]);
  private seq = 0;

  toast(message: string, tone: FtpToast['tone'] = 'success'): void {
    const id = ++this.seq;
    this.toasts.update((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => this.dismiss(id), tone === 'error' ? 5000 : 2400);
  }

  dismiss(id: number): void {
    this.toasts.update((t) => t.filter((x) => x.id !== id));
  }

  /** Copies text; resolves false if both clipboard paths fail. */
  async copy(text: string, toastMessage = 'Link copied'): Promise<boolean> {
    const ok = await writeClipboard(text);
    this.toast(ok ? toastMessage : "Couldn't copy. Select the text and copy it manually.", ok ? 'success' : 'error');
    return ok;
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the textarea path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
