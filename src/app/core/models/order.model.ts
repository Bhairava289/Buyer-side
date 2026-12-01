export interface DeliveryAddress {
  fullName: string;
  mobile: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface Order {
  id: number;
  userId: number;
  items: OrderItem[];
  total: number;
  address: DeliveryAddress;
  status: string;
  createdAt: string; // ISO date
}

export type NewOrder = Omit<Order, 'id'>;
