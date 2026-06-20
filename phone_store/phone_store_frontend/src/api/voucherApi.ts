import axiosClient from '../utils/axiosClient';
import type { CartItem } from '../types/cart';

export const applyVoucher = async (voucherId: number | null, code: string | null, total: number, items: CartItem[]) => {
  const response = await axiosClient.post('/vouchers/apply', {
    voucherId,
    code,
    total,
    items
  });
  return response.data;
};