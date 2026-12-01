import { ValidatorFn } from '@angular/forms';

/**
 * Min 8 characters, at least one number and one special character.
 * Empty value returns null: the "required" validator is responsible for that.
 */
export const passwordStrengthValidator: ValidatorFn = (control) => {
  const value: string = control.value ?? '';
  if (!value) return null;

  const strong = value.length >= 8 && /\d/.test(value) && /[^A-Za-z0-9\s]/.test(value);
  return strong ? null : { passwordStrength: true };
};
