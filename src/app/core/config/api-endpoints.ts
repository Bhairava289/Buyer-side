import { environment } from '../../../environments/environment';

const BASE = environment.apiUrl;

export const API_ENDPOINTS = {
  register: `${BASE}/register`,
  login: `${BASE}/login`,
  users: `${BASE}/users`,
  categories: `${BASE}/categories`,
  products: `${BASE}/products`,
  cart: `${BASE}/cart`,
  orders: `${BASE}/orders`,
} as const;
