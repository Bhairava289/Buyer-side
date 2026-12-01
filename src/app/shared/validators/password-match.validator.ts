import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Custom GROUP validator: it is placed on the whole form (not on one field)
 * because it needs to compare two fields. Re-runs whenever either field changes.
 */
export const passwordMatchValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;

  // If confirm is empty, "required" already complains, so do not double up.
  return confirm && password !== confirm ? { passwordMismatch: true } : null;
};
