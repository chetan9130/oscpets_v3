import api from './api';
import { Order } from '../types';

export const orderService = {
  checkout: async (data: {
    cart: Array<{
      _id?: string;
      productId?: string;
      vendorId: string;
      name: string;
      price: number;
      qty: number;
    }>;
    customer: {
      name: string;
      phone: string;
      address: string;
    };
    userId: string;
  }): Promise<{ success: boolean; orders: Order[] }> => {
    const response = await api.post('/orders/checkout', data);
    return response.data;
  },

  getUserOrders: async (userId: string): Promise<Order[]> => {
    const response = await api.get(`/orders/user/${userId}`);
    return response.data;
  },

  updateOrderStatus: async (id: string, status: string): Promise<Order> => {
    const response = await api.put(`/orders/${id}`, { status });
    return response.data;
  },
};
