import { Injectable, signal, effect, computed } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeColor = 'blue' | 'purple' | 'green' | 'orange' | 'slate';

export interface ThemeConfig {
  mode: ThemeMode;
  color: ThemeColor;
  radius: '0' | '0.3' | '0.5' | '0.75' | '1.0'; // rem
  font: 'inter' | 'system' | 'roboto';
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // Theme state
  private theme = signal<ThemeConfig>({
    mode: 'light',
    color: 'blue',
    radius: '0.5',
    font: 'inter'
  });

  /** The OS colour scheme, kept in a signal so 'system' mode follows changes to it. */
  private readonly systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly systemPrefersDark = signal(this.systemQuery.matches);

  // Computed effective theme (light/dark based on system)
  readonly effectiveMode = computed(() => {
    const mode = this.theme().mode;
    if (mode !== 'system') return mode;
    return this.systemPrefersDark() ? 'dark' : 'light';
  });

  // CSS Variables for dynamic theming
  readonly cssVariables = computed(() => ({
    '--primary-hue': this.getColorHue(this.theme().color),
    '--radius': `${this.theme().radius}rem`,
    '--font-family': this.getFontFamily(this.theme().font)
  }));

  constructor() {
    // Apply theme on changes
    effect(() => {
      this.applyTheme();
    });

    // Listen to system theme changes
    this.systemQuery.addEventListener('change', (e) => this.systemPrefersDark.set(e.matches));
  }

  private applyTheme(): void {
    const root = document.documentElement;
    const vars = this.cssVariables();
    // Apply CSS variables
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    // Apply dark/light class
    root.classList.remove('light', 'dark');
    root.classList.add(this.effectiveMode());
    // Update PrimeNG theme
    this.updatePrimeNGTheme();
  }

  private updatePrimeNGTheme(): void {
    const linkId = 'primeng-theme';
    let link = document.getElementById(linkId) as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    const theme = this.effectiveMode() === 'dark' ? 'lara-dark-blue' : 'lara-light-blue';
    link.href = `https://cdn.jsdelivr.net/npm/primeng/resources/themes/${theme}/theme.css`;
  }

  private getColorHue(color: ThemeColor): string {
    const hues = {
      blue: '212',
      purple: '271',
      green: '142',
      orange: '24',
      slate: '215'
    };
    return hues[color];
  }

  private getFontFamily(font: string): string {
    const fonts = {
      inter: '"Inter", system-ui, sans-serif',
      system: 'system-ui, -apple-system, sans-serif',
      roboto: '"Roboto", system-ui, sans-serif'
    };
    return fonts[font as keyof typeof fonts];
  }

  // Public API
  getTheme() {
    return this.theme.asReadonly();
  }

  setMode(mode: ThemeMode) {
    this.theme.update(t => ({ ...t, mode }));
  }

  setColor(color: ThemeColor) {
    this.theme.update(t => ({ ...t, color }));
  }

  setRadius(radius: ThemeConfig['radius']) {
    this.theme.update(t => ({ ...t, radius }));
  }

  setFont(font: ThemeConfig['font']) {
    this.theme.update(t => ({ ...t, font }));
  }

  toggleDarkMode() {
    const current = this.effectiveMode();
    this.setMode(current === 'dark' ? 'light' : 'dark');
  }
}
