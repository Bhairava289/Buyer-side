import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { Category, Product, ProductQuery } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  /**
   * Search + filter + sort in ONE request, e.g.
   * GET /products?name_like=shoe&categoryId=2&_sort=price&_order=asc
   */
  getProducts(query: ProductQuery = {}): Observable<Product[]> {
    let params = new HttpParams();

    const search = query.search?.trim();
    if (search) {
      // name_like is a regex in json-server, so escape special characters
      params = params.set('name_like', search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    }
    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }

    const [field, order] = (query.sort ?? 'name-asc').split('-');
    params = params.set('_sort', field).set('_order', order);

    return this.http.get<Product[]>(API_ENDPOINTS.products, { params });
  }

  getProduct(id: number | string): Observable<Product> {
    return this.http.get<Product>(`${API_ENDPOINTS.products}/${id}`);
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(API_ENDPOINTS.categories);
  }

  getCategory(id: number): Observable<Category> {
    return this.http.get<Category>(`${API_ENDPOINTS.categories}/${id}`);
  }
}
