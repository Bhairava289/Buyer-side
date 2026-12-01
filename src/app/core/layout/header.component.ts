import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { CartService } from '../services/cart.service';
import { NotificationService } from '../services/notification.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-md navbar-dark app-navbar sticky-top">
      <div class="container">
        <a class="navbar-brand d-flex align-items-center gap-2" routerLink="/products" (click)="closeMenu()">
          <svg class="brand-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
            <line x1="3" y1="6" x2="21" y2="6"/>
            <path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
          Buyer App
        </a>

        <button class="navbar-toggler" type="button" aria-label="Toggle navigation"
                [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          <ul class="navbar-nav me-auto">
            <li class="nav-item">
              <a class="nav-link" routerLink="/products" routerLinkActive="active" (click)="closeMenu()">Products</a>
            </li>
            @if (auth.isLoggedIn()) {
              <li class="nav-item">
                <a class="nav-link" routerLink="/orders" routerLinkActive="active"
                   [routerLinkActiveOptions]="{ exact: true }" (click)="closeMenu()">My Orders</a>
              </li>
            }
          </ul>

          <ul class="navbar-nav align-items-md-center gap-md-2">
            <li class="nav-item">
              <a class="nav-link" routerLink="/cart" routerLinkActive="active" (click)="closeMenu()">
                Cart
                <span class="badge rounded-pill cart-badge ms-1">{{ cart.count() }}</span>
              </a>
            </li>

            @if (auth.isLoggedIn()) {
              <li class="nav-item navbar-text">Hi, {{ auth.user()?.name }}</li>
              <li class="nav-item">
                <button type="button" class="btn btn-outline-light btn-sm mt-2 mt-md-0" (click)="logout()">Logout</button>
              </li>
            } @else {
              <li class="nav-item">
                <a class="nav-link" routerLink="/login" routerLinkActive="active" (click)="closeMenu()">Login</a>
              </li>
              <li class="nav-item">
                <a class="btn btn-sm btn-accent mt-2 mt-md-0" routerLink="/register" (click)="closeMenu()">Register</a>
              </li>
            }
          </ul>
        </div>
      </div>
    </nav>
  `,
  styles: `
    .app-navbar {
      background: var(--header-gradient, linear-gradient(100deg, #0f2a3d 0%, #085f57 100%));
      box-shadow: 0 2px 14px rgba(15, 42, 61, 0.25);
      --bs-navbar-color: rgba(255, 255, 255, 0.82);
      --bs-navbar-hover-color: #fff;
      --bs-navbar-active-color: #fff;
    }

    .navbar-brand { font-weight: 800; letter-spacing: 0.2px; }
    .brand-icon { color: var(--sun, #ffc93c); }

    .nav-link { font-weight: 500; position: relative; }

    /* orange underline under the current page */
    @media (min-width: 768px) {
      .nav-link.active::after {
        content: '';
        position: absolute;
        left: 0.5rem;
        right: 0.5rem;
        bottom: 2px;
        height: 3px;
        border-radius: 3px;
        background: var(--accent, #ff8a3d);
      }
    }

    .cart-badge { background: var(--sun, #ffc93c); color: var(--ink, #0f2a3d); }

    .navbar-text { color: rgba(255, 255, 255, 0.85); }

    .btn-accent {
      background: var(--accent, #ff8a3d);
      border: 0;
      color: var(--ink, #0f2a3d);
      font-weight: 700;
    }
    .btn-accent:hover { background: var(--accent-dark, #f0731f); color: var(--ink, #0f2a3d); }
  `,
})
export class HeaderComponent {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService); // injecting it here also starts loading the cart
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly menuOpen = signal(false);

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.auth.logout(); // CartService empties itself because the user signal changed
    this.closeMenu();
    this.notify.info('You have been logged out.');
    this.router.navigateByUrl('/login');
  }
}