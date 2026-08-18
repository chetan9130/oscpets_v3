import api from './api';
import { Pet } from '../types';

export const petService = {
  getPets: async (params?: { isForSale?: boolean; isForAdoption?: boolean; ownerId?: string }): Promise<Pet[]> => {
    const response = await api.get('/pets', { params });
    return response.data;
  },

  getUserPets: async (ownerId: string): Promise<Pet[]> => {
    const response = await api.get(`/pets/owner/${ownerId}`);
    return response.data;
  },

  createPet: async (formData: FormData): Promise<{ message: string; pet: Pet }> => {
    const response = await api.post('/pets', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  updatePet: async (id: string, formData: FormData): Promise<{ message: string; pet: Pet }> => {
    const response = await api.put(`/pets/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deletePet: async (id: string): Promise<{ message: string }> => {
    const response = await api.delete(`/pets/${id}`);
    return response.data;
  },
};
