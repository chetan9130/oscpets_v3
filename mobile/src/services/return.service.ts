import { api } from './api';
import { ReturnRecord } from '../types';

export const returnService = {
  /**
   * Submit a return request
   */
  createReturn: async (data: {
    orderId: string;
    userId: string;
    items: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
      reason: string;
      description?: string;
      images?: string[];
    }>;
    customer?: any;
  }): Promise<{ success: boolean; return: ReturnRecord }> => {
    const response = await api.post('/returns', data);
    return response.data;
  },

  /**
   * Get returns for current user
   */
  getUserReturns: async (userId: string): Promise<ReturnRecord[]> => {
    const response = await api.get(`/returns/user/${userId}`);
    return response.data.returns || [];
  },

  /**
   * Get returns for a specific order
   */
  getOrderReturns: async (orderId: string): Promise<ReturnRecord[]> => {
    const response = await api.get(`/returns/order/${orderId}`);
    return response.data.returns || [];
  },

  /**
   * Get single return by ID
   */
  getReturnById: async (returnId: string): Promise<ReturnRecord> => {
    const response = await api.get(`/returns/${returnId}`);
    return response.data.return;
  },

  /**
   * Cancel return request
   */
  cancelReturn: async (returnId: string, userId: string): Promise<ReturnRecord> => {
    const response = await api.patch(`/returns/${returnId}/cancel`, { userId });
    return response.data.return;
  },
};
