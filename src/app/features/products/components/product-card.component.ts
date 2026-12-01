import { CurrencyPipe } from '@angular/common';
import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Product } from '../../../core/models/product.model';
import { TruncatePipe } from '../../../shared/pipes/truncate.pipe';

/** "Dumb" presentational component: gets data through input(), has no service calls. */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyPipe, TruncatePipe],
  template: `
    <a class="product-card" [routerLink]="['/products', product().id]"
       [style.--cat]="'var(--cat-' + (product().categoryId % 6) + ', #0b7a70)'"
       [attr.aria-label]="'View details for ' + product().name">
      <div class="media">
        @if (!imageFailed()) {
          <img [src]="product().image" [alt]="product().name" loading="lazy"
               (error)="imageFailed.set(true)">
        } @else {
          <div class="placeholder">No image</div>
        }
        @if (categoryName()) {
          <span class="tag">{{ categoryName() }}</span>
        }
      </div>

      <div class="body">
        <h2 class="name">{{ product().name }}</h2>
        <p class="desc">{{ product().description | truncate: 70 }}</p>

        <div class="footer">
          <span class="price">{{ product().price | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
          <span class="cta">View details</span>
        </div>
      </div>
    </a>
  `,
  styles: `
    :host { display: block; height: 100%; }

    .product-card {
      --cat: var(--brand, #0b7a70);
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #fff;
      border-top: 4px solid var(--cat);     /* colored by category */
      border-radius: 1rem;
      overflow: hidden;
      text-decoration: none;
      color: inherit;
      box-shadow: 0 2px 10px rgba(15, 42, 61, 0.07);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .product-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 14px 30px rgba(15, 42, 61, 0.15);
    }
    .product-card:focus-visible { outline: 3px solid var(--brand, #0b7a70); outline-offset: 2px; }

    .media {
      position: relative;
      aspect-ratio: 5 / 4;
      background: #eef3f2;
      overflow: hidden;
    }
    .media img, .placeholder {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.35s ease;
    }
    .product-card:hover .media img { transform: scale(1.05); }
    .placeholder { display: flex; align-items: center; justify-content: center; color: #7a8a93; }

    .tag {
      position: absolute;
      top: 0.75rem;
      left: 0.75rem;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(255, 255, 255, 0.96);
      color: var(--cat);
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.28rem 0.7rem;
      border-radius: 999px;
    }
    .tag::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cat);
    }

    .body { display: flex; flex-direction: column; flex: 1; padding: 1rem 1.1rem 1.1rem; }
    .name { font-size: 1.05rem; font-weight: 650; margin: 0 0 0.3rem; color: var(--ink, #0f2a3d); }
    .desc { color: var(--muted, #5b6b76); font-size: 0.9rem; line-height: 1.45; margin: 0 0 1rem; flex: 1; }

    .footer { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
    .price { font-size: 1.2rem; font-weight: 800; color: var(--ink, #0f2a3d); }
    .cta {
      background: var(--brand, #0b7a70);
      color: #fff;
      font-size: 0.875rem;
      font-weight: 600;
      padding: 0.5rem 1rem;
      border-radius: 0.6rem;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .product-card:hover .cta { background: var(--accent, #ff8a3d); color: var(--ink, #0f2a3d); }

    @media (prefers-reduced-motion: reduce) {
      .product-card, .media img, .cta { transition: none; }
      .product-card:hover { transform: none; }
      .product-card:hover .media img { transform: none; }
    }
  `,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly categoryName = input('');
  protected readonly imageFailed = signal(false);
}