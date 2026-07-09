import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ShoppingBag, ArrowRight, Loader2, MapPin, Phone, User, Calendar, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { API_URL as API } from "@/lib/utils";
interface Order {
  _id: string;
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
  };
  items: {
    name: string;
    price: number;
    qty: number;
  }[];
  totalAmount: number;
  status: string;
  createdAt: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-50/80 text-amber-600 border border-amber-200/50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30",
  confirmed: "bg-blue-50/80 text-blue-600 border border-blue-200/50 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30",
  processing: "bg-purple-50/80 text-purple-600 border border-purple-200/50 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/30",
  shipped: "bg-indigo-50/80 text-indigo-600 border border-indigo-200/50 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30",
  delivered: "bg-green-50/80 text-green-600 border border-green-200/50 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/30",
  cancelled: "bg-red-50/80 text-red-600 border border-red-200/50 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30",
};

const UserOrders = () => {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?._id) return;

    axios
      .get(`/orders/user/${user._id}`)
      .then((res) => {
        // Sort orders by newest first
        const sorted = (res.data || []).sort(
          (a: Order, b: Order) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOrders(sorted);
      })
      .catch((err) => console.error("Order fetch error:", err))
      .finally(() => setLoading(false));
  }, [user?._id]);

  if (!user?._id) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 flex flex-col font-sans">
        <Header />
        <main className="flex-grow pt-32 pb-16 px-4 flex items-center justify-center">
          <div className="glass-card p-10 text-center max-w-md border border-white/40 dark:border-gray-700/20 space-y-4">
            <h2 className="text-xl font-bold font-sora">Access Denied</h2>
            <p className="text-sm text-gray-500">Please sign in to your user account to view your past shop orders.</p>
            <Link to="/login" className="btn-primary inline-block">Login Now</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>My Shop Orders | Purchase History | OSCPETS</title>
      </Helmet>
      <Header />
      
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[12%] right-[10%] w-[30rem] h-[30rem] rounded-full bg-blue-100/40 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute bottom-[20%] left-[8%] w-[35rem] h-[35rem] rounded-full bg-cyan-50/30 dark:bg-cyan-950/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-4xl mx-auto w-full space-y-8">
        
        {/* Page Title */}
        <div className="text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold font-sora text-osc-slate dark:text-white">Order History</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
            Review delivery statuses, details, and receipts for all your product purchases.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="animate-spin text-osc-blue" size={32} />
            <p className="text-sm text-gray-400 font-semibold">Loading your purchases...</p>
          </div>
        ) : orders.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-12 text-center border border-white/40 dark:border-gray-700/20 max-w-md mx-auto space-y-6"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 flex items-center justify-center text-osc-blue">
              <ShoppingBag size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold font-sora">No Orders Found</h2>
              <p className="text-sm text-gray-500 max-w-xs mx-auto">
                You haven't bought any products from the OSCPETS store yet.
              </p>
            </div>
            <Link to="/store" className="btn-primary inline-flex items-center gap-2 transform hover:scale-[1.02] transition-transform">
              Browse Store <ArrowRight size={16} />
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {orders.map((o) => (
              <div 
                key={o._id} 
                className="glass-card border border-white/40 dark:border-gray-700/20 overflow-hidden flex flex-col hover:scale-[1.01] transition-transform duration-300"
              >
                
                {/* Order Top Bar */}
                <div className="p-5 bg-white/40 dark:bg-gray-800/40 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800/60 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Order ID</span>
                    <h3 className="font-bold text-sm text-osc-slate dark:text-white font-sora">
                      #{o._id.toUpperCase()}
                    </h3>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <span className="text-xs text-gray-400 font-bold block">Order Date</span>
                      <span className="text-xs font-bold text-gray-600 dark:text-gray-300 flex items-center gap-1.5 mt-0.5">
                        <Calendar size={12} /> {o.createdAt ? new Date(o.createdAt).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' }) : "—"}
                      </span>
                    </div>

                    <Badge className={`px-3 py-1 text-xs font-bold rounded-full capitalize shadow-none ${statusColors[o.status] || ""}`}>
                      {o.status}
                    </Badge>
                  </div>
                </div>

                {/* Details Section */}
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  
                  {/* Delivery details */}
                  <div className="md:col-span-5 space-y-3.5">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Shipping Details</h4>
                    
                    <div className="space-y-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300 leading-relaxed">
                      <div className="flex items-center gap-2">
                        <User size={13} className="text-gray-400 shrink-0" />
                        <span>{o.customer.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone size={13} className="text-gray-400 shrink-0" />
                        <span>{o.customer.phone}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                        <span>{o.customer.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="md:col-span-7 space-y-3.5">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Item Summary</h4>

                    <div className="divide-y divide-gray-100 dark:divide-gray-800 space-y-2">
                      {o.items.map((i, idx) => (
                        <div key={idx} className={`flex justify-between items-center text-xs font-semibold ${idx > 0 ? "pt-2" : ""}`}>
                          <div className="text-gray-600 dark:text-gray-300">
                            {i.name} <span className="text-gray-400 font-bold ml-1">× {i.qty}</span>
                          </div>
                          <span className="font-bold text-osc-slate dark:text-white">
                            ₹{(i.price * i.qty).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-gray-100 dark:border-gray-850 pt-3 flex justify-between items-center font-bold text-sm text-osc-slate dark:text-white">
                      <span>Paid Total</span>
                      <span className="font-sora text-base text-osc-blue">
                        ₹{o.totalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                </div>

              </div>
            ))}
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default UserOrders;
