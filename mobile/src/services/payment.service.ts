import api from './api';

export interface PaymentOrderParams {
  userId: string;
  module: 'STORE' | 'VET_APPOINTMENT' | 'VIDEO_CONSULTATION' | 'HOME_VISIT' | 'ADOPTION' | 'BREEDING' | 'DELIVERY';
  referenceId: string;
  referenceType?: string;
  amount: number;
  providerId?: string;
  providerType?: string;
  metadata?: Record<string, any>;
}

export interface PaymentVerifyParams {
  paymentId?: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  paymentMethod?: string;
}

export interface PaymentRecord {
  _id: string;
  module: string;
  grossAmount: number;
  platformCommission: number;
  providerAmount: number;
  status: string;
  razorpayPaymentId?: string;
  createdAt: string;
}

class PaymentService {
  /**
   * Create Razorpay Payment Order on Backend
   */
  async createPaymentOrder(params: PaymentOrderParams) {
    const response = await api.post('/payments/create-order', params);
    return response.data;
  }

  /**
   * Verify Razorpay Payment Signature
   */
  async verifyPayment(params: PaymentVerifyParams) {
    const response = await api.post('/payments/verify', params);
    return response.data;
  }

  /**
   * Fetch User Payment History
   */
  async getUserPayments(userId: string): Promise<PaymentRecord[]> {
    const response = await api.get(`/payments/user/${userId}`);
    return response.data?.payments || [];
  }

  /**
   * Get Provider Financial Balance and Ledger History
   */
  async getProviderFinancials(providerType: string, providerId: string) {
    const response = await api.get(`/providers/${providerType}/${providerId}/financials`);
    return response.data?.financials || {};
  }
}

export const paymentService = new PaymentService();
