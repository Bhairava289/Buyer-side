import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { CartItem } from '../../core/models/cart.model';
import { CartService, MAX_CART_QTY } from '../../core/services/cart.service';
import { NotificationService } from '../../core/services/notification.service';
import { getErrorMessage } from '../../core/utils/http-error';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state.component';
import { SpinnerComponent } from '../../shared/components/spinner.component';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink, SpinnerComponent, EmptyStateComponent, ErrorStateComponent],
  template: `
    <div class="cart-page">
      <div class="cart-head">
        <h1>Your cart</h1>
        @if (!cart.loading() && cart.items().length > 0) {
          <span class="count-pill">{{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'items' }}</span>
        }
      </div>

      @if (cart.loading()) {
        <app-spinner message="Loading your cart..." />
      } @else if (cart.error(); as message) {
        <app-error-state [message]="message" (retry)="cart.reload()" />
      } @else if (cart.items().length === 0) {
        <app-empty-state title="Your cart is empty" message="Add something you like and it will show up here." icon="🛒">
          <a class="shop-btn" routerLink="/products">Browse products</a>
        </app-empty-state>
      } @else {
        <div class="layout">
          <!-- Items -->
          <ul class="items">
            @for (item of cart.items(); track item.id) {
              <li class="item" [class.busy]="busyId() === item.id">
                <a class="thumb" [routerLink]="['/products', item.productId]" [attr.aria-label]="'View ' + item.name">
                  <img [src]="item.image" [alt]="item.name" loading="lazy">
                </a>

                <div class="info">
                  <a class="name" [routerLink]="['/products', item.productId]">{{ item.name }}</a>
                  <span class="unit">{{ item.price | currency: 'INR' : 'symbol' : '1.0-0' }} each</span>
                </div>

                <div class="qty-control" role="group" [attr.aria-label]="'Quantity of ' + item.name">
                  <button type="button" aria-label="Decrease quantity"
                          [disabled]="busyId() === item.id || item.quantity <= 1"
                          (click)="change(item, -1)">&minus;</button>
                  <span aria-live="polite">{{ item.quantity }}</span>
                  <button type="button" aria-label="Increase quantity"
                          [disabled]="busyId() === item.id || item.quantity >= maxQty"
                          (click)="change(item, 1)">+</button>
                </div>

                <div class="line">
                  <span class="line-total">{{ item.price * item.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                  <button type="button" class="remove" [disabled]="busyId() === item.id"
                          [attr.aria-label]="'Remove ' + item.name" (click)="remove(item)">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>
                    </svg>
                    Remove
                  </button>
                </div>
              </li>
            }
          </ul>

          <!-- Summary -->
          <aside class="summary" aria-label="Order summary">
            <h2>Order summary</h2>

            <div class="row-line">
              <span>Subtotal ({{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'items' }})</span>
              <span>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            </div>
            <div class="row-line">
              <span>Delivery</span>
              <span class="free">Free</span>
            </div>

            <div class="row-line total">
              <span>Grand total</span>
              <span>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            </div>

            <a class="checkout-btn" routerLink="/orders/checkout">Proceed to checkout</a>
            <a class="continue" routerLink="/products">&larr; Continue shopping</a>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }

    .cart-page { max-width: 1100px; margin: 0 auto; padding: 1rem 1rem 2rem; }

    .cart-head { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; }
    .cart-head h1 { font-size: 1.6rem; font-weight: 700; margin: 0; color: var(--ink, #0b1220); }
    .count-pill {
      background: #ede9fe;
      color: var(--brand, #5134e7);
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
    }

    /* ---------- Two columns: items | summary ---------- */
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 340px;
      gap: 1.5rem;
      align-items: start;
    }

    /* ---------- Items ---------- */
    .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.9rem; }

    .item {
      display: grid;
      grid-template-columns: 88px minmax(0, 1fr) auto auto;   /* image | info | qty | total */
      align-items: center;
      gap: 1rem;
      background: #fff;
      border-radius: 1rem;
      padding: 0.9rem 1.1rem;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
      transition: opacity 0.15s ease;
    }
    .item.busy { opacity: 0.6; }

    .thumb {
      width: 88px;
      height: 88px;
      border-radius: 0.75rem;
      overflow: hidden;
      background: #f1f3f5;
      display: block;
    }
    .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }

    .info { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
    .name {
      color: var(--ink, #0b1220);
      font-weight: 650;
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .name:hover { color: var(--brand, #5134e7); }
    .unit { color: var(--muted, #6b7280); font-size: 0.875rem; }

    /* Quantity  [ - 1 + ] */
    .qty-control {
      display: inline-flex;
      align-items: center;
      border: 1px solid #d9dde3;
      border-radius: 0.6rem;
      overflow: hidden;
      background: #fff;
    }
    .qty-control button {
      width: 34px;
      height: 34px;
      padding: 0;
      border: 0;
      background: #f3f4f6;
      color: #111827;
      font-size: 1.1rem;
      font-weight: 600;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .qty-control button:hover:not(:disabled) { background: #e5e7eb; }
    .qty-control button:disabled { opacity: 0.4; cursor: not-allowed; }
    .qty-control span { min-width: 38px; text-align: center; font-weight: 600; }

    .line { display: flex; flex-direction: column; align-items: flex-end; gap: 0.2rem; min-width: 96px; }
    .line-total { font-weight: 700; font-size: 1.05rem; color: var(--ink, #0b1220); }

    .remove {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      border: 0;
      background: transparent;
      color: #b42318;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 0.15rem 0.3rem;
      border-radius: 0.4rem;
      cursor: pointer;
    }
    .remove:hover:not(:disabled) { background: #fee2e2; }
    .remove:disabled { opacity: 0.5; cursor: not-allowed; }

    /* ---------- Summary ---------- */
    .summary {
      position: sticky;
      top: 90px;                       /* stays visible under the header while scrolling */
      background: #fff;
      border-radius: 1rem;
      padding: 1.25rem;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
    }
    .summary h2 { font-size: 1.1rem; font-weight: 700; margin: 0 0 1rem; color: var(--ink, #0b1220); }

    .row-line {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      color: #4b5563;
      padding: 0.35rem 0;
    }
    .free { color: #15803d; font-weight: 600; }

    .row-line.total {
      color: var(--ink, #0b1220);
      font-size: 1.15rem;
      font-weight: 800;
      border-top: 1px dashed #d9dde3;
      margin-top: 0.6rem;
      padding-top: 0.9rem;
    }

    .checkout-btn,
    .shop-btn {
      display: block;
      text-align: center;
      background: var(--brand, #5134e7);
      color: #fff;
      font-weight: 700;
      text-decoration: none;
      padding: 0.8rem 1rem;
      border-radius: 0.7rem;
      transition: background 0.2s ease;
    }
    .checkout-btn { margin-top: 1.1rem; }
    .shop-btn { display: inline-block; }
    .checkout-btn:hover, .shop-btn:hover { background: var(--brand-dark, #3f2db8); color: #fff; }
    .checkout-btn:focus-visible, .shop-btn:focus-visible { outline: 3px solid rgba(81, 52, 231, 0.45); outline-offset: 2px; }

    .continue {
      display: block;
      text-align: center;
      margin-top: 0.9rem;
      color: var(--brand, #5134e7);
      font-weight: 600;
      text-decoration: none;
    }
    .continue:hover { text-decoration: underline; }

    /* ---------- Tablet: summary goes below the items ---------- */
    @media (max-width: 991.98px) {
      .layout { grid-template-columns: 1fr; }
      .summary { position: static; }
    }

    /* ---------- Phone: image + info on top, qty and total underneath ---------- */
    @media (max-width: 575.98px) {
      .cart-page { padding: 0.75rem 0.75rem 1.5rem; }
      .cart-head h1 { font-size: 1.35rem; }

      .item {
        grid-template-columns: 72px minmax(0, 1fr);
        grid-template-areas:
          'thumb info'
          'qty   line';
        gap: 0.75rem 0.9rem;
        padding: 0.8rem;
      }
      .thumb { grid-area: thumb; width: 72px; height: 72px; }
      .info { grid-area: info; }
      .qty-control { grid-area: qty; justify-self: start; }
      .line { grid-area: line; flex-direction: row; align-items: center; justify-content: flex-end; gap: 0.75rem; }
      .name { white-space: normal; }
    }
  `,
})
export class CartComponent {
  protected readonly cart = inject(CartService);
  private readonly notify = inject(NotificationService);

  protected readonly maxQty = MAX_CART_QTY;
  /** id of the row currently being updated (its buttons are disabled meanwhile). */
  protected readonly busyId = signal<number | null>(null);

  change(item: CartItem, delta: number): void {
    const quantity = item.quantity + delta;
    if (quantity < 1 || quantity > MAX_CART_QTY) return;
    this.run(item.id, this.cart.setQuantity(item, quantity));
  }

  remove(item: CartItem): void {
    this.run(item.id, this.cart.remove(item));
  }

  private run(id: number, request: Observable<unknown>): void {
    this.busyId.set(id);
    request.subscribe({
      next: () => this.busyId.set(null),
      error: (err) => {
        this.busyId.set(null);
        this.notify.error(getErrorMessage(err, 'Could not update your cart.'));
      },
    });
  }
}