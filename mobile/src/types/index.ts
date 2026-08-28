export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'user' | 'vendor' | 'vet' | 'delivery' | 'agent' | 'admin';
  verified: boolean;
  isSeller: boolean;
  sellerDetails?: {
    shopName?: string;
    businessPhone?: string;
    businessEmail?: string;
    businessAddress?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Pet {
  _id?: string;
  name: string;
  type: string; // Dog, Cat, Bird, etc.
  breed: string;
  age: string;
  gender: string;
  dob?: string;
  weight: string;
  location?: string;
  description: string;
  vaccinated: boolean;
  dewormed: boolean;
  medicalNotes?: string;
  photo?: string;
  ownerId?: string;
  postedForBreeding?: boolean;
  isForSale?: boolean;
  price?: number;
  isForAdoption?: boolean;
  createdAt?: string;
}

export interface Review {
  _id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  _id: string;
  vendorId: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  images: Array<{
    url: string;
    public_id: string;
  }>;
  isActive: boolean;
  reviews?: Review[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId?: string;
  _id?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  category?: string;
  returnStatus?: 'none' | 'requested' | 'approved' | 'rejected' | 'returned';
  returnedQty?: number;
}

export type ReturnStatus =
  | 'RETURN_REQUESTED'
  | 'RETURN_APPROVED'
  | 'RETURN_REJECTED'
  | 'PICKUP_ASSIGNED'
  | 'PICKED_UP'
  | 'RETURN_RECEIVED'
  | 'REFUND_PROCESSING'
  | 'REFUNDED'
  | 'REFUND_FAILED'
  | 'CANCELLED';

export interface ReturnItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  reason: string;
  description?: string;
  images?: string[];
  refundAmount: number;
}

export interface ReturnRecord {
  _id: string;
  orderId: string | Order;
  orderNumber: string;
  userId: string;
  vendorId: any;
  items: ReturnItem[];
  totalRefundAmount: number;
  status: ReturnStatus;
  rejectionReason?: string;
  cancelReason?: string;
  pickup?: {
    status: string;
    deliveryPartner?: { name: string; phone?: string };
    assignedAt?: string;
    pickedAt?: string;
    receivedAt?: string;
  };
  refund?: {
    amount: number;
    status: string;
    razorpayRefundId?: string;
    processedAt?: string;
    failureReason?: string;
  };
  timeline?: {
    status: string;
    message: string;
    actorRole?: string;
    timestamp: string;
  }[];
  createdAt: string;
  updatedAt?: string;
}

export interface Order {
  _id: string;
  vendorId: string;
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
    city?: string;
    postalCode?: string;
  };
  items: OrderItem[];
  totalAmount: number;
  status:
    | 'pending'
    | 'confirmed'
    | 'processing'
    | 'ready_to_pick'
    | 'shipped'
    | 'out_for_delivery'
    | 'delivered'
    | 'cancelled'
    | 'returned'
    | 'return_successful';
  paymentMethod?: 'cod' | 'card' | 'upi' | 'netbanking' | 'wallet' | string;
  paymentStatus?: 'pending' | 'paid' | 'failed' | 'refunded' | string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  cancelReason?: string;
  agentId?: any;
  createdAt?: string;
  updatedAt?: string;
}

export interface Vet {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  experience: number;
  license: string;
  photo: string;
  status: 'active' | 'inactive';
  fee: number;
  createdAt?: string;
}

export interface VetSlot {
  _id: string;
  vetId: string;
  date: string; // "YYYY-MM-DD"
  slots: Record<string, boolean>; // e.g. {"10:00 AM": true, "11:00 AM": false}
}

export interface Appointment {
  _id: string;
  vetId: Vet | string;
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
  amount: number;
  paymentStatus?: 'pending' | 'paid' | 'failed' | 'refunded' | 'free' | string;
  paymentMethod?: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  prescription?: string;
  notes?: string;
  rescheduled?: boolean;
  createdAt?: string;
}

export interface AIMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}
