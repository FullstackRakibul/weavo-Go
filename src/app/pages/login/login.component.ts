import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideAngularModule, Mail, Lock, ArrowRight, User,
  Building2, Eye, EyeOff, AlertCircle, RotateCcw, Headset
} from 'lucide-angular';
import { AuthService } from '../../core/auth/services/auth.service';

type LoginMethod = 'email' | 'employee_id';
type LoginStep = 'identifier' | 'password';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-background font-sans">
      <!-- Background Image with Overlay -->
      <div class="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1537832816519-689ad163238b?q=80&w=2059&auto=format&fit=crop"
          alt="Apparel Manufacturing Factory"
          class="w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-black/60 backdrop-blur-[2px]"></div>
      </div>

      <!-- Login Card -->
      <div class="relative z-10 w-full max-w-sm px-4 animate-in fade-in zoom-in duration-500">
        <div class="bg-background/95 backdrop-blur-md border border-border/50 shadow-2xl rounded-2xl p-6 md:p-8 flex flex-col justify-center">

          <!-- Header Section -->
          <div class="flex flex-col items-center mb-8 w-full">
            <!-- Ha-Meem Branding -->
            <div class="flex flex-col items-center gap-1 mb-6">
              <img
                [src]="haMeemLogo"
                alt="Ha-Meem Group"
                class="h-12 w-auto object-contain mix-blend-multiply dark:mix-blend-screen dark:invert"
              />
              <span class="text-xl font-bold tracking-tight text-foreground">
                Ha-Meem Group
              </span>
            </div>

            <!-- Welcome Text -->
            <div class="w-full text-left space-y-1">
              <h3 class="text-2xl font-bold text-foreground tracking-tight">Welcome</h3>
              <div class="flex items-center justify-start gap-1.5 text-sm text-muted-foreground">
                <span>Log in to</span>
                <img
                  [src]="weavoLogo"
                  alt="WeavoGo"
                  class="h-3.5 w-auto object-contain mix-blend-multiply dark:mix-blend-screen dark:invert opacity-80"
                />
                <span> to continue.</span>
              </div>
            </div>
          </div>

          <!-- Error Message -->
          @if (error()) {
            <div class="w-full mb-6 px-3 py-2.5 bg-destructive/10 border border-destructive/20 rounded-lg text-xs font-medium text-destructive flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
              <lucide-icon [img]="AlertCircleIcon" class="w-4 h-4 shrink-0"></lucide-icon>
              <span>{{ error() }}</span>
            </div>
          }

          <!-- Login Method Tabs -->
          @if (step() === 'identifier') {
            <div class="grid grid-cols-2 gap-1 p-1 bg-muted/50 rounded-lg border border-border/50 mb-6">
              <button
                type="button"
                (click)="handleMethodChange('email')"
                [class]="getMethodButtonClass('email')"
              >
                <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5"></lucide-icon>
                Email
              </button>
              <button
                type="button"
                (click)="handleMethodChange('employee_id')"
                [class]="getMethodButtonClass('employee_id')"
              >
                <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5"></lucide-icon>
                Employee ID
              </button>
            </div>
          }

          <!-- Identifier Form -->
          @if (step() === 'identifier') {
            <form (ngSubmit)="handleIdentifierSubmit()" class="space-y-5 animate-in slide-in-from-right-4 duration-300 w-full">
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
                  {{ loginMethod() === 'email' ? 'Email Address' : 'Employee ID' }}
                </label>
                <div class="relative group">
                  <div class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                    <lucide-icon
                      [img]="loginMethod() === 'email' ? MailIcon : Building2Icon"
                      class="w-4 h-4"
                    ></lucide-icon>
                  </div>
                  <input
                    [type]="loginMethod() === 'email' ? 'email' : 'text'"
                    [(ngModel)]="identifier"
                    name="identifier"
                    class="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background/50 focus:bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-sm placeholder:text-muted-foreground/50"
                    [placeholder]="loginMethod() === 'email' ? 'admin@weavogo.com' : 'e.g. EMP-0001'"
                    required
                    autofocus
                  />
                </div>
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="w-full h-11 mt-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-medium text-sm transition-all shadow-md flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed"
              >
                @if (loading()) {
                  <div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                } @else {
                  <span>Continue</span>
                  <lucide-icon
                    [img]="ArrowRightIcon"
                    class="w-4 h-4 group-hover:translate-x-1 transition-transform"
                  ></lucide-icon>
                }
              </button>
            </form>
          }

          <!-- Password Form -->
          @if (step() === 'password') {
            <form (ngSubmit)="handlePasswordSubmit()" class="space-y-5 animate-in slide-in-from-right-4 duration-300 w-full">
              <!-- User Identity Display -->
              <div class="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border/50">
                <div class="flex items-center gap-3 overflow-hidden">
                  <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <lucide-icon
                      [img]="loginMethod() === 'email' ? MailIcon : UserIcon"
                      class="w-4 h-4 text-primary"
                    ></lucide-icon>
                  </div>
                  <div class="flex flex-col truncate">
                    <span class="text-xs font-medium text-muted-foreground uppercase">Logging in as</span>
                    <span class="text-sm font-semibold truncate">{{ identifier }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="handleBackToIdentifier()"
                  class="text-xs text-primary hover:text-primary/80 font-medium hover:underline shrink-0"
                >
                  Change
                </button>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
                    Password
                  </label>
                  <a
                    href="#"
                    class="text-xs text-primary hover:text-primary/80 font-medium hover:underline"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div class="relative group">
                  <div class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                    <lucide-icon [img]="LockIcon" class="w-4 h-4"></lucide-icon>
                  </div>
                  <input
                    [type]="showPassword() ? 'text' : 'password'"
                    [(ngModel)]="password"
                    name="password"
                    class="w-full h-11 pl-10 pr-10 rounded-lg border border-border bg-background/50 focus:bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-sm"
                    placeholder="••••••••"
                    required
                    autofocus
                  />
                  <button
                    type="button"
                    (click)="showPassword.set(!showPassword())"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <lucide-icon
                      [img]="showPassword() ? EyeOffIcon : EyeIcon"
                      class="w-4 h-4"
                    ></lucide-icon>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="w-full h-11 mt-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-medium text-sm transition-all shadow-md flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed"
              >
                @if (loading()) {
                  <div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                } @else {
                  <span>Sign In</span>
                  <lucide-icon
                    [img]="ArrowRightIcon"
                    class="w-4 h-4 group-hover:translate-x-1 transition-transform"
                  ></lucide-icon>
                }
              </button>
            </form>
          }

          <!-- Footer -->
          <div class="mt-8 pt-6 border-t border-border/40 w-full text-center space-y-6">
            <div class="flex items-center justify-center gap-4 text-xs text-muted-foreground font-medium">
              <a
                href="#"
                class="hover:text-foreground transition-colors flex items-center gap-1.5"
              >
                <lucide-icon [img]="RotateCcwIcon" class="w-3.5 h-3.5"></lucide-icon>
                Recover Account
              </a>
              <span class="text-border/60">|</span>
              <a
                href="#"
                class="hover:text-foreground transition-colors flex items-center gap-1.5"
              >
                <lucide-icon [img]="HeadsetIcon" class="w-3.5 h-3.5"></lucide-icon>
                Contact Support
              </a>
            </div>

            <div class="flex flex-col items-center gap-3">
              <div class="flex items-center justify-center gap-2">
                <span class="text-xs text-muted-foreground font-normal">
                  Powered by
                </span>
                <div class="w-6 h-6 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    [src]="brandLogo"
                    alt="RAS Tech Logo"
                    class="w-5 h-5 object-contain mix-blend-multiply dark:mix-blend-screen dark:invert scale-[1.6]"
                  />
                </div>
                <div class="flex flex-col items-start leading-tight">
                  <span class="text-sm font-bold text-foreground tracking-tight">
                    RAS Tech Co.
                  </span>
                  <span class="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">
                    The Digital Heart of Apparel.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes zoom-in {
      from { transform: scale(0.95); }
      to { transform: scale(1); }
    }

    @keyframes slide-in-from-right-4 {
      from { transform: translateX(16px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }

    @keyframes slide-in-from-top-1 {
      from { transform: translateY(-4px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .animate-in {
      animation-fill-mode: both;
    }

    .fade-in { animation: fade-in 0.5s ease-out; }
    .zoom-in { animation: zoom-in 0.5s ease-out; }
    .slide-in-from-right-4 { animation: slide-in-from-right-4 0.3s ease-out; }
    .slide-in-from-top-1 { animation: slide-in-from-top-1 0.2s ease-out; }
    .duration-500 { animation-duration: 0.5s; }
    .duration-300 { animation-duration: 0.3s; }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // State
  loginMethod = signal<LoginMethod>('email');
  step = signal<LoginStep>('identifier');
  identifier = 'admin@weavogo.com';
  password = '';
  showPassword = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);

  // Assets
  brandLogo = 'assets/images/brand-logo.png';
  haMeemLogo = 'assets/images/hameem-logo.png';
  weavoLogo = 'assets/images/weavo-logo.png';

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

  getMethodButtonClass(method: LoginMethod): string {
    const isActive = this.loginMethod() === method;
    return `flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
      isActive
        ? 'bg-background text-foreground shadow-sm ring-1 ring-border/50'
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
      this.identifier = 'admin@weavogo.com';
    } else {
      this.identifier = 'EMP-0001';
    }
  }

  handleIdentifierSubmit(): void {
    this.error.set(null);
    this.loading.set(true);

    // Simulate identifier validation
    setTimeout(() => {
      let isValid = false;

      if (this.loginMethod() === 'email') {
        isValid = this.identifier.includes('@') && this.identifier === 'admin@weavogo.com';
      } else {
        isValid = this.identifier.length > 3 &&
                 (this.identifier === 'EMP-0001' || this.identifier.startsWith('EMP-'));
      }

      if (isValid) {
        this.step.set('password');
        this.loading.set(false);
      } else {
        this.loading.set(false);
        this.error.set(
          this.loginMethod() === 'email'
            ? 'Account not found. Please check your email.'
            : 'Employee ID not found.'
        );
      }
    }, 600);
  }

  handlePasswordSubmit(): void {
    if (!this.identifier || !this.password) return;

    this.loading.set(true);
    this.error.set(null);

    // Use the real AuthService login
    this.authService.login(this.identifier, this.password).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.error.set(err.message || 'Invalid password. Please try again.');
        this.loading.set(false);
      }
    });
  }

  handleBackToIdentifier(): void {
    this.step.set('identifier');
    this.error.set(null);
    this.password = '';
  }
}