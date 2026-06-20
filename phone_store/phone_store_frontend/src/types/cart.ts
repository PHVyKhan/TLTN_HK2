export interface CartItem {
  productId: number;
  variantId: number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  ram: number;
  rom: number;
  color: string;
  stock: number;
  brandId?: number;
  categoryId?: number;
  originalPrice?: number;
  discountPercent?: number;
  discountSource?: string;
}

export interface CartContextType {
  cartCount: number;
  items: CartItem[];
  loadCart: () => Promise<void>;
  addToCart: (data: any) => Promise<void>;
  updateQuantity: (variantId: number, quantity: number) => Promise<void>;
  removeItem: (variantId: number) => Promise<void>;
}