import axiosClient from '../utils/axiosClient';
export const requestReturn = (orderId: number, reason: string) => {
    return axiosClient.post('/orders/return-request', { orderId, reason });
};