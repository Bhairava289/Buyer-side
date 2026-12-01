import { Routes } from '@angular/router';

// The whole /orders area is protected by authGuard in app.routes.ts
export const ORDER_ROUTES: Routes = [
  {
    path: '',
    title: 'My orders',
    loadComponent: () => import('./my-orders/my-orders.component').then((m) => m.MyOrdersComponent),
  },
  {
    path: 'checkout',
    title: 'Checkout',
    loadComponent: () => import('./checkout/checkout.component').then((m) => m.CheckoutComponent),
  },
  {
    path: 'success/:id',
    title: 'Order placed',
    loadComponent: () =>
      import('./order-success/order-success.component').then((m) => m.OrderSuccessComponent),
  },
];
