import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Order } from '../../../core/models/order.model';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { SpinnerComponent } from '../../../shared/components/spinner.component';

@Component({
  selector: 'app-my-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink, SpinnerComponent, EmptyStateComponent, ErrorStateComponent],
  template: `
    <div class="orders-page">
      <div class="page-head">
        <h1>My orders</h1>
        @if (!loading() && orders().length > 0) {
          <span class="count-pill">{{ orders().length }} {{ orders().length === 1 ? 'order' : 'orders' }}</span>
        }
      </div>

      @if (loading()) {
        <app-spinner message="Loading your orders..." />
      } @else if (error(); as message) {
        <app-error-state [message]="message" (retry)="load()" />
      } @else if (orders().length === 0) {
        <app-empty-state title="No orders yet" message="When you place an order it will show up here." icon="📦">
          <a class="primary-link" routerLink="/products">Start shopping</a>
        </app-empty-state>
      } @else {
        <div class="orders">
          @for (order of orders(); track order.id) {
            <article class="order">
              <header class="order-head">
                <div class="head-main">
                  <span class="order-id">Order #{{ order.id }}</span>
                  <span class="order-date">{{ order.createdAt | date: 'd MMM y, h:mm a' }}</span>
                </div>
                <span class="status">{{ order.status }}</span>
              </header>

              <ul class="items">
                @for (item of order.items; track item.productId) {
                  <li class="item">
                    <a class="thumb" [routerLink]="['/products', item.productId]" [attr.aria-label]="'View ' + item.name">
                      <img [src]="item.image" [alt]="item.name" loading="lazy">
                    </a>
                    <div class="item-info">
                      <a class="item-name" [routerLink]="['/products', item.productId]">{{ item.name }}</a>
                      <span class="item-meta">
                        {{ item.price | currency: 'INR' : 'symbol' : '1.0-0' }} &times; {{ item.quantity }}
                      </span>
                    </div>
                    <span class="item-price">{{ item.price * item.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                  </li>
                }
              </ul>

              <footer class="order-foot">
                <div class="address">
                  <span class="foot-label">Delivering to</span>
                  <span class="address-text">
                    {{ order.address.fullName }}, {{ order.address.addressLine }},
                    {{ order.address.city }}, {{ order.address.state }} - {{ order.address.pincode }}
                  </span>
                </div>
                <div class="total">
                  <span class="foot-label">{{ itemCount(order) }} {{ itemCount(order) === 1 ? 'item' : 'items' }} &middot; Total</span>
                  <span class="total-amount">{{ order.total | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                </div>
              </footer>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }

    .orders-page { max-width: 900px; margin: 0 auto; padding: 1rem 1rem 2rem; }

    .page-head { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; }
    .page-head h1 { font-size: 1.6rem; font-weight: 700; margin: 0; color: var(--ink, #0b1220); }
    .count-pill {
      background: #ede9fe;
      color: var(--brand, #5134e7);
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
    }

    .orders { display: grid; gap: 1.1rem; }

    .order {
      background: #fff;
      border-radius: 1rem;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
    }

    /* ---------- Header ---------- */
    .order-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.9rem 1.25rem;
      background: #f7f6ff;
      border-bottom: 1px solid #ece9fb;
    }
    .head-main { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 1rem; }
    .order-id { font-weight: 800; color: var(--ink, #0b1220); }
    .order-date { color: var(--muted, #6b7280); font-size: 0.9rem; }

    .status {
      background: #dcfce7;
      color: #15803d;
      font-size: 0.8rem;
      font-weight: 700;
      padding: 0.25rem 0.8rem;
      border-radius: 999px;
      white-space: nowrap;
    }

    /* ---------- Items ---------- */
    .items { list-style: none; margin: 0; padding: 0.5rem 1.25rem; }
    .item {
      display: grid;
      grid-template-columns: 56px minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.9rem;
      padding: 0.7rem 0;
    }
    .item + .item { border-top: 1px solid #f0f1f4; }

    .thumb {
      width: 56px;
      height: 56px;
      border-radius: 0.65rem;
      overflow: hidden;
      background: #f1f3f5;
      display: block;
    }
    .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }

    .item-info { display: flex; flex-direction: column; min-width: 0; }
    .item-name {
      color: var(--ink, #0b1220);
      font-weight: 600;
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .item-name:hover { color: var(--brand, #5134e7); }
    .item-meta { color: var(--muted, #6b7280); font-size: 0.85rem; }
    .item-price { font-weight: 700; white-space: nowrap; }

    /* ---------- Footer ---------- */
    .order-foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1.5rem;
      padding: 1rem 1.25rem;
      border-top: 1px dashed #d9dde3;
    }
    .address, .total { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
    .foot-label { color: var(--muted, #6b7280); font-size: 0.8rem; }
    .address-text { color: #374151; font-size: 0.9rem; line-height: 1.4; }
    .total { text-align: right; flex: 0 0 auto; }
    .total-amount { font-size: 1.3rem; font-weight: 800; color: var(--ink, #0b1220); }

    .primary-link {
      display: inline-block;
      background: var(--brand, #5134e7);
      color: #fff;
      font-weight: 700;
      text-decoration: none;
      padding: 0.7rem 1.25rem;
      border-radius: 0.7rem;
    }
    .primary-link:hover { background: var(--brand-dark, #3f2db8); color: #fff; }

    /* ---------- Phone ---------- */
    @media (max-width: 575.98px) {
      .orders-page { padding: 0.75rem 0.75rem 1.5rem; }
      .page-head h1 { font-size: 1.35rem; }
      .order-head, .items, .order-foot { padding-left: 1rem; padding-right: 1rem; }
      .order-foot { flex-direction: column; align-items: stretch; gap: 0.9rem; }
      .total { text-align: left; }
    }
  `,
})
export class MyOrdersComponent {
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);

  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  /** Total pieces in an order (sum of quantities). */
  protected itemCount(order: Order): number {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  load(): void {
    const user = this.auth.user();
    if (!user) return;

    this.loading.set(true);
    this.error.set('');
    this.orderService.getMyOrders(user.id).subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(getErrorMessage(err, 'Could not load your orders.'));
        this.loading.set(false);
      },
    });
  }
}