export interface Voucher {
  id: number;
  code: string;
  discount: number;
  discountType: 'FIXED' | 'PERCENT';
  minOrder: number;
  maxDiscount?: number;
  voucherType: 'GENERAL' | 'FREE_SHIP' | 'BRAND' | 'CATEGORY' | 'PRODUCT';
  targetId?: number;
  startDate?: string;
  endDate?: string;
  quantity?: number;
  used?: number;
  status: boolean;
  requiredRank?: string;
  maxUsagePerUserPerMonth?: number;
  isRankVoucher?: boolean;
}

export interface SavedVoucher {
  id: number;
  userId: number;
  voucherId: number;
  isUsed: boolean;
  
  monthlyUsageCount?: number;
  
  usageMonth?: string;
}