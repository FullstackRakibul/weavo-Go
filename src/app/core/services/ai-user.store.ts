import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AiUser } from '../models/ai-chat.models';

/**
 * AI User Store
 *
 * Simple BehaviorSubject-based store for the RabbitIC AI backend
 * auth token and username. Persisted to localStorage under a
 * separate key (`ai_user`) so it doesn't collide with the main
 * WeavoGo auth.
 */
@Injectable({ providedIn: 'root' })
export class AiUserStore {
  private readonly STORAGE_KEY = 'ai_user';
  private userSubject = new BehaviorSubject<AiUser | null>(null);
  readonly user$ = this.userSubject.asObservable();

  constructor() {
    this.restore();
  }

  /** Restore user from localStorage on app load */
  private restore(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.userSubject.next(JSON.parse(stored));
      }
    } catch {
      localStorage.removeItem(this.STORAGE_KEY);
    }
  }

  /** Persist and publish a new user */
  setUser(user: AiUser): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  /** Clear persisted user and reset to null */
  clearUser(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.userSubject.next(null);
  }

  /** Synchronous snapshot of the current user (or null) */
  get currentUser(): AiUser | null {
    return this.userSubject.value;
  }
}
