import type { Variant } from './variant';
export interface Product {
  id: number;
  name: string;
  price: number;
  discountPrice?: number;
  discountPercent?: number;
  commonDiscountPrice?: number;
  commonDiscountPercent?: number;
  personalDiscountPrice?: number;
  personalDiscountPercent?: number;
  image: string;
  rating: number;
  sold?: number;
  totalStock?: number;
  brandName?: string;
  categoryName?: string;
  status?: string;
  badges?: string[];
}

export interface ProductDetailType {
  id: number;
  name: string;
  description: string;
  image: string;
  rating: number;
  brandId?: number;
  categoryId?: number;
  categoryName?: string;
  screen: string;
  processor: string;
  camera: string;
  battery: string;
  brandName: string;
  variants: Variant[];
  galleryImages?: string[];
  price?: number;
  discountPrice?: number;
  commonDiscountPrice?: number;
  commonDiscountPercent?: number;
  personalDiscountPrice?: number;
  personalDiscountPercent?: number;
}

export interface SimilarProduct {
  id: number;
  name: string;
  price: number;
  discountPrice?: number;
  commonDiscountPrice?: number;
  commonDiscountPercent?: number;
  personalDiscountPrice?: number;
  personalDiscountPercent?: number;
  image: string;
  rating: number;
}