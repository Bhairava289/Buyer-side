import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { AuthResponse, LoginPayload, RegisterPayload, User } from '../models/user.model';

const TOKEN_KEY = 'buyer_token';
const USER_KEY = 'buyer_user';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (private mode etc.)
  }
}

function readUser(): User | null {
  const raw = readStorage(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

/**
 * Single source of truth for "who is logged in".
 * The token and user live in signals, and are mirrored in localStorage
 * so a page refresh keeps the session.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _token = signal<string | null>(readStorage(TOKEN_KEY));
  private readonly _user = signal<User | null>(readUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token() && !!this._user());

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(API_ENDPOINTS.register, payload)
      .pipe(tap((res) => this.saveSession(res)));
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(API_ENDPOINTS.login, payload)
      .pipe(tap((res) => this.saveSession(res)));
  }

  logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
    this._token.set(null);
    this._user.set(null);
  }

  /** Used by the async validator on the registration form. */
  emailExists(email: string): Observable<boolean> {
    return this.http
      .get<User[]>(API_ENDPOINTS.users, { params: { email } })
      .pipe(map((users) => users.length > 0));
  }

  private saveSession(res: AuthResponse): void {
    try {
      localStorage.setItem(TOKEN_KEY, res.accessToken);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    } catch {
      /* ignore: session still works until refresh */
    }
    this._token.set(res.accessToken);
    this._user.set(res.user);
  }
}
