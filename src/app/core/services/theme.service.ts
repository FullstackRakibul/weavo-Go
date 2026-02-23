import { Injectable, signal, effect, computed } from '@angular/core';
import { ThemeMode } from '../models/theme.model';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly THEME_KEY = 'weavogo-theme-preference';

  /** The user-selected theme mode */
  readonly themeMode = signal<ThemeMode>(this.getStoredTheme());

  /** The resolved theme after evaluating 'system' preference */
  readonly effectiveTheme = computed<'light' | 'dark'>(() => {
    const mode = this.themeMode();
    if (mode === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return mode;
  });

  constructor() {
    // Apply theme + persist whenever themeMode changes
    effect(() => {
      const mode = this.themeMode();
      this.applyTheme(mode);
      localStorage.setItem(this.THEME_KEY, mode);
    });

    // Listen for OS-level preference changes when in 'system' mode
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (this.themeMode() === 'system') {
        this.applyTheme('system');
      }
    });
  }

  /** Sets the theme mode (light, dark, or system) */
  setTheme(mode: ThemeMode) {
    this.themeMode.set(mode);
  }

  /** Toggles the .dark class on <html> based on resolved theme */
  private applyTheme(mode: ThemeMode) {
    const root = document.documentElement;
    let isDark = false;

    if (mode === 'system') {
      isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    } else {
      isDark = mode === 'dark';
    }

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }

  private getStoredTheme(): ThemeMode {
    const stored = localStorage.getItem(this.THEME_KEY) as ThemeMode;
    return stored || 'system';
  }
}
