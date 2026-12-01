import { CurrencyPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, switchMap, tap } from 'rxjs';

import { Order } from '../../../core/models/order.model';
import { OrderService } from '../../../core/services/order.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { SpinnerComponent } from '../../../shared/components/spinner.component';

@Component({
  selector: 'app-order-success',
  imports: [CurrencyPipe, RouterLink, SpinnerComponent, ErrorStateComponent],
  template: `
    <div class="page-container">
      @if (loading()) {
        <app-spinner message="Loading your order..." />
      } @else if (error(); as message) {
        <app-error-state [message]="message" (retry)="load(id())" />
      } @else if (order(); as o) {
        <div class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div class="card shadow-sm text-center">
              <div class="card-body p-4">
                <div class="display-4 text-success" aria-hidden="true">✔</div>
                <h1 class="h3 mt-2">Order placed</h1>
                <p class="text-muted">Thank you for shopping with us.</p>

                <div class="bg-light rounded p-3 mb-3">
                  <div class="small text-muted">Order ID</div>
                  <div class="fs-4 fw-bold">#{{ o.id }}</div>
                  <div class="mt-2">Total paid on delivery: <strong>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></div>
                </div>

                <p class="small text-muted mb-4">
                  Delivering to {{ o.address.fullName }}, {{ o.address.addressLine }}, {{ o.address.city }},
                  {{ o.address.state }} - {{ o.address.pincode }}
                </p>

                <div class="d-grid gap-2 d-sm-flex justify-content-sm-center">
                  <a class="btn btn-primary" routerLink="/orders">View my orders</a>
                  <a class="btn btn-outline-primary" routerLink="/products">Continue shopping</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class OrderSuccessComponent {
  readonly id = input.required<string>();

  private readonly orderService = inject(OrderService);

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap((id) =>
          this.orderService.getOrder(id).pipe(
            catchError((err) => {
              // 403/404 also land here: someone else's order or a wrong id
              this.error.set(getErrorMessage(err, 'Could not load this order.'));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((order) => {
        this.order.set(order);
        this.loading.set(false);
      });
  }

  load(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.orderService.getOrder(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(getErrorMessage(err, 'Could not load this order.'));
        this.loading.set(false);
      },
    });
  }
}
