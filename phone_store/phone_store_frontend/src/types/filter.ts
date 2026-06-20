export interface FilterParams {
  page: number;
  category?: number;
  brand?: number;
  minPrice?: number;
  maxPrice?: number;
  ram?: number;
  rom?: number;
  chip?: string;
  pinMin?: number;
  pinMax?: number;
}

export interface FilterValue {
  category?: number;
  brand?: number;
  minPrice?: number;
  maxPrice?: number;
  ram?: number;
  rom?: number;
  chip?: string;
  pinMin?: number;
  pinMax?: number;
}