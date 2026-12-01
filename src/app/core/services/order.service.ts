import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { NewOrder, Order } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  placeOrder(order: NewOrder): Observable<Order> {
    return this.http.post<Order>(API_ENDPOINTS.orders, order);
  }

  getOrder(id: number | string): Observable<Order> {
    return this.http.get<Order>(`${API_ENDPOINTS.orders}/${id}`);
  }

  /** Newest first. The "600" rule in routes.json makes the server refuse other users' orders. */
  getMyOrders(userId: number): Observable<Order[]> {
    return this.http.get<Order[]>(API_ENDPOINTS.orders, {
      params: { userId, _sort: 'createdAt', _order: 'desc' },
    });
  }
}
