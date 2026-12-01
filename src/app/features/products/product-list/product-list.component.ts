import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';

import { Category, Product, SortOption } from '../../../core/models/product.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { ProductCardComponent } from '../components/product-card.component';

@Component({
  selector: 'app-product-list',
  imports: [ReactiveFormsModule, ProductCardComponent, EmptyStateComponent, ErrorStateComponent],
  template: `
    <div class="shop">
      <!-- Hero + search -->
      <section class="hero">
        <h1>Find what you need</h1>
        <p>Search by name, pick a category and sort by price.</p>

        <div class="search">
          <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
               aria-hidden="true">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="search" placeholder="Search products by name" aria-label="Search products"
                 [formControl]="searchCtrl">
          @if (searchCtrl.value) {
            <button type="button" class="search-clear" aria-label="Clear search"
                    (click)="searchCtrl.setValue('')">&times;</button>
          }
        </div>
      </section>

      <!-- Category chips + sort -->
      <div class="toolbar">
        <div class="chips" role="group" aria-label="Filter by category">
          <button type="button" class="chip" [class.active]="activeCategory() === ''"
          (click)="selectCategory('')">All</button>
          @for (category of categories(); track category.id) {
            <button type="button" class="chip"
            [style.--cat]="'var(--cat-' + (category.id % 6) + ', #0b7a70)'"
            [class.active]="activeCategory() === category.id.toString()"
            (click)="selectCategory(category.id.toString())">{{ category.name }}</button>
          }
        </div>

        <label class="sort">
          <span>Sort by</span>
          <select [formControl]="sortCtrl" aria-label="Sort products">
            <option value="name-asc">Name: A to Z</option>
            <option value="name-desc">Name: Z to A</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </div>

      <!-- Results -->
      @if (loading()) {
        <div class="grid" aria-busy="true" aria-label="Loading products">
          @for (n of skeletons; track n) {
            <div class="skeleton">
              <div class="sk-img"></div>
              <div class="sk-body">
                <div class="sk-line w40"></div>
                <div class="sk-line w80"></div>
                <div class="sk-line w60"></div>
              </div>
            </div>
          }
        </div>
      } @else if (error(); as message) {
        <app-error-state [message]="message" (retry)="reload()" />
      } @else if (products().length === 0) {
        <app-empty-state title="No products found" message="Try a different search or category." icon="🔍">
          <button type="button" class="btn btn-outline-primary" (click)="clearFilters()">Clear filters</button>
        </app-empty-state>
      } @else {
        <p class="count">{{ products().length }} {{ products().length === 1 ? 'product' : 'products' }}</p>
        <div class="grid">
          @for (product of products(); track product.id) {
            <app-product-card [product]="product"
                              [categoryName]="categoryNames().get(product.categoryId) ?? ''" />
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }

    .shop { max-width: 1200px; margin: 0 auto; padding: 1rem 1rem 2rem; }

    /* ---------- Hero ---------- */
    .hero {
     background:
    radial-gradient(circle at 92% 18%, rgba(255, 138, 61, 0.45) 0, transparent 38%),
    radial-gradient(circle at 75% 120%, rgba(255, 201, 60, 0.28) 0, transparent 42%),
    var(--header-gradient, linear-gradient(100deg, #0f2a3d 0%, #085f57 100%));
     color: #fff;
      border-radius: 1.25rem;
     padding: 2rem 1.5rem 2.25rem;
     margin-bottom: 1.25rem;
    }

    .hero h1 { color: #fff; font-size: 1.9rem; font-weight: 700; margin: 0 0 0.35rem; }
    .hero p { color: rgba(255, 255, 255, 0.88); margin: 0 0 1.25rem; }

    .search { position: relative; max-width: 640px; }
    .search input {
      width: 100%;
      height: 52px;
      border: 0;
      border-radius: 0.85rem;
      padding: 0 3rem 0 3rem;
      font-size: 1rem;
      color: #212529;
      background: #fff;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
    }
    .search input:focus { outline: 3px solid rgba(255, 255, 255, 0.55); outline-offset: 2px; }
    .search-icon {
      position: absolute;
      left: 1rem;
      top: 50%;
      transform: translateY(-50%);
      color: #6c757d;
      pointer-events: none;
    }
    .search-clear {
      position: absolute;
      right: 0.6rem;
      top: 50%;
      transform: translateY(-50%);
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 50%;
      background: #e9ecef;
      color: #495057;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }
    .search-clear:hover { background: #dee2e6; }

    /* ---------- Toolbar ---------- */
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .chips {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;              /* scrolls sideways on phones */
      padding-bottom: 0.25rem;
      scrollbar-width: none;
    }
    .chips::-webkit-scrollbar { display: none; }

  .chip {
    flex: 0 0 auto;
    border: 1.5px solid #0b7a70;
    background: #fff;
    color: #0b6a61;
    font-size: 0.9rem;
    font-weight: 600;
    padding: 0.4rem 1rem;
    border-radius: 999px;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
  }
.chip:hover:not(.active) { background: #e6f4f2; }
.chip.active {
  background: var(--header-gradient, linear-gradient(100deg, #0f2a3d 0%, #085f57 100%));
  border-color: transparent;
  color: #fff;
}
.chip:focus-visible,
.sort select:focus-visible {
  outline: 3px solid rgba(11, 122, 112, 0.45);
  outline-offset: 2px;
}

.sort select:focus { border-color: #0b7a70; }

    .sort { display: flex; align-items: center; gap: 0.5rem; flex: 0 0 auto; margin: 0; }
    .sort span { color: #6c757d; font-size: 0.9rem; white-space: nowrap; }
    .sort select {
      border: 1px solid #dee2e6;
      background: #fff;
      border-radius: 0.6rem;
      padding: 0.45rem 0.75rem;
      font-size: 0.9rem;
      color: #212529;
    }

    .count { color: #6c757d; font-size: 0.9rem; margin: 0 0 0.75rem; }

    /* ---------- Grid: as many columns as fit, never fewer than 1 ---------- */
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1.25rem;
    }

    /* ---------- Loading skeletons ---------- */
    .skeleton { background: #fff; border-radius: 1rem; overflow: hidden; box-shadow: 0 2px 10px rgba(16, 24, 40, 0.06); }
    .sk-img, .sk-line {
      background: linear-gradient(90deg, #eceff1 25%, #f6f7f8 50%, #eceff1 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite linear;
    }
    .sk-img { aspect-ratio: 5 / 4; }
    .sk-body { padding: 1rem 1.1rem 1.25rem; display: grid; gap: 0.6rem; }
    .sk-line { height: 12px; border-radius: 6px; }
    .w40 { width: 40%; } .w60 { width: 60%; } .w80 { width: 80%; }
    @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

    /* ---------- Phones ---------- */
    @media (max-width: 767.98px) {
      .hero { padding: 1.5rem 1rem 1.75rem; border-radius: 1rem; }
      .hero h1 { font-size: 1.5rem; }
      .toolbar { flex-direction: column; align-items: stretch; }
      .sort { justify-content: space-between; }
      .sort select { flex: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
      .sk-img, .sk-line { animation: none; }
    }
  `,
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly notify = inject(NotificationService);

  protected readonly searchCtrl = new FormControl('', { nonNullable: true });
  protected readonly categoryCtrl = new FormControl('', { nonNullable: true });
  protected readonly sortCtrl = new FormControl<SortOption>('name-asc', { nonNullable: true });

  /** Which category chip is highlighted (follows categoryCtrl). */
  protected readonly activeCategory = toSignal(this.categoryCtrl.valueChanges, {
    initialValue: this.categoryCtrl.value,
  });

  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  protected readonly categoryNames = computed(
    () => new Map(this.categories().map((c) => [c.id, c.name] as const)),
  );

  /** Emits to re-run the query (used by the "Try again" button). */
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  constructor() {
    this.loadCategories();

    // Debounce ONLY the search box (wait 400 ms after typing stops).
    // startWith comes after debounceTime, so the first load is instant.
    const search$ = this.searchCtrl.valueChanges.pipe(
      debounceTime(400),
      startWith(this.searchCtrl.value),
      distinctUntilChanged(),
    );
    const category$ = this.categoryCtrl.valueChanges.pipe(startWith(this.categoryCtrl.value));
    const sort$ = this.sortCtrl.valueChanges.pipe(startWith(this.sortCtrl.value));

    // Search + category + sort are combined, so all three work together.
    combineLatest([search$, category$, sort$, this.reload$])
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        // switchMap cancels the previous request if a newer one starts (no stale results).
        switchMap(([search, categoryId, sort]) =>
          this.productService.getProducts({ search, categoryId, sort }).pipe(
            // catchError INSIDE switchMap so one failure does not kill the whole stream.
            catchError((err) => {
              this.error.set(getErrorMessage(err, 'Could not load products.'));
              return of([] as Product[]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((products) => {
        this.products.set(products);
        this.loading.set(false);
      });
  }

  selectCategory(id: string): void {
    this.categoryCtrl.setValue(id);
  }

  reload(): void {
    this.reload$.next();
  }

  clearFilters(): void {
    this.searchCtrl.setValue('');
    this.categoryCtrl.setValue('');
    this.sortCtrl.setValue('name-asc');
  }

  private loadCategories(): void {
    this.productService
      .getCategories()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (categories) => this.categories.set(categories),
        error: (err) => this.notify.error(getErrorMessage(err, 'Could not load categories.')),
      });
  }
}