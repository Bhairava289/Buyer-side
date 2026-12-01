import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { ValidationMessageComponent } from '../../../shared/components/validation-message.component';
import { InvalidFieldDirective } from '../../../shared/directives/invalid-field.directive';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, ValidationMessageComponent, InvalidFieldDirective],
  template: `
    <div class="auth-wrapper">
      <div class="card auth-card">
        <div class="card-body p-4">
          <h1 class="h4 mb-1 text-center">Welcome back</h1>
          <p class="text-muted text-center mb-4">Log in to see your cart and orders.</p>

          @if (reason() === 'expired') {
            <div class="alert alert-warning" role="alert">
              Your session has expired. Please log in again.
            </div>
          }
          @if (serverError()) {
            <div class="alert alert-danger" role="alert">{{ serverError() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="email">Email</label>
              <input id="email" type="email" class="form-control" formControlName="email"
                     autocomplete="email" placeholder="you@example.com" appInvalidField>
              <app-validation-message [control]="form.controls.email" label="Email" />
            </div>

            <div class="mb-4">
              <label class="form-label" for="password">Password</label>
              <div class="password-field">
                <input id="password" class="form-control" formControlName="password"
                       [type]="showPassword() ? 'text' : 'password'"
                       autocomplete="current-password" placeholder="Enter your password" appInvalidField>
                <button type="button" class="password-toggle"
                        [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                        [attr.aria-pressed]="showPassword()"
                        (click)="showPassword.set(!showPassword())">
                  @if (showPassword()) {
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  } @else {
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  }
                </button>
              </div>
              <app-validation-message [control]="form.controls.password" label="Password" />
            </div>

            <button type="submit" class="btn btn-primary w-100 login-btn" [disabled]="submitting()">
              @if (submitting()) {
                <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              }
              Login
            </button>
          </form>

          <p class="mt-4 mb-0 text-center text-muted">
            New here? <a class="auth-link" routerLink="/register">Create an account</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-wrapper {
      display: flex;
      justify-content: center;
      padding: 2rem 1rem;
    }

    .auth-card {
      width: 100%;
      max-width: 420px;
      border: 0;
      border-radius: 1rem;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.08);
    }

    .login-btn { padding: 0.7rem 1rem; font-weight: 600; }

    .auth-link {
      color: #5233e8;
      font-weight: 600;
      text-decoration: none;
    }
    .auth-link:hover { text-decoration: underline; }

    /* Password box with the eye button inside on the right */
    .password-field { position: relative; }

    .password-field .form-control { padding-right: 3rem; }

    .password-field .form-control.is-invalid,
    .password-field .form-control.ng-invalid.ng-touched {
      background-image: none;
    }

    .password-toggle {
      position: absolute;
      top: 50%;
      right: 0.5rem;
      transform: translateY(-50%);
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 0;
      border-radius: 0.5rem;
      background: transparent;
      color: #6c757d;
      cursor: pointer;
    }
    .password-toggle:hover { background: #e9ecef; color: #212529; }
    .password-toggle:focus-visible { outline: 2px solid #5233e8; outline-offset: 1px; }
  `,
})
export class LoginComponent {
  // Query params arrive as inputs because of withComponentInputBinding() in app.config.ts
  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly serverError = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.serverError.set('');
    const { email, password } = this.form.getRawValue();

    this.auth.login({ email: email.trim().toLowerCase(), password }).subscribe({
      next: () => this.router.navigateByUrl(this.safeReturnUrl()),
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        // json-server-auth answers 400 for unknown email or wrong password.
        // One message for both, so we do not reveal which emails exist.
        this.serverError.set(
          err.status === 400
            ? 'Wrong email or password.'
            : getErrorMessage(err, 'Login failed. Please try again.') ||
                'Login failed. Please try again.',
        );
      },
    });
  }

  /** Only allow redirects inside our own app (blocks "//evil.com"). */
  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/products';
  }
}