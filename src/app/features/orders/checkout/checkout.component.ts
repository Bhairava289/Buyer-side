import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { NewOrder } from '../../../core/models/order.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { SpinnerComponent } from '../../../shared/components/spinner.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message.component';
import { InvalidFieldDirective } from '../../../shared/directives/invalid-field.directive';

@Component({
  selector: 'app-checkout',
  imports: [
    CurrencyPipe,
    RouterLink,
    ReactiveFormsModule,
    SpinnerComponent,
    EmptyStateComponent,
    ValidationMessageComponent,
    InvalidFieldDirective,
  ],
  template: `
    <div class="checkout-page">
      <div class="page-head">
        <h1>Checkout</h1>
        <a class="back-link" routerLink="/cart">&larr; Back to cart</a>
      </div>

      @if (cart.loading()) {
        <app-spinner message="Loading your cart..." />
      } @else if (cart.items().length === 0) {
        <app-empty-state title="Nothing to check out" message="Your cart is empty." icon="🛒">
          <a class="primary-link" routerLink="/products">Browse products</a>
        </app-empty-state>
      } @else {
        <div class="layout">
          <!-- Delivery address -->
          <section class="panel">
            <h2>Delivery address</h2>
            <p class="sub">Where should we deliver your order?</p>

            <form [formGroup]="form" (ngSubmit)="placeOrder()" novalidate id="checkout-form">
              <div class="fields">
                <div class="field span-3">
                  <label class="form-label" for="fullName">Full name</label>
                  <input id="fullName" class="form-control" formControlName="fullName"
                         autocomplete="name" appInvalidField>
                  <app-validation-message [control]="form.controls.fullName" label="Full name" />
                </div>

                <div class="field span-3">
                  <label class="form-label" for="mobile">Mobile number</label>
                  <input id="mobile" class="form-control" formControlName="mobile" inputmode="numeric"
                         maxlength="10" autocomplete="tel" appInvalidField>
                  <app-validation-message [control]="form.controls.mobile" label="Mobile number"
                    [messages]="{ pattern: 'Enter a valid 10-digit mobile number' }" />
                </div>

                <div class="field span-6">
                  <label class="form-label" for="addressLine">Address</label>
                  <textarea id="addressLine" rows="2" class="form-control" formControlName="addressLine"
                            autocomplete="street-address" placeholder="House no., street, area"
                            appInvalidField></textarea>
                  <app-validation-message [control]="form.controls.addressLine" label="Address" />
                </div>

                <div class="field span-2">
                  <label class="form-label" for="city">City</label>
                  <input id="city" class="form-control" formControlName="city"
                         autocomplete="address-level2" appInvalidField>
                  <app-validation-message [control]="form.controls.city" label="City" />
                </div>

                <div class="field span-2">
                  <label class="form-label" for="state">State</label>
                  <input id="state" class="form-control" formControlName="state"
                         autocomplete="address-level1" appInvalidField>
                  <app-validation-message [control]="form.controls.state" label="State" />
                </div>

                <div class="field span-2">
                  <label class="form-label" for="pincode">Pincode</label>
                  <input id="pincode" class="form-control" formControlName="pincode" inputmode="numeric"
                         maxlength="6" autocomplete="postal-code" appInvalidField>
                  <app-validation-message [control]="form.controls.pincode" label="Pincode"
                    [messages]="{ pattern: 'Enter a valid 6-digit pincode' }" />
                </div>
              </div>
            </form>
          </section>

          <!-- Order summary -->
          <aside class="panel summary" aria-label="Order summary">
            <h2>Order summary</h2>

            <ul class="lines">
              @for (item of cart.items(); track item.id) {
                <li class="line">
                  <img [src]="item.image" [alt]="item.name" loading="lazy">
                  <div class="line-info">
                    <span class="line-name">{{ item.name }}</span>
                    <span class="line-qty">Qty {{ item.quantity }}</span>
                  </div>
                  <span class="line-price">{{ item.price * item.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                </li>
              }
            </ul>

            <div class="row-line">
              <span>Subtotal</span>
              <span>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            </div>
            <div class="row-line">
              <span>Delivery</span>
              <span class="free">Free</span>
            </div>
            <div class="row-line total">
              <span>Total</span>
              <span>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            </div>

            <button type="submit" form="checkout-form" class="place-btn" [disabled]="placing()">
              @if (placing()) {
                <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                Placing order...
              } @else {
                Place order
              }
            </button>
            <p class="note">Payment is collected on delivery.</p>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }

    .checkout-page { max-width: 1100px; margin: 0 auto; padding: 1rem 1rem 2rem; }

    .page-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .page-head h1 { font-size: 1.6rem; font-weight: 700; margin: 0; color: var(--ink, #0b1220); }
    .back-link { color: var(--brand, #5134e7); font-weight: 600; text-decoration: none; }
    .back-link:hover { text-decoration: underline; }

    /* ---------- Two columns: form | summary ---------- */
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 1.5rem;
      align-items: start;
    }

    .panel {
      background: #fff;
      border-radius: 1rem;
      padding: 1.5rem;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
    }
    .panel h2 { font-size: 1.15rem; font-weight: 700; margin: 0 0 0.25rem; color: var(--ink, #0b1220); }
    .sub { color: var(--muted, #6b7280); margin: 0 0 1.25rem; font-size: 0.95rem; }

    /* ---------- Form: 6-column grid, fields span 2, 3 or 6 columns ---------- */
    .fields { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1rem 1rem; }
    .field { min-width: 0; }
    .span-2 { grid-column: span 2; }
    .span-3 { grid-column: span 3; }
    .span-6 { grid-column: span 6; }

    .field .form-label { font-weight: 600; font-size: 0.9rem; margin-bottom: 0.35rem; }
    .field textarea.form-control { resize: vertical; min-height: 76px; }

    /* ---------- Summary ---------- */
    .summary { position: sticky; top: 90px; }
    .summary h2 { margin-bottom: 1rem; }

    .lines { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; gap: 0.75rem; max-height: 280px; overflow-y: auto; }
    .line { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; gap: 0.75rem; }
    .line img { width: 52px; height: 52px; object-fit: cover; border-radius: 0.6rem; background: #f1f3f5; }
    .line-info { display: flex; flex-direction: column; min-width: 0; }
    .line-name { font-weight: 600; color: var(--ink, #0b1220); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .line-qty { color: var(--muted, #6b7280); font-size: 0.85rem; }
    .line-price { font-weight: 700; white-space: nowrap; }

    .row-line { display: flex; justify-content: space-between; gap: 1rem; color: #4b5563; padding: 0.35rem 0; }
    .free { color: #15803d; font-weight: 600; }
    .row-line.total {
      color: var(--ink, #0b1220);
      font-size: 1.15rem;
      font-weight: 800;
      border-top: 1px dashed #d9dde3;
      margin-top: 0.6rem;
      padding-top: 0.9rem;
    }

    .place-btn {
      width: 100%;
      margin-top: 1.1rem;
      border: 0;
      border-radius: 0.7rem;
      padding: 0.85rem 1rem;
      background: #15803d;
      color: #fff;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease;
    }
    .place-btn:hover:not(:disabled) { background: #116530; }
    .place-btn:disabled { opacity: 0.7; cursor: not-allowed; }
    .place-btn:focus-visible { outline: 3px solid rgba(21, 128, 61, 0.4); outline-offset: 2px; }

    .note { text-align: center; color: var(--muted, #6b7280); font-size: 0.85rem; margin: 0.75rem 0 0; }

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

    /* ---------- Tablet: summary goes below the form ---------- */
    @media (max-width: 991.98px) {
      .layout { grid-template-columns: 1fr; }
      .summary { position: static; }
    }

    /* ---------- Phone: every field full width ---------- */
    @media (max-width: 575.98px) {
      .checkout-page { padding: 0.75rem 0.75rem 1.5rem; }
      .page-head h1 { font-size: 1.35rem; }
      .panel { padding: 1.1rem; }
      .span-2, .span-3 { grid-column: span 6; }
    }
  `,
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly placing = signal(false);

  protected readonly form = this.fb.group({
    fullName: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    mobile: [this.auth.user()?.mobile ?? '', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    addressLine: ['', [Validators.required, Validators.minLength(5)]],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  placeOrder(): void {
    if (this.placing()) return; // block double clicks

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.auth.user();
    const items = this.cart.items();
    if (!user || items.length === 0) return;

    const order: NewOrder = {
      userId: user.id, // the server ties the order to this user ("600" rule)
      items: items.map((i) => ({
        productId: i.productId,
        name: i.name,
        price: i.price,
        image: i.image,
        quantity: i.quantity,
      })),
      total: this.cart.total(),
      address: this.form.getRawValue(),
      status: 'Placed',
      createdAt: new Date().toISOString(),
    };

    this.placing.set(true);
    this.orderService
      .placeOrder(order)
      .pipe(
        // Order is saved. Now empty the cart; if that fails the order must still count as placed.
        switchMap((created) =>
          this.cart.clear().pipe(
            catchError(() => {
              this.notify.error('Your order was placed, but we could not clear your cart.');
              return of(undefined);
            }),
            map(() => created),
          ),
        ),
      )
      .subscribe({
        next: (created) => this.router.navigate(['/orders/success', created.id]),
        error: (err) => {
          this.placing.set(false);
          this.notify.error(getErrorMessage(err, 'We could not place your order. Please try again.'));
        },
      });
  }
}