export interface OrderItem {
  id: number;
  productId: number;
  variantId?: number;
  productName: string;
  quantity: number;
  price: number;
  image: string;
  ram?: number;
  rom?: number;
  color?: string;
}

export interface Order {
  id: number;
  orderCode: string;
  fullName: string;
  phone: string;
  address: string;
  province?: string;
  district?: string;
  ward?: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  createdAt: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  total: number;
  shippingFee: number;
  subtotal: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  paymentExpiredAt?: string;
  items: OrderItem[];
  returnRequested?: boolean;
  returnReason?: string;
  returnRequestedAt?: string;
  returnStatus?: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  previousStatus?: string;
  returnEvidenceUrl?: string;
  refundAccountName?: string;
  refundPhone?: string;
  refundBankName?: string;
  refundAccountNumber?: string;
}

export interface ReviewOrderItem extends OrderItem {
  reviewed: boolean;
}
