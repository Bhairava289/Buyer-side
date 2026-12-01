import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, forkJoin, map, of, tap, throwError } from 'rxjs';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { CartItem, NewCartItem } from '../models/cart.model';
import { Product } from '../models/product.model';
import { getErrorMessage } from '../utils/http-error';
import { AuthService } from './auth.service';

export const MAX_CART_QTY = 10;

/**
 * Cart state lives in signals; the /cart API is the saved copy.
 * Pattern for every change: call the API first, update the signal only when it succeeds,
 * so the screen never shows something the server does not have.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly _items = signal<CartItem[]>([]);
  readonly items = this._items.asReadonly();
  readonly loading = signal(this.auth.isLoggedIn());
  readonly error = signal('');

  /** Total pieces in the cart (shown in the header badge). */
  readonly count = computed(() => this._items().reduce((sum, i) => sum + i.quantity, 0));
  /** Grand total. Always derived from items, so it can never go out of sync. */
  readonly total = computed(() => this._items().reduce((sum, i) => sum + i.price * i.quantity, 0));

  constructor() {
    // Whenever the logged-in user changes: load that user's cart, or empty it on logout.
    effect(() => {
      const user = this.auth.user();
      untracked(() => {
        if (user) {
          this.load(user.id);
        } else {
          this._items.set([]);
          this.loading.set(false);
          this.error.set('');
        }
      });
    });
  }

  reload(): void {
    const user = this.auth.user();
    if (user) this.load(user.id);
  }

  add(product: Product, quantity: number): Observable<CartItem> {
    const user = this.auth.user();
    if (!user) {
      return throwError(() => new Error('Not logged in'));
    }

    const existing = this._items().find((i) => i.productId === product.id);
    if (existing) {
      return this.setQuantity(existing, existing.quantity + quantity);
    }

    const body: NewCartItem = {
      userId: user.id,
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: Math.min(Math.max(quantity, 1), MAX_CART_QTY),
    };
    return this.http
      .post<CartItem>(API_ENDPOINTS.cart, body)
      .pipe(tap((created) => this._items.update((list) => [...list, created])));
  }

  setQuantity(item: CartItem, quantity: number): Observable<CartItem> {
    const qty = Math.min(Math.max(quantity, 1), MAX_CART_QTY);
    return this.http.patch<CartItem>(`${API_ENDPOINTS.cart}/${item.id}`, { quantity: qty }).pipe(
      tap((updated) =>
        this._items.update((list) => list.map((i) => (i.id === updated.id ? updated : i))),
      ),
    );
  }

  remove(item: CartItem): Observable<unknown> {
    return this.http
      .delete<unknown>(`${API_ENDPOINTS.cart}/${item.id}`)
      .pipe(tap(() => this._items.update((list) => list.filter((i) => i.id !== item.id))));
  }

  /** Deletes every cart row of this user (used after a successful order). */
  clear(): Observable<void> {
    const items = this._items();
    if (items.length === 0) return of(undefined);

    return forkJoin(
      items.map((i) => this.http.delete<unknown>(`${API_ENDPOINTS.cart}/${i.id}`)),
    ).pipe(
      tap(() => this._items.set([])),
      map(() => undefined),
    );
  }

  private load(userId: number): void {
    this.loading.set(true);
    this.error.set('');
    this.http.get<CartItem[]>(API_ENDPOINTS.cart, { params: { userId } }).subscribe({
      next: (items) => {
        this._items.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(getErrorMessage(err, 'Could not load your cart.'));
        this.loading.set(false);
      },
    });
  }
}
