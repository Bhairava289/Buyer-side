import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { ValidationMessageComponent } from '../../../shared/components/validation-message.component';
import { InvalidFieldDirective } from '../../../shared/directives/invalid-field.directive';
import { passwordMatchValidator } from '../../../shared/validators/password-match.validator';
import { passwordStrengthValidator } from '../../../shared/validators/password-strength.validator';
import { uniqueEmailValidator } from '../validators/unique-email.validator';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, ValidationMessageComponent, InvalidFieldDirective],
  template: `
    <div class="auth-wrapper">
      <div class="card auth-card auth-card--wide">
        <div class="card-body p-4">
          <h1 class="h4 mb-1">Create your account</h1>
          <p class="text-muted mb-4">Join to save your cart and track your orders.</p>

          @if (serverError()) {
            <div class="alert alert-danger" role="alert">{{ serverError() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="name">Full name</label>
              <input id="name" type="text" class="form-control" formControlName="name"
                     autocomplete="name" appInvalidField>
              <app-validation-message [control]="form.controls.name" label="Name" />
            </div>

            <div class="mb-3">
              <label class="form-label" for="email">Email</label>
              <input id="email" type="email" class="form-control" formControlName="email"
                     autocomplete="email" appInvalidField>
              <app-validation-message [control]="form.controls.email" label="Email" />
            </div>

            <div class="mb-3">
              <label class="form-label" for="mobile">Mobile number</label>
              <input id="mobile" type="tel" class="form-control" formControlName="mobile"
                     autocomplete="tel" inputmode="numeric" maxlength="10" appInvalidField>
              <app-validation-message [control]="form.controls.mobile" label="Mobile number"
                [messages]="{ pattern: 'Enter a valid 10-digit mobile number' }" />
            </div>

            <div class="mb-3">
              <label class="form-label" for="password">Password</label>
              <div class="password-field">
                <input id="password" class="form-control" formControlName="password"
                       [type]="showPassword() ? 'text' : 'password'"
                       autocomplete="new-password" appInvalidField>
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

              <ul class="password-rules">
                @for (rule of passwordRules(); track rule.label) {
                  <li [class.met]="rule.met">
                    <span aria-hidden="true">{{ rule.met ? '✓' : '○' }}</span> {{ rule.label }}
                  </li>
                }
              </ul>
              <app-validation-message [control]="form.controls.password" label="Password" />
            </div>

            <div class="mb-4">
              <label class="form-label" for="confirmPassword">Confirm password</label>
              <div class="password-field">
                <input id="confirmPassword" class="form-control" formControlName="confirmPassword"
                       [type]="showConfirm() ? 'text' : 'password'"
                       autocomplete="new-password" [appInvalidField]="['passwordMismatch']">
                <button type="button" class="password-toggle"
                        [attr.aria-label]="showConfirm() ? 'Hide password' : 'Show password'"
                        [attr.aria-pressed]="showConfirm()"
                        (click)="showConfirm.set(!showConfirm())">
                  @if (showConfirm()) {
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
              <app-validation-message [control]="form.controls.confirmPassword" label="Confirm password"
                [groupErrors]="['passwordMismatch']" />
            </div>

            <button type="submit" class="btn btn-primary w-100 register-btn" [disabled]="submitting()">
              @if (submitting()) {
                <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              }
              Create account
            </button>
          </form>

          <p class="mt-3 mb-0 text-center">
            Already have an account? <a routerLink="/login">Login</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: `
    /* Password box with the eye button inside on the right */
    .password-field { position: relative; }

    .password-field .form-control {
      padding-right: 3rem;            /* room for the icon so text never runs under it */
    }

    /* Bootstrap draws its own red icon on the right of invalid inputs; hide it here */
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

    /* Live password rules */
    .password-rules {
      list-style: none;
      margin: 0.5rem 0 0;
      padding: 0;
      font-size: 0.85rem;
      color: #6c757d;
    }
    .password-rules li { display: flex; gap: 0.4rem; align-items: center; }
    .password-rules li.met { color: #198754; font-weight: 500; }

    .register-btn { padding: 0.7rem 1rem; font-weight: 600; }
  `,
})
export class RegisterComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly submitting = signal(false);
  protected readonly serverError = signal('');
  protected readonly showPassword = signal(false);
  protected readonly showConfirm = signal(false);

  protected readonly form = this.fb.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email], [uniqueEmailValidator(this.auth)]],
      mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      password: ['', [Validators.required, passwordStrengthValidator]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordMatchValidator] },
  );

  /** Used by the checklist under the password box. Re-evaluated as the user types. */
  protected passwordRules(): { label: string; met: boolean }[] {
    const value = this.form.controls.password.value;
    return [
      { label: 'At least 8 characters', met: value.length >= 8 },
      { label: 'One number', met: /\d/.test(value) },
      { label: 'One special character', met: /[^A-Za-z0-9\s]/.test(value) },
    ];
  }

  submit(): void {
    this.form.markAllAsTouched();

    if (this.form.pending) {
      this.notify.info('Checking your email. Please try again in a moment.');
      return;
    }
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.serverError.set('');
    const { name, email, mobile, password } = this.form.getRawValue();

    this.auth
      .register({ name: name.trim(), email: email.trim().toLowerCase(), mobile, password })
      .subscribe({
        next: () => {
          this.notify.success('Account created. Welcome!');
          this.router.navigateByUrl('/products');
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          const apiMessage = typeof err.error === 'string' ? err.error : '';
          this.serverError.set(
            err.status === 400 && apiMessage
              ? apiMessage
              : getErrorMessage(err, 'Registration failed. Please try again.') ||
                  'Registration failed. Please try again.',
          );
        },
      });
  }
}