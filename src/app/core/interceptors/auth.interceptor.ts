import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { API_ENDPOINTS } from '../config/api-endpoints';
import { AuthService } from '../services/auth.service';

/**
 * ONE place that:
 *  1. adds "Authorization: Bearer <token>" to every call to our API
 *  2. reacts to 401 (token missing/expired): clear session, go to login with a message
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isApiCall = req.url.startsWith(environment.apiUrl);
  const token = auth.token();

  const authReq =
    token && isApiCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      // login/register never mean "session expired", so skip them
      const isAuthCall = req.url === API_ENDPOINTS.login || req.url === API_ENDPOINTS.register;

      if (err instanceof HttpErrorResponse && err.status === 401 && isApiCall && !isAuthCall) {
        const returnUrl = router.url.startsWith('/login') ? '/products' : router.url;
        auth.logout();
        router.navigate(['/login'], { queryParams: { returnUrl, reason: 'expired' } });
      }
      return throwError(() => err); // still let the caller know the request failed
    }),
  );
};
