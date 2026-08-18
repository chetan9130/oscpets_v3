import api from './api';
import { Product } from '../types';

export const productService = {
  getProducts: async (params?: { category?: string; page?: number; limit?: number }): Promise<Product[]> => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  getProductById: async (id: string): Promise<Product> => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  addProductReview: async (
    productId: string,
    data: { userId: string; userName: string; rating: number; comment?: string }
  ): Promise<Product> => {
    const response = await api.post(`/products/${productId}/reviews`, data);
    return response.data;
  },
};
