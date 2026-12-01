import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  EMPTY,
  catchError,
  combineLatest,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { Category, Product } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService, MAX_CART_QTY } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { SpinnerComponent } from '../../../shared/components/spinner.component';

type PageState = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  selector: 'app-product-detail',
  imports: [CurrencyPipe, RouterLink, SpinnerComponent, EmptyStateComponent, ErrorStateComponent],
  template: `
    <div class="page-container2">
      <div class="product-detail-wrap">
        <a routerLink="/products" class="text-decoration-none d-inline-block mb-3">&larr; Back to products</a>

        @switch (state()) {
          @case ('loading') {
            <app-spinner message="Loading product..." />
          }
          @case ('not-found') {
            <app-empty-state title="Product not found" message="This product does not exist or was removed." icon="🔎">
              <a class="btn btn-primary" routerLink="/products">Browse products</a>
            </app-empty-state>
          }
          @case ('error') {
            <app-error-state [message]="errorMessage()" (retry)="reload()" />
          }
          @case ('ready') {
            @if (product(); as p) {
              <div class="product-detail">
                <div class="product-detail__media">
                  <img class="product-detail__image" [src]="p.image" [alt]="p.name">
                </div>

                <div class="product-detail__info">
                  @if (category(); as c) {
                    <span class="cat-badge" [style.--cat]="'var(--cat-' + (c.id % 6) + ', #0b7a70)'">{{ c.name }}</span>
                  }
                  <h1 class="product-detail__title">{{ p.name }}</h1>
                  <p class="product-detail__price">{{ p.price | currency: 'INR' : 'symbol' : '1.0-0' }}</p>
                  <p class="product-detail__description">{{ p.description }}</p>

                  <div class="product-detail__qty">
                    <span class="fw-semibold">Quantity</span>
                    <div class="qty-control" role="group" aria-label="Quantity">
                      <button type="button" aria-label="Decrease quantity"
                              [disabled]="quantity() <= 1" (click)="changeQuantity(-1)">&minus;</button>
                      <span aria-live="polite">{{ quantity() }}</span>
                      <button type="button" aria-label="Increase quantity"
                              [disabled]="quantity() >= maxQty" (click)="changeQuantity(1)">+</button>
                    </div>
                  </div>

                  <button type="button" class="btn btn-primary product-detail__cta"
                          [disabled]="adding()" (click)="addToCart()">
                    @if (adding()) {
                      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                    }
                    Add to Cart
                  </button>
                </div>
              </div>
            }
          }
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }

    .product-detail-wrap { max-width: 900px; margin: 0 auto; }

    .product-detail {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      align-items: center;
      background: #fff;
      border-radius: 1rem;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.08);
      padding: 1.5rem;
    }

    .product-detail__media {
      background: #f4f5f7;
      border-radius: 0.75rem;
      padding: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .product-detail__image {
      width: 100%;
      height: 340px;
      object-fit: contain;
      display: block;
    }

    .product-detail__info .badge {
      display: inline-block;
      margin-bottom: 0.75rem;
    }

    .product-detail__title {
      font-size: 1.6rem;
      font-weight: 700;
      margin: 0 0 0.5rem;
    }

    .product-detail__price {
      font-size: 1.6rem;
      font-weight: 700;
      color: #0d6efd;
      margin: 0 0 1rem;
    }

    .product-detail__description {
      color: #6c757d;
      line-height: 1.6;
      margin: 0 0 1.5rem;
    }

    /* Quantity row: label on the left, control on the right */
    .product-detail__qty {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin: 0 0 1.5rem;
    }

    .qty-control {
      display: inline-flex;
      align-items: center;
      border: 1px solid #ced4da;
      border-radius: 0.6rem;
      overflow: hidden;
      background: #fff;
    }

    .qty-control button {
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      background: #f1f3f5;
      color: #212529;
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .qty-control button:hover:not(:disabled) { background: #dee2e6; }
    .qty-control button:disabled { opacity: 0.4; cursor: not-allowed; }

    .qty-control span {
      min-width: 52px;
      text-align: center;
      font-weight: 600;
      font-size: 1.05rem;
    }

    .product-detail__cta {
      width: 100%;
      padding: 0.8rem 1rem;
      border-radius: 0.6rem;
      font-weight: 600;
    }

    /* Phones: image on top, details below */
    @media (max-width: 767.98px) {
      .product-detail {
        grid-template-columns: 1fr;
        gap: 1.25rem;
        padding: 1rem;
      }
      .product-detail__image { height: 260px; }
    }
  `,
})
export class ProductDetailComponent {
  /** The :id from /products/:id (bound by withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly maxQty = MAX_CART_QTY;
  protected readonly state = signal<PageState>('loading');
  protected readonly product = signal<Product | null>(null);
  protected readonly category = signal<Category | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly quantity = signal(1);
  protected readonly adding = signal(false);

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  constructor() {
    // Re-runs when the :id changes (e.g. clicking between products) or on "Try again".
    combineLatest([toObservable(this.id), this.reload$])
      .pipe(
        tap(() => {
          this.state.set('loading');
          this.quantity.set(1);
        }),
        switchMap(([id]) =>
          this.productService.getProduct(id).pipe(
            switchMap((product) =>
              this.productService.getCategory(product.categoryId).pipe(
                map((category) => ({ product, category: category as Category | null })),
                // A missing category must not break the page.
                catchError(() => of({ product, category: null as Category | null })),
              ),
            ),
            catchError((err: unknown) => {
              this.handleLoadError(err);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ product, category }) => {
        this.product.set(product);
        this.category.set(category);
        this.state.set('ready');
      });
  }

  reload(): void {
    this.reload$.next();
  }

  changeQuantity(delta: number): void {
    this.quantity.update((q) => Math.min(Math.max(q + delta, 1), MAX_CART_QTY));
  }

  addToCart(): void {
    const product = this.product();
    if (!product) return;

    if (!this.auth.isLoggedIn()) {
      this.notify.info('Please log in to add items to your cart.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    this.adding.set(true);
    this.cartService.add(product, this.quantity()).subscribe({
      next: () => {
        this.adding.set(false);
        this.notify.success(`${product.name} added to your cart.`);
      },
      error: (err) => {
        this.adding.set(false);
        this.notify.error(getErrorMessage(err, 'Could not add this item to your cart.'));
      },
    });
  }

  private handleLoadError(err: unknown): void {
    if (err instanceof HttpErrorResponse && err.status === 404) {
      this.state.set('not-found'); // wrong product id -> friendly message, not a blank page
    } else {
      this.errorMessage.set(getErrorMessage(err, 'Could not load this product.'));
      this.state.set('error');
    }
  }
}
