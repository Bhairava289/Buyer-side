import { Component, computed, effect, input, signal } from '@angular/core';
import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Shows the first validation error of a form control.
 * Written ONCE and reused in every form instead of copying @if blocks into templates.
 *
 *   <app-validation-message [control]="form.controls.email" label="Email" />
 *
 * groupErrors: names of form-level errors that belong to this field
 * (e.g. ['passwordMismatch'] for the confirm password field).
 * messages: optional per-field text override, e.g. { pattern: 'Enter 10 digits' }.
 */
@Component({
  selector: 'app-validation-message',
  template: `
    @if (message(); as text) {
      <div class="invalid-feedback d-block">{{ text }}</div>
    } @else if (control().pending) {
      <div class="form-text">Checking...</div>
    }
  `,
})
export class ValidationMessageComponent {
  readonly control = input.required<AbstractControl>();
  readonly label = input('This field');
  readonly groupErrors = input<string[]>([]);
  readonly messages = input<Record<string, string>>({});

  /** Bumped on every control event so the computed below re-runs (works with or without zone.js). */
  private readonly tick = signal(0);

  readonly message = computed(() => {
    this.tick();
    const control = this.control();

    const errors: ValidationErrors = { ...(control.errors ?? {}) };
    for (const key of this.groupErrors()) {
      const groupError = control.parent?.errors?.[key];
      if (groupError) errors[key] = groupError;
    }

    const keys = Object.keys(errors);
    if (keys.length === 0 || !(control.touched || control.dirty)) {
      return '';
    }
    return this.textFor(keys[0], errors);
  });

  constructor() {
    effect((onCleanup) => {
      const control = this.control();
      const bump = () => this.tick.update((n) => n + 1);

      const subs = [control.events.subscribe(bump)];
      if (control.parent) subs.push(control.parent.events.subscribe(bump));
      onCleanup(() => subs.forEach((s) => s.unsubscribe()));
    });
  }

  private textFor(key: string, errors: ValidationErrors): string {
    const custom = this.messages()[key];
    if (custom) return custom;

    const label = this.label();
    switch (key) {
      case 'required':
        return `${label} is required`;
      case 'email':
        return 'Enter a valid email address';
      case 'minlength':
        return `${label} must be at least ${errors['minlength'].requiredLength} characters`;
      case 'maxlength':
        return `${label} must be at most ${errors['maxlength'].requiredLength} characters`;
      case 'min':
        return `${label} must be at least ${errors['min'].min}`;
      case 'max':
        return `${label} must be at most ${errors['max'].max}`;
      case 'pattern':
        return `${label} is not in a valid format`;
      case 'emailTaken':
        return 'This email is already registered';
      case 'passwordMismatch':
        return 'Passwords do not match';
      case 'passwordStrength':
        return 'Use at least 8 characters, including one number and one special character';
      default:
        return `${label} is invalid`;
    }
  }
}
