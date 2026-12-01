import { Routes } from '@angular/router';

export const CART_ROUTES: Routes = [
  {
    path: '',
    title: 'Your cart',
    loadComponent: () => import('./cart.component').then((m) => m.CartComponent),
  },
];
