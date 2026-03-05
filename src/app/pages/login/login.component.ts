import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule, Mail, Lock, LogIn } from 'lucide-angular';
import { AuthService } from '../../core/auth/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div class="w-full max-w-md p-8 bg-card rounded-2xl shadow-xl border border-border/50">
        <!-- Logo & Title -->
        <div class="text-center mb-8">
          <div class="flex justify-center mb-4">
            <img src="assets/logo/weavo-go.png" alt="WeavoGo" class="w-16 h-16 rounded-full border-2 border-primary/20">
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-foreground">WeavoGo ERP</h1>
          <p class="text-sm text-muted-foreground mt-1">Sign in to access the platform</p>
        </div>

        <!-- Error Message -->
        @if (error()) {
          <div class="mb-4 p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive">
            {{ error() }}
          </div>
        }

        <!-- Login Form -->
        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="email" class="block text-sm font-medium text-foreground mb-1.5">Email</label>
            <div class="relative">
              <lucide-icon [img]="MailIcon" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"></lucide-icon>
              <input
                id="email"
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="admin@weavogo.com"
                class="w-full pl-10 pr-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all"
              />
            </div>
          </div>

          <div>
            <label for="password" class="block text-sm font-medium text-foreground mb-1.5">Password</label>
            <div class="relative">
              <lucide-icon [img]="LockIcon" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"></lucide-icon>
              <input
                id="password"
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="••••••••"
                class="w-full pl-10 pr-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full py-2.5 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            @if (loading()) {
              <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
              <span>Signing in...</span>
            } @else {
              <lucide-icon [img]="LogInIcon" class="w-4 h-4"></lucide-icon>
              <span>Sign in</span>
            }
          </button>
        </form>

        <!-- Demo Hint -->
        <div class="mt-6 text-center text-xs text-muted-foreground/60">
          <p>Demo credentials: admin@weavogo.com / password</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal<string | null>(null);

  readonly MailIcon = Mail;
  readonly LockIcon = Lock;
  readonly LogInIcon = LogIn;

  onSubmit(): void {
    if (!this.email || !this.password) return;

    this.loading.set(true);
    this.error.set(null);

    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.error.set(err.message || 'Invalid email or password');
        this.loading.set(false);
      }
    });
  }
}