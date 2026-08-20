import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideAngularModule,
  Mail,
  Lock,
  ArrowRight,
  User,
  Building2,
  Eye,
  EyeOff,
  AlertCircle,
  RotateCcw,
  Headset,
  Info,
  Activity,
  BarChart3,
  ShieldCheck,
} from 'lucide-angular';
import { AuthService, TokenExpiredError } from '../../core/auth/services/auth.service';

type LoginMethod = 'email' | 'employee_id';
type LoginStep = 'identifier' | 'password';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative min-h-screen w-full flex overflow-hidden bg-background font-sans">

      <!-- ═══ LEFT PANEL — Branding ═══ -->
      <div class="hidden lg:flex lg:w-[45%] xl:w-[40%] flex-col justify-between p-10 xl:p-14 relative z-10">

        <!-- WeavoGo Logo + Label -->
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <div class="w-full h-full rounded-full border-4 border-border bg-card flex items-center justify-center overflow-hidden">
              <img [src]="brandLogo" alt="Ha-Meem Group" class="h-8 w-auto object-contain" />
            </div>
          </div>
          <div>
            <!-- <span class="text-foreground text-lg font-bold tracking-tight">WeavoGo</span> -->
            <img src="{{weavoLogo}}" alt="" class="h-10 w-auto">
            <span class="block text-xs text-primary/70 font-medium -mt-0.5">Enterprise Suite</span>
          </div>
        </div>

        <!-- Tagline + Features -->
        <div class="space-y-10 -mt-8">
          <div class="space-y-4">
            <h1 class="text-3xl xl:text-4xl font-bold text-foreground leading-tight tracking-tight">
              Streamline Your Manufacturing Operations
            </h1>
            <p class="text-sm text-muted-foreground leading-relaxed max-w-md">
              Comprehensive enterprise platform for production management, quality control,
              inventory tracking, and workforce optimization.
            </p>
          </div>

          <div class="space-y-5">
            @for (feature of features; track feature.title) {
              <div class="flex items-start gap-3.5">
                <div class="w-5 h-5 rounded-full border-2 border-primary/50 flex items-center justify-center shrink-0 mt-0.5">
                  <div class="w-1.5 h-1.5 rounded-full bg-primary"></div>
                </div>
                <div>
                  <span class="text-sm font-semibold text-foreground">{{ feature.title }}</span>
                  <p class="text-xs text-muted-foreground mt-0.5">{{ feature.description }}</p>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Copyright -->
        <p class="text-[11px] text-muted-foreground/50 font-medium">
          © 2026 WeavoGo by RAS Tech Co. All rights reserved.
        </p>
      </div>

      <!-- ═══ RIGHT PANEL — Login Form ═══ -->
      <div class="flex-1 flex items-center justify-center relative z-10 bg-background lg:bg-muted/50">

        <div class="w-full max-w-sm px-6 animate-in fade-in zoom-in duration-500">

          <!-- Client Corporation Card -->
          <div class="flex flex-col items-center gap-2 py-5 px-6 mb-8 rounded-xl border border-border bg-card">
            <div class="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 p-0.5">
              <div class="w-full h-full rounded-[14px] bg-card flex items-center justify-center overflow-hidden">
                <img [src]="haMeemLogo" alt="Ha-Meem Group" class="h-8 w-auto object-contain" />
              </div>
            </div>
            <div class="text-center">
              <span class="text-sm font-bold text-foreground">Ha-Meem Group</span>
              <span class="block text-[11px] text-primary/60 font-medium">Manufacturing Division</span>
            </div>
          </div>

          <!-- Welcome Heading -->
          <div class="mb-6 space-y-1">
            <h2 class="text-xl font-bold text-foreground tracking-tight">Welcome back</h2>
            <p class="text-sm text-muted-foreground">Sign in to your account to continue</p>
          </div>

          <!-- Demo Credentials Card -->
          <div class="mb-6 p-3.5 rounded-lg border border-primary/15 bg-primary/5">
            <div class="flex items-start gap-2.5">
              <lucide-icon [img]="InfoIcon" class="w-4 h-4 text-primary/70 shrink-0 mt-0.5"></lucide-icon>
              <div class="space-y-1.5 min-w-0">
                <span class="text-xs font-semibold text-foreground/80">Demo Account</span>
                <p class="text-[11px] text-muted-foreground">Use these credentials to explore the platform</p>
                <div class="text-[11px] text-muted-foreground space-y-0.5">
                  <div>Email: <span class="text-primary/80 font-medium">admin&#64;calcifer.local</span></div>
                  <div>Password: <span class="text-primary/80 font-medium">Admin@12345</span></div>
                </div>
                <button
                  type="button"
                  (click)="autoFillDemo()"
                  class="text-[11px] text-primary hover:text-primary/80 font-medium cursor-pointer transition-colors">
                  Click to auto fill →
                </button>
              </div>
            </div>
          </div>

          <!-- Error Message -->
          @if (error()) {
            <div class="w-full mb-5 px-3 py-2.5 bg-destructive/10 border border-destructive/20 rounded-lg text-xs font-medium text-destructive flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
              <lucide-icon [img]="AlertCircleIcon" class="w-4 h-4 shrink-0"></lucide-icon>
              <span>{{ error() }}</span>
            </div>
          }

          <!-- Login Method Tabs -->
          @if (step() === 'identifier') {
            <div class="grid grid-cols-2 gap-1 p-1 bg-muted/50 rounded-lg border border-border mb-5">
              <button type="button" (click)="handleMethodChange('email')" [class]="getMethodButtonClass('email')">
                <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5"></lucide-icon>
                Email
              </button>
              <button type="button" (click)="handleMethodChange('employee_id')" [class]="getMethodButtonClass('employee_id')">
                <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5"></lucide-icon>
                Employee ID
              </button>
            </div>
          }

          <!-- Identifier Form -->
          @if (step() === 'identifier') {
            <form (ngSubmit)="handleIdentifierSubmit()" class="space-y-4 animate-in slide-in-from-right-4 duration-300 w-full">
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-muted-foreground ml-0.5">
                  {{ loginMethod() === 'email' ? 'Email address' : 'Employee ID' }}
                </label>
                <div class="relative group">
                  <div class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                    <lucide-icon [img]="loginMethod() === 'email' ? MailIcon : Building2Icon" class="w-4 h-4"></lucide-icon>
                  </div>
                  <input
                    [type]="loginMethod() === 'email' ? 'email' : 'text'"
                    [(ngModel)]="identifier"
                    name="identifier"
                    class="w-full h-11 pl-10 pr-4 rounded-lg border border-input bg-background focus:bg-background focus:border-primary focus:ring-1 focus:ring-ring outline-none transition-all text-sm text-foreground placeholder:text-muted-foreground/50"
                    [placeholder]="loginMethod() === 'email' ? 'Enter your email' : 'e.g. EMP-0001'"
                    required autofocus
                  />
                </div>
              </div>

              <button type="submit" [disabled]="loading()"
                class="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold text-sm transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-not-allowed">
                @if (loading()) {
                  <div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                } @else {
                  <span>Continue</span>
                  <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 group-hover:translate-x-1 transition-transform"></lucide-icon>
                }
              </button>
            </form>
          }

          <!-- Password Form -->
          @if (step() === 'password') {
            <form (ngSubmit)="handlePasswordSubmit()" class="space-y-4 animate-in slide-in-from-right-4 duration-300 w-full">
              <div class="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border">
                <div class="flex items-center gap-3 overflow-hidden">
                  <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <lucide-icon [img]="loginMethod() === 'email' ? MailIcon : UserIcon" class="w-4 h-4 text-primary"></lucide-icon>
                  </div>
                  <div class="flex flex-col truncate">
                    <span class="text-[10px] font-medium text-muted-foreground uppercase">Logging in as</span>
                    <span class="text-sm font-semibold text-foreground truncate">{{ identifier }}</span>
                  </div>
                </div>
                <button type="button" (click)="handleBackToIdentifier()"
                  class="text-xs text-primary hover:text-primary/80 font-medium hover:underline shrink-0 cursor-pointer">
                  Change
                </button>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-xs font-semibold text-muted-foreground ml-0.5">Password</label>
                  <a href="#" class="text-[11px] text-primary hover:text-primary/80 font-medium hover:underline">Forgot Password?</a>
                </div>
                <div class="relative group">
                  <div class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                    <lucide-icon [img]="LockIcon" class="w-4 h-4"></lucide-icon>
                  </div>
                  <input
                    [type]="showPassword() ? 'text' : 'password'"
                    [(ngModel)]="password"
                    name="password"
                    class="w-full h-11 pl-10 pr-10 rounded-lg border border-input bg-background focus:bg-background focus:border-primary focus:ring-1 focus:ring-ring outline-none transition-all text-sm text-foreground"
                    placeholder="Enter your password"
                    required autofocus
                  />
                  <button type="button" (click)="showPassword.set(!showPassword())"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                    <lucide-icon [img]="showPassword() ? EyeOffIcon : EyeIcon" class="w-4 h-4"></lucide-icon>
                  </button>
                </div>
              </div>

              <button type="submit" [disabled]="loading()"
                class="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold text-sm transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-not-allowed">
                @if (loading()) {
                  <div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                } @else {
                  <span>Sign in</span>
                  <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 group-hover:translate-x-1 transition-transform"></lucide-icon>
                }
              </button>
            </form>
          }

          <!-- Footer -->
          <p class="mt-8 text-center text-[11px] text-muted-foreground/50 font-medium">
            Secure enterprise authentication powered by WeavoGo
          </p>

        </div>
      </div>

      <!-- Help FAB -->
      <button class="fixed bottom-5 right-5 w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-all z-50 cursor-pointer">
        <lucide-icon [img]="HeadsetIcon" class="w-4 h-4"></lucide-icon>
      </button>

      <!-- ═══ Token Expired Modal ═══ -->
      @if (expiredTokenDate(); as expiredAt) {
        <div
          class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50 animate-in fade-in"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="token-expired-title"
          (click)="dismissExpiredWarning()">
          <div
            class="w-full max-w-md rounded-xl border border-destructive/20 bg-card shadow-2xl animate-in zoom-in duration-300"
            (click)="$event.stopPropagation()">

            <div class="flex items-start gap-4 p-6">
              <div class="w-11 h-11 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                <lucide-icon [img]="AlertCircleIcon" class="w-5 h-5 text-destructive"></lucide-icon>
              </div>
              <div class="space-y-2 min-w-0">
                <h3 id="token-expired-title" class="text-base font-bold text-foreground">
                  Session token expired
                </h3>
                <p class="text-sm text-muted-foreground leading-relaxed">
                  The server issued a token that had already expired, so your session
                  could not be started.
                </p>
                <div class="pt-1">
                  <span class="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                    Valid until
                  </span>
                  <p class="text-sm font-mono font-semibold text-destructive mt-0.5">
                    {{ formatExpiry(expiredAt) }}
                  </p>
                </div>
                <p class="text-xs text-muted-foreground/80 pt-1">
                  Please contact your system administrator — the server clock or token
                  lifetime may be misconfigured.
                </p>
              </div>
            </div>

            <div class="flex justify-end gap-2 px-6 py-4 border-t border-border bg-muted/30 rounded-b-xl">
              <button
                type="button"
                (click)="dismissExpiredWarning()"
                class="h-9 px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold transition-all cursor-pointer">
                Dismiss
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      @keyframes fade-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      @keyframes zoom-in {
        from {
          transform: scale(0.95);
        }
        to {
          transform: scale(1);
        }
      }

      @keyframes slide-in-from-right-4 {
        from {
          transform: translateX(16px);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes slide-in-from-top-1 {
        from {
          transform: translateY(-4px);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }

      .animate-in {
        animation-fill-mode: both;
      }

      .fade-in {
        animation: fade-in 0.5s ease-out;
      }
      .zoom-in {
        animation: zoom-in 0.5s ease-out;
      }
      .slide-in-from-right-4 {
        animation: slide-in-from-right-4 0.3s ease-out;
      }
      .slide-in-from-top-1 {
        animation: slide-in-from-top-1 0.2s ease-out;
      }
      .duration-500 {
        animation-duration: 0.5s;
      }
      .duration-300 {
        animation-duration: 0.3s;
      }
    `,
  ],
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // State
  loginMethod = signal<LoginMethod>('email');
  step = signal<LoginStep>('identifier');
  identifier = 'admin@calcifer.local';
  password = '';
  showPassword = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);
  expiredTokenDate = signal<Date | null>(null);

  // Assets
  brandLogo = 'assets/logo/weavo-go.png';
  haMeemLogo = 'assets/images/ha-meem-group.png';
  weavoLogo = 'assets/logo/WeavoGo-full.png';


  // Icons
  readonly MailIcon = Mail;
  readonly LockIcon = Lock;
  readonly ArrowRightIcon = ArrowRight;
  readonly UserIcon = User;
  readonly Building2Icon = Building2;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly AlertCircleIcon = AlertCircle;
  readonly RotateCcwIcon = RotateCcw;
  readonly HeadsetIcon = Headset;
  readonly InfoIcon = Info;
  readonly ActivityIcon = Activity;
  readonly BarChart3Icon = BarChart3;
  readonly ShieldCheckIcon = ShieldCheck;

  // Left panel features
  readonly features = [
    { title: 'Real-time Monitoring', description: 'Track production lines, quality metrics, and inventory in real-time' },
    { title: 'Advanced Analytics', description: 'Data-driven insights for informed decision making' },
    { title: 'Compliance Ready', description: 'Built-in tools for regulatory compliance and auditing' },
  ];

  getMethodButtonClass(method: LoginMethod): string {
    const isActive = this.loginMethod() === method;
    return `flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${isActive
      ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
      : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
      }`;
  }

  handleMethodChange(method: LoginMethod): void {
    this.loginMethod.set(method);
    this.step.set('identifier');
    this.error.set(null);
    this.password = '';

    // Set default demo creds for convenience based on method
    if (method === 'email') {
      this.identifier = 'admin@calcifer.local';
    } else {
      this.identifier = 'EMP-0001';
    }
  }

  handleIdentifierSubmit(): void {
    this.error.set(null);

    // Just proceed to password step
    // Real validation happens on the backend during password submission
    if (!this.identifier || this.identifier.trim().length === 0) {
      this.error.set(
        this.loginMethod() === 'email'
          ? 'Please enter your email address'
          : 'Please enter your employee ID',
      );
      return;
    }

    this.step.set('password');
  }

  handlePasswordSubmit(): void {
    if (!this.identifier || !this.password) return;

    this.loading.set(true);
    this.error.set(null);

    // Use the real AuthService login with the selected method
    this.authService.login(this.identifier, this.password, this.loginMethod()).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        if (err instanceof TokenExpiredError) {
          this.expiredTokenDate.set(err.expiredAt);
          this.error.set('Session token expired. See details above.');
        } else {
          this.error.set(err.message || 'Invalid password. Please try again.');
        }
        this.loading.set(false);
      },
    });
  }

  /**
   * Format an expiry date as 'YYYY-dd-mm hh:mm:ss' in local time.
   */
  formatExpiry(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const year = date.getFullYear();
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    return `${year}-${day}-${month} ${time}`;
  }

  dismissExpiredWarning(): void {
    this.expiredTokenDate.set(null);
  }

  handleBackToIdentifier(): void {
    this.step.set('identifier');
    this.error.set(null);
    this.password = '';
  }

  autoFillDemo(): void {
    this.loginMethod.set('email');
    this.identifier = 'admin@calcifer.local';
    this.password = 'Admin@12345';
    this.step.set('password');
    this.error.set(null);
  }
}
