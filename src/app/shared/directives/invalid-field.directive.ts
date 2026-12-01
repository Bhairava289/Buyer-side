import { Directive, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Adds Bootstrap's "is-invalid" (red border) to an input when its control is invalid
 * AND the user touched it. Saves writing [class.is-invalid]="..." on every input.
 *
 *   <input formControlName="email" appInvalidField>
 *   <input formControlName="confirmPassword" [appInvalidField]="['passwordMismatch']">
 */
@Directive({
  selector: '[appInvalidField]',
  host: { '[class.is-invalid]': 'isInvalid()' },
})
export class InvalidFieldDirective {
  private readonly ngControl = inject(NgControl, { self: true });
  readonly groupErrors = input<string[] | ''>('', { alias: 'appInvalidField' });

  isInvalid(): boolean {
    const control = this.ngControl.control;
    if (!control || !(control.touched || control.dirty)) return false;

    const extra = Array.isArray(this.groupErrors()) ? (this.groupErrors() as string[]) : [];
    const hasGroupError = extra.some((key) => !!control.parent?.hasError(key));
    return control.invalid || hasGroupError;
  }
}
