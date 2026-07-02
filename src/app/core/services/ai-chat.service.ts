import { Injectable, inject, NgZone } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, Subject, switchMap, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AiUserStore } from './ai-user.store';
import { AiAuthService } from './ai-auth.service';
import { AiConversation } from '../models/ai-chat.models';

/**
 * AI Chat Service
 *
 * Handles all RabbitIC chat operations:
 * - List/Get/Delete conversations (via HttpClient with manual auth header)
 * - List available Ollama models
 * - Send a message with streaming response (via native fetch + ReadableStream)
 *
 * Uses HttpClient for non-streaming calls with manual Bearer token injection
 * (bypasses the existing AuthInterceptor which only handles WeavoGo tokens).
 */
@Injectable({ providedIn: 'root' })
export class AiChatService {
  private readonly http = inject(HttpClient);
  private readonly userStore = inject(AiUserStore);
  private readonly authService = inject(AiAuthService);
  private readonly ngZone = inject(NgZone);
  private readonly aiApiUrl = environment.aiApiUrl;

  // ─── Private helpers ────────────────────────────────────────────

  /** Build Authorization header from the AI user store */
  private getAuthHeaders(): HttpHeaders {
    const user = this.userStore.currentUser;
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (user?.token) {
      headers = headers.set('Authorization', `Bearer ${user.token}`);
    }
    return headers;
  }

  // ─── Models ─────────────────────────────────────────────────────

  /** List available Ollama models */
  listModels(): Observable<string[]> {
    return this.authService.ensureAuthenticated().pipe(
      switchMap(() =>
        this.http.get<{ models: { name: string }[] }>(`${this.aiApiUrl}/models`, {
          headers: this.getAuthHeaders(),
        })
      ),
      map((res) => (res.models ?? []).map((m) => m.name))
    );
  }

  // ─── Conversations ──────────────────────────────────────────────

  /** Get all conversations for the authenticated user */
  listConversations(): Observable<AiConversation[]> {
    return this.authService.ensureAuthenticated().pipe(
      switchMap(() =>
        this.http.get<AiConversation[]>(`${this.aiApiUrl}/conversations`, {
          headers: this.getAuthHeaders(),
        })
      )
    );
  }

  /** Get a single conversation with its messages */
  getConversation(id: number): Observable<AiConversation> {
    return this.authService.ensureAuthenticated().pipe(
      switchMap(() =>
        this.http.get<AiConversation>(`${this.aiApiUrl}/conversations/${id}`, {
          headers: this.getAuthHeaders(),
        })
      )
    );
  }

  /** Delete a conversation */
  deleteConversation(id: number): Observable<void> {
    return this.authService.ensureAuthenticated().pipe(
      switchMap(() =>
        this.http.delete<void>(`${this.aiApiUrl}/conversations/${id}`, {
          headers: this.getAuthHeaders(),
        })
      )
    );
  }

  // ─── Streaming Chat ─────────────────────────────────────────────

  /**
   * Send a message and receive a streamed response.
   *
   * Uses native `fetch` because Angular HttpClient does not support
   * streaming ReadableStream responses.
   *
   * Returns:
   *  - stream$: Observable<string> — emits each token as it arrives
   *  - conversationId$: Observable<number | null> — emits the conversation
   *    ID once (from the X-Conversation-Id response header)
   */
  sendMessage(
    message: string,
    model: string,
    conversationId?: number
  ): { stream$: Observable<string>; conversationId$: Observable<number | null> } {
    const streamSubject = new Subject<string>();
    const conversationIdSubject = new Subject<number | null>();

    this.authService.ensureAuthenticated().subscribe({
      next: (authRes) => {
        const token = authRes.token;
        if (!token) {
          const err = new Error('Not authenticated with AI backend');
          streamSubject.error(err);
          conversationIdSubject.error(err);
          return;
        }

        const url = `${this.aiApiUrl}/chat`;
        const body = { conversationId, model, message };

        // fetch() + ReadableStream reads are native promises/microtasks that
        // Zone.js does not reliably track, so emissions below are forced back
        // into the Angular zone — otherwise no change-detection tick gets
        // scheduled and the UI only repaints on the next unrelated event.
        fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        })
          .then(async (response) => {
            if (!response.ok) {
              const errText = await response.text();
              throw new Error(errText || `Chat request failed (${response.status})`);
            }

            // Extract conversation ID from response header
            const convIdHeader = response.headers.get('X-Conversation-Id');
            this.ngZone.run(() => {
              conversationIdSubject.next(convIdHeader ? parseInt(convIdHeader, 10) : null);
              conversationIdSubject.complete();
            });

            // Read the streaming body
            const reader = response.body?.getReader();
            if (!reader) {
              throw new Error('No response body');
            }

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              buffer += decoder.decode(value, { stream: true });

              // The stream is newline-delimited JSON.
              // Each line is a complete JSON object with { message: { content: "token" } }
              const lines = buffer.split('\n');
              buffer = lines.pop() || ''; // Keep incomplete last line for next chunk

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                  const parsed = JSON.parse(trimmed);
                  const tokenContent = parsed?.message?.content;
                  if (typeof tokenContent === 'string') {
                    this.ngZone.run(() => streamSubject.next(tokenContent));
                  }
                } catch {
                  // Ignore malformed JSON lines (shouldn't happen normally)
                }
              }
            }

            // Process any remaining buffer
            if (buffer.trim()) {
              try {
                const parsed = JSON.parse(buffer.trim());
                const tokenContent = parsed?.message?.content;
                if (typeof tokenContent === 'string') {
                  this.ngZone.run(() => streamSubject.next(tokenContent));
                }
              } catch {
                // Ignore
              }
            }

            this.ngZone.run(() => streamSubject.complete());
          })
          .catch((err) => {
            this.ngZone.run(() => {
              streamSubject.error(err);
              if (!conversationIdSubject.closed) {
                conversationIdSubject.error(err);
              }
            });
          });
      },
      error: (err) => {
        streamSubject.error(err);
        if (!conversationIdSubject.closed) {
          conversationIdSubject.error(err);
        }
      }
    });

    return {
      stream$: streamSubject.asObservable(),
      conversationId$: conversationIdSubject.asObservable(),
    };
  }
}
