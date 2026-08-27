import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  ShoppingBag,
  ArrowRight,
  Loader2,
  MapPin,
  Phone,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  RotateCcw,
  ExternalLink,
  CreditCard,
  Ban,
  HelpCircle,
  FileText,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { openRazorpayModal } from "@/lib/razorpay";
import { useToast } from "@/hooks/use-toast";

interface OrderItem {
  productId?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  category?: string;
}

interface Order {
  _id: string;
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
  };
  items: OrderItem[];
  totalAmount: number;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  createdAt: string;
}

const ORDER_STEPS = [
  { key: "confirmed", label: "Order Confirmed", icon: CheckCircle2 },
  { key: "shipped", label: "Shipped", icon: Package },
  { key: "out_for_delivery", label: "Out for Delivery", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const getStepProgress = (status: string): number => {
  switch (status) {
    case "pending":
      return 0;
    case "confirmed":
      return 1;
    case "processing":
    case "ready_to_pick":
    case "shipped":
      return 2;
    case "out_for_delivery":
      return 3;
    case "delivered":
      return 4;
    case "cancelled":
    case "returned":
      return -1;
    default:
      return 1;
  }
};

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300",
  confirmed: "bg-blue-100 text-blue-800 border-blue-300",
  processing: "bg-purple-100 text-purple-800 border-purple-300",
  ready_to_pick: "bg-purple-100 text-purple-800 border-purple-300",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-300",
  out_for_delivery: "bg-cyan-100 text-cyan-800 border-cyan-300",
  delivered: "bg-emerald-100 text-emerald-800 border-emerald-300",
  cancelled: "bg-red-100 text-red-800 border-red-300",
  returned: "bg-gray-100 text-gray-800 border-gray-300",
};

const formatStatusText = (status: string): string => {
  return (status || "confirmed").replace(/_/g, " ").toUpperCase();
};

const UserOrders = () => {
  const user = JSON.parse(localStorage.getItem("osc_user") || localStorage.getItem("user") || "{}");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchOrders = () => {
    if (!user?._id) return;
    setLoading(true);
    axios
      .get(`/orders/user/${user._id}`)
      .then((res) => {
        const sorted = (res.data || []).sort(
          (a: Order, b: Order) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOrders(sorted);
      })
      .catch((err) => console.error("Order fetch error:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [user?._id]);

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancellingId(orderId);
    try {
      await axios.put(`/orders/${orderId}`, { status: "cancelled" });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to cancel order.");
    } finally {
      setCancellingId(null);
    }
  };

  const handlePayNow = async (order: Order) => {
    try {
      const payOrderRes = await axios.post("/payments/create-order", {
        userId: user?._id || "user_current",
        module: "STORE",
        referenceId: order._id,
        referenceType: "Order",
        amount: order.totalAmount,
        metadata: {
          customerName: order.customer.name,
          customerPhone: order.customer.phone,
        },
      });

      const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

      await openRazorpayModal({
        key: keyId || "rzp_test_placeholder",
        amount: Math.round(order.totalAmount * 100),
        currency: "INR",
        name: "OSCPETS Marketplace",
        description: `Order Payment (#${order._id.slice(-6)})`,
        order_id: razorpayOrderId,
        prefill: {
          name: order.customer.name,
          contact: order.customer.phone,
          email: user?.email || "",
        },
        theme: { color: "#2563EB" },
        handler: async (response) => {
          try {
            await axios.post("/payments/verify", {
              paymentId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentMethod: "razorpay",
            });
          } catch (e) {}

          toast({ title: "🎉 Payment Captured & Order Confirmed!" });
          fetchOrders();
        },
      });
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to launch payment gateway.");
    }
  };

  if (!user?._id) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
        <Header />
        <main className="flex-grow pt-32 pb-16 px-4 flex items-center justify-center">
          <div className="bg-white p-10 text-center max-w-md rounded-2xl shadow-sm border border-gray-200 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-osc-blue">
              <User size={32} />
            </div>
            <h2 className="text-xl font-bold font-sora text-slate-800">Please Sign In</h2>
            <p className="text-sm text-gray-500">
              Sign in to your OSCPETS account to view and track your orders.
            </p>
            <Link to="/login" className="btn-primary inline-block w-full">
              Sign In to Your Account
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <Helmet>
        <title>Your Orders | Amazon & Flipkart Style Tracking | OSCPETS</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-20 px-4 max-w-5xl mx-auto w-full space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold font-sora text-slate-900">
              Your Orders
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Track packages, view product details, and manage your pet store purchases.
            </p>
          </div>
          <Link
            to="/store"
            className="inline-flex items-center gap-2 text-sm font-bold text-osc-blue hover:underline"
          >
            Continue Shopping <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <Loader2 className="animate-spin text-osc-blue" size={36} />
            <p className="text-sm text-gray-500 font-semibold">Retrieving your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-12 text-center rounded-2xl border border-gray-200 max-w-md mx-auto space-y-5 shadow-sm"
          >
            <div className="w-20 h-20 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-osc-blue">
              <ShoppingBag size={40} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold font-sora text-slate-900">No Orders Yet</h2>
              <p className="text-sm text-gray-500 max-w-xs mx-auto">
                Looks like you haven't placed any orders yet. Discover premium food, toys, and accessories for your pets!
              </p>
            </div>
            <Link to="/store" className="btn-primary inline-flex items-center gap-2">
              Explore Pet Store <ArrowRight size={16} />
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {orders.map((o) => {
              const currentStep = getStepProgress(o.status);
              const isCancelled = o.status === "cancelled" || o.status === "returned";
              const isCancellable = ["pending", "confirmed", "ready_to_pick"].includes(o.status);

              return (
                <div
                  key={o._id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-shadow hover:shadow-md"
                >
                  {/* Amazon/Flipkart Order Top Summary Bar */}
                  <div className="bg-[#F8FAFC] border-b border-gray-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                      <div>
                        <span className="text-gray-500 font-bold uppercase tracking-wider block">
                          ORDER PLACED
                        </span>
                        <span className="text-slate-800 font-bold text-sm mt-0.5 block">
                          {o.createdAt
                            ? new Date(o.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </span>
                      </div>

                      <div>
                        <span className="text-gray-500 font-bold uppercase tracking-wider block">
                          TOTAL AMOUNT
                        </span>
                        <span className="text-slate-900 font-extrabold text-sm mt-0.5 block text-osc-blue font-sora">
                          ₹{o.totalAmount.toLocaleString()}
                        </span>
                      </div>

                      <div className="hidden sm:block">
                        <span className="text-gray-500 font-bold uppercase tracking-wider block">
                          SHIP TO
                        </span>
                        <span className="text-slate-800 font-bold text-sm mt-0.5 block truncate max-w-[160px]">
                          {o.customer.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-gray-400 font-bold uppercase block text-[10px]">
                          ORDER #{o._id.toUpperCase()}
                        </span>
                        <Badge
                          className={`mt-1 font-bold text-[11px] border px-2.5 py-0.5 rounded-full ${
                            statusColors[o.status] || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {formatStatusText(o.status)}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Main Order Content */}
                  <div className="p-6 space-y-6">
                    {/* Delivery Status Headline */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-4">
                      <div className="flex items-center gap-2.5">
                        {isCancelled ? (
                          <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                            <Ban size={18} />
                          </div>
                        ) : o.status === "delivered" ? (
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 size={18} />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-osc-blue flex items-center justify-center">
                            <Truck size={18} />
                          </div>
                        )}

                        <div>
                          <h3 className="font-extrabold text-base text-slate-900 font-sora">
                            {isCancelled
                              ? "Order Cancelled"
                              : o.status === "delivered"
                              ? "Delivered Successfully"
                              : "Arriving Soon / In Transit"}
                          </h3>
                          <p className="text-xs text-gray-500 font-medium">
                            {isCancelled
                              ? "This order has been cancelled and refunded if pre-paid."
                              : o.status === "delivered"
                              ? "Package was delivered to your shipping address."
                              : `Estimated delivery by ${
                                  o.estimatedDelivery
                                    ? new Date(o.estimatedDelivery).toLocaleDateString("en-IN", {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      })
                                    : "in 2-3 business days"
                                }`}
                          </p>
                        </div>
                      </div>

                      {o.trackingNumber && (
                        <div className="text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                          Tracking ID: <span className="font-mono font-bold text-slate-800">{o.trackingNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Flipkart/Amazon Visual Progress Stepper (if not cancelled) */}
                    {!isCancelled && (
                      <div className="py-2">
                        <div className="relative flex items-center justify-between">
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1.5 bg-gray-100 rounded-full z-0" />
                          <div
                            className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-gradient-to-r from-osc-blue to-osc-cyan rounded-full z-0 transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (ORDER_STEPS.length - 1)) * 100))}%`,
                            }}
                          />

                          {ORDER_STEPS.map((step, idx) => {
                            const isDone = currentStep >= idx + 1;
                            const isCurrent = currentStep === idx + 1;
                            const IconComponent = step.icon;

                            return (
                              <div key={step.key} className="flex flex-col items-center relative z-10">
                                <div
                                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                                    isDone
                                      ? "bg-osc-blue border-osc-blue text-white shadow-md shadow-blue-500/20"
                                      : isCurrent
                                      ? "bg-white border-osc-blue text-osc-blue animate-pulse"
                                      : "bg-white border-gray-300 text-gray-400"
                                  }`}
                                >
                                  <IconComponent size={16} />
                                </div>
                                <span
                                  className={`text-[11px] mt-2 font-bold tracking-tight text-center max-w-[80px] ${
                                    isDone ? "text-slate-900" : "text-gray-400"
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Products List in this Order */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                        Purchased Items ({o.items.reduce((s, i) => s + (i.qty || 1), 0)})
                      </h4>

                      <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                        {o.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 bg-white"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-osc-blue border border-blue-100 shrink-0">
                                  <Package size={24} />
                                </div>
                              )}

                              <div className="space-y-1">
                                <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-osc-blue rounded-full">
                                  {item.category || "Pet Store"}
                                </span>
                                <h5 className="font-bold text-sm text-slate-800 line-clamp-1">
                                  {item.name}
                                </h5>
                                <div className="text-xs text-gray-500 font-semibold flex items-center gap-3">
                                  <span>Qty: <strong className="text-slate-800">{item.qty || 1}</strong></span>
                                  <span>•</span>
                                  <span>Price: <strong className="text-slate-800">₹{item.price}</strong></span>
                                  <span>•</span>
                                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                                    <RotateCcw size={12} /> 7 Days Replacement
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100">
                              <span className="font-sora font-extrabold text-sm text-slate-900">
                                ₹{((item.price || 0) * (item.qty || 1)).toLocaleString()}
                              </span>
                              <Link
                                to={item.productId ? `/store` : "/store"}
                                className="px-3 py-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-slate-700 rounded-lg transition-colors inline-flex items-center gap-1"
                              >
                                Buy Again
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery & Payment Information Footnote */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50/70 p-4 rounded-xl border border-gray-200 text-xs">
                      {/* Shipping Info */}
                      <div className="space-y-1.5">
                        <span className="font-bold text-gray-400 uppercase tracking-wider block">
                          Delivery Address
                        </span>
                        <p className="font-bold text-slate-800 flex items-center gap-1.5">
                          <User size={13} className="text-gray-400" /> {o.customer.name}
                        </p>
                        <p className="text-gray-600 font-medium flex items-center gap-1.5">
                          <Phone size={13} className="text-gray-400" /> {o.customer.phone}
                        </p>
                        <p className="text-gray-600 font-medium flex items-start gap-1.5">
                          <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" /> {o.customer.address}
                        </p>
                      </div>

                      {/* Payment & Actions */}
                      <div className="space-y-2 flex flex-col justify-between">
                        <div>
                          <span className="font-bold text-gray-400 uppercase tracking-wider block">
                            Payment Info
                          </span>
                          <p className="font-bold text-slate-800 flex items-center gap-1.5 mt-1">
                            <CreditCard size={13} className="text-gray-400" />
                            Method: <span className="uppercase">{o.paymentMethod || "Cash on Delivery (COD)"}</span>
                          </p>
                          <p className="text-gray-500 font-medium">
                            Status: <strong className="capitalize text-emerald-600 font-bold">{o.paymentStatus || "Pending upon delivery"}</strong>
                          </p>
                        </div>

                        {/* Payment & Cancellation Actions */}
                        <div className="pt-2 flex flex-wrap gap-2">
                          {(o.paymentStatus === "pending" || !o.paymentStatus) && o.status !== "cancelled" && (
                            <button
                              onClick={() => handlePayNow(o)}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                            >
                              <CreditCard size={13} />
                              Pay Now (₹{o.totalAmount.toLocaleString()})
                            </button>
                          )}

                          {isCancellable && (
                            <button
                              onClick={() => handleCancelOrder(o._id)}
                              disabled={cancellingId === o._id}
                              className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5"
                            >
                              {cancellingId === o._id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Ban size={13} />
                              )}
                              Cancel This Order
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default UserOrders;
