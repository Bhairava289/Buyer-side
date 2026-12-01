import { HttpErrorResponse } from '@angular/common/http';

/**
 * Turns any HTTP error into a short, friendly sentence.
 * One place = the same wording everywhere (Task 8).
 *
 * 401 returns '' on purpose: the interceptor already redirects to the
 * login page with a message, so components should not show a second one.
 */
export function getErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err instanceof HttpErrorResponse) {
    switch (err.status) {
      case 0:
        return 'Cannot reach the server. Check your connection and make sure the API is running.';
      case 401:
        return '';
      case 403:
        return 'You are not allowed to access this.';
      case 404:
        return 'We could not find what you were looking for.';
      default:
        if (err.status >= 500) {
          return 'The server had a problem. Please try again later.';
        }
    }
  }
  return fallback;
}
