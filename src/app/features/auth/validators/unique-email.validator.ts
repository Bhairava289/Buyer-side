import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

/**
 * Async validator: asks the API if the email is already registered.
 * - timer(400) = wait 400 ms after the last key press (debounce).
 *   Angular cancels the previous validation when the value changes,
 *   so only the last value reaches the API.
 * - If the API fails we return null (valid): the server will still reject
 *   a duplicate when the form is submitted, so we do not block the user.
 */
export function uniqueEmailValidator(auth: AuthService): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const email = String(control.value ?? '').trim().toLowerCase();
    if (!email) return of(null);

    return timer(400).pipe(
      switchMap(() => auth.emailExists(email)),
      map((exists) => (exists ? { emailTaken: true } : null)),
      catchError(() => of(null)),
    );
  };
}
