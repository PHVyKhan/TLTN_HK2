export interface Variant {
  id: number;
  ram: number;
  rom: number;
  color: string;
  price: number;
  originalPrice?: number;
  stock: number;
  image?: string;
}