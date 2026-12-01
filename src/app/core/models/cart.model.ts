/**
 * One row of the /cart collection.
 * name, price and image are copied from the product so the cart page
 * does not need one extra API call per item.
 */
export interface CartItem {
  id: number;
  userId: number;
  productId: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export type NewCartItem = Omit<CartItem, 'id'>;
