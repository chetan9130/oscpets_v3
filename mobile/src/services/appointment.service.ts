import api from './api';
import { Vet, VetSlot, Appointment } from '../types';

export const appointmentService = {
  getVets: async (): Promise<Vet[]> => {
    const response = await api.get('/vets');
    return response.data;
  },

  getVetById: async (id: string): Promise<Vet> => {
    const response = await api.get(`/vets/${id}`);
    return response.data;
  },

  getVetSlots: async (vetId: string, date: string): Promise<VetSlot> => {
    const response = await api.get(`/vets/${vetId}/slots/${date}`);
    return response.data;
  },

  bookAppointment: async (data: {
    vetId: string;
    userId: string;
    phone: string;
    petName: string;
    petType: string;
    ownerName: string;
    appointmentType: string;
    date: string;
    time: string;
    intakeForm?: {
      reason?: string;
    };
    amount?: number;
  }): Promise<{ success: boolean; message: string; appointment: Appointment }> => {
    const response = await api.post('/appointments', data);
    return response.data;
  },

  getUserAppointments: async (userId: string): Promise<Appointment[]> => {
    const response = await api.get(`/appointments/user/${userId}`);
    return response.data;
  },

  cancelAppointment: async (id: string): Promise<{ success: boolean; appointment: Appointment }> => {
    const response = await api.put(`/appointments/${id}`, { status: 'cancelled' });
    return response.data;
  },

  rescheduleAppointment: async (
    id: string,
    newDate: string,
    newTime: string
  ): Promise<{ success: boolean; message: string; appointment: Appointment }> => {
    const response = await api.post(`/appointments/${id}/reschedule`, { newDate, newTime });
    return response.data;
  },
};
