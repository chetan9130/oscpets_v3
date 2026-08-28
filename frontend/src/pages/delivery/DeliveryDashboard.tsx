import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  Package,
  PackageOpen,
  MapPin,
  Phone,
  CheckCircle2,
  Calendar,
  CheckCircle,
  LogOut,
  Briefcase,
  AlertCircle,
  Loader2,
  PackageCheck,
  ClipboardList,
  Store,
  DollarSign,
  User,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Order {
  _id: string;
  vendorId: {
    _id: string;
    name: string;
    shopName: string;
    email: string;
    mobile: string;
  };
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
  };
  items: {
    productId: string;
    name: string;
    price: number;
    qty: number;
  }[];
  totalAmount: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-50/80 text-amber-600 border border-amber-200/50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30",
  confirmed: "bg-blue-50/80 text-blue-600 border border-blue-200/50 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30",
  processing: "bg-purple-50/80 text-purple-600 border border-purple-200/50 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/30",
  ready_to_pick: "bg-teal-50/80 text-teal-600 border border-teal-200/50 dark:bg-teal-950/20 dark:text-teal-400 dark:border-teal-900/30",
  shipped: "bg-indigo-50/80 text-indigo-600 border border-indigo-200/50 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30",
  delivered: "bg-green-50/80 text-green-600 border border-green-200/50 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/30",
  cancelled: "bg-red-50/80 text-red-600 border border-red-200/50 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30",
};

const DeliveryDashboard: React.FC = () => {
  const { toast } = useToast();
  const [partner, setPartner] = useState<any>(null);
  
  // Tabs: "available" | "active" | "returns" | "history"
  const [activeTab, setActiveTab] = useState<"available" | "active" | "returns" | "history">("available");

  // Delivery data states
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [myShipments, setMyShipments] = useState<Order[]>([]);
  const [returnPickups, setReturnPickups] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("delivery");
      if (stored) {
        setPartner(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadAvailableDeliveries = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/orders/available-delivery");
      setAvailableOrders(res.data || []);
    } catch (err) {
      console.error("Failed to load available deliveries", err);
      toast({
        title: "Error fetching packages",
        description: "We couldn't load the available pickups at this time.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMyShipments = async () => {
    if (!partner?._id) return;
    try {
      setLoading(true);
      const [shipmentsRes, returnsRes] = await Promise.all([
        axios.get(`/orders/agent/${partner._id}`),
        axios.get(`/delivery/returns/assigned/${partner._id}`).catch(() => ({ data: { returns: [] } })),
      ]);
      setMyShipments(shipmentsRes.data || []);
      setReturnPickups(returnsRes.data?.returns || []);
    } catch (err) {
      console.error("Failed to load my shipments", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (partner) {
      loadAvailableDeliveries();
      loadMyShipments();
    }
  }, [partner]);

  // Handle Mark Return as Picked Up
  const handleMarkReturnPickedUp = async (returnId: string) => {
    try {
      await axios.patch(`/delivery/returns/${returnId}/picked-up`, { agentId: partner?._id });
      toast({ title: "📦 Return Picked Up Successfully", description: "In transit to vendor / hub." });
      loadMyShipments();
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to mark as picked up", variant: "destructive" });
    }
  };

  // Handle Mark Return as Delivered to Facility
  const handleMarkReturnReceived = async (returnId: string) => {
    try {
      await axios.patch(`/delivery/returns/${returnId}/received`, { agentId: partner?._id });
      toast({ title: "🏢 Returned Item Handed Over", description: "Facility verification confirmed." });
      loadMyShipments();
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to mark received", variant: "destructive" });
    }
  };

  // Accept a pickup
  const handleAcceptDelivery = async (orderId: string) => {
    if (!partner?._id) return;
    try {
      await axios.put(`/orders/${orderId}/accept-delivery`, { agentId: partner._id });
      toast({ 
        title: "Pickup Shipment Accepted 📦", 
        description: "Assigned successfully. Please pick it up from the store." 
      });
      loadAvailableDeliveries();
      loadMyShipments();
    } catch (err: any) {
      toast({
        title: "Failed to accept delivery",
        description: err.response?.data?.error || "Acceptance failed",
        variant: "destructive"
      });
    }
  };

  // Update order status (Mark Out for Delivery or Delivered)
  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await axios.put(`/orders/${orderId}`, { status });
      toast({ 
        title: `Status Updated 🎉`, 
        description: `Order marked as ${status === "shipped" ? "Out for Delivery" : "Delivered"}.` 
      });
      loadMyShipments();
    } catch (err: any) {
      toast({
        title: "Failed to update status",
        description: err.response?.data?.error || "Status update failed",
        variant: "destructive"
      });
    }
  };

  // Stats Derived Values
  const activeShipments = myShipments.filter(s => s.status !== "delivered" && s.status !== "cancelled");
  const completedShipments = myShipments.filter(s => s.status === "delivered");
  const totalEarnings = completedShipments.reduce((sum, o) => sum + 40, 0); // Flat 40 Rs per delivery as demo metric

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col font-sans">
      <Helmet>
        <title>Delivery Dashboard | Logistics Hub | OSCPETS</title>
      </Helmet>
      
      {/* NAVBAR */}
      <header className="fixed top-4 left-0 right-0 z-50 max-w-7xl mx-auto px-4 md:px-8 w-full">
        <div className="w-full bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/30 dark:border-gray-700/20 rounded-[24px] px-6 py-3.5 md:px-8 flex items-center justify-between shadow-lg shadow-blue-500/5">
          <div className="flex items-center gap-3">
            <img
              src="/lovable-uploads/oscnew.png"
              alt="OSCPETS"
              className="h-10 object-contain"
            />
            <span className="h-5 w-px bg-gray-300 dark:bg-gray-700 inline-block" />
            <span className="text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent flex items-center gap-1.5 font-sora">
              <Truck size={16} className="text-blue-600" /> Delivery Hub
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{partner?.name}</div>
              <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">Logistics Specialist</div>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem("delivery");
                window.location.href = "/login";
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/45 text-rose-600 rounded-full transition-colors text-xs font-bold"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-grow pt-28 pb-16 px-4 md:px-8 max-w-7xl mx-auto w-full space-y-8">
        
        {/* WELCOME SECTION */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div>
            <h1 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white">
              Logistics Control Panel
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              Dispatch status, accept package pick-ups, and manage destination drops.
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => {
                loadAvailableDeliveries();
                loadMyShipments();
                toast({ title: "Refreshed Data 🐾", description: "Dashboard state is up to date." });
              }}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full text-xs font-bold transition"
            >
              Sync Dashboard
            </button>
          </div>
        </div>

        {/* STATISTICS OVERVIEW BAR */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
          
          {/* Available pickups */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Available Pickups</span>
              <h3 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white mt-1">
                {availableOrders.length}
              </h3>
              <p className="text-[10px] text-teal-600 font-semibold mt-1">Waiting at local shops</p>
            </div>
            <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950/20 text-teal-600 rounded-2xl flex items-center justify-center">
              <PackageOpen size={24} />
            </div>
          </div>

          {/* Active Shipments */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Active Shipments</span>
              <h3 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white mt-1">
                {activeShipments.length}
              </h3>
              <p className="text-[10px] text-blue-600 font-semibold mt-1">Currently in transit</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/20 text-blue-600 rounded-2xl flex items-center justify-center">
              <Truck size={24} />
            </div>
          </div>

          {/* Completed Deliveries */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Completed Drops</span>
              <h3 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white mt-1">
                {completedShipments.length}
              </h3>
              <p className="text-[10px] text-green-600 font-semibold mt-1">Delivered successfully</p>
            </div>
            <div className="w-12 h-12 bg-green-50 dark:bg-green-950/20 text-green-600 rounded-2xl flex items-center justify-center">
              <PackageCheck size={24} />
            </div>
          </div>

          {/* Earnings Demo */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Estimated Payout</span>
              <h3 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white mt-1 flex items-center">
                ₹{totalEarnings}
              </h3>
              <p className="text-[10px] text-indigo-600 font-semibold mt-1">Based on completed drops</p>
            </div>
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 rounded-2xl flex items-center justify-center">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        {/* WORKSPACE TAB SWITCHER */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 gap-6">
          <button
            onClick={() => setActiveTab("available")}
            className={`pb-4 text-sm font-bold font-sora tracking-wide transition-all relative ${
              activeTab === "available" 
                ? "text-blue-600 dark:text-blue-400" 
                : "text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            Available Jobs ({availableOrders.length})
            {activeTab === "available" && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
            )}
          </button>
          
          <button
            onClick={() => setActiveTab("active")}
            className={`pb-4 text-sm font-bold font-sora tracking-wide transition-all relative ${
              activeTab === "active" 
                ? "text-blue-600 dark:text-blue-400" 
                : "text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            Active Shipments ({activeShipments.length})
            {activeTab === "active" && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("returns")}
            className={`pb-4 text-sm font-bold font-sora tracking-wide transition-all relative ${
              activeTab === "returns" 
                ? "text-blue-600 dark:text-blue-400" 
                : "text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            Return Pickups ({returnPickups.length})
            {activeTab === "returns" && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`pb-4 text-sm font-bold font-sora tracking-wide transition-all relative ${
              activeTab === "history" 
                ? "text-blue-600 dark:text-blue-400" 
                : "text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            Dropoff History ({completedShipments.length})
            {activeTab === "history" && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
            )}
          </button>
        </div>

        {/* SHIPMENTS LIST RENDERING */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500">
            <Loader2 className="animate-spin text-osc-blue mb-4" size={40} />
            <p className="text-sm font-semibold">Updating logistics board...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            
            {/* AVAILABLE JOBS TAB */}
            {activeTab === "available" && (
              <motion.div
                key="available-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {availableOrders.map((order) => (
                  <motion.div
                    key={order._id}
                    whileHover={{ y: -4 }}
                    className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm p-6 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      {/* Card Header ID & Status */}
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-blue-600 dark:text-blue-400 font-sora">
                          #{order._id.slice(-6).toUpperCase()}
                        </span>
                        <Badge className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase tracking-wider ${statusColors[order.status] || ""}`}>
                          Ready to Pick
                        </Badge>
                      </div>

                      {/* ROUTE FLOW (Store to Customer) */}
                      <div className="relative pl-6 py-1">
                        {/* Dotted Vertical Route Line */}
                        <div className="absolute left-2.5 top-5 bottom-5 w-0.5 border-l-2 border-dashed border-gray-200 dark:border-gray-800" />

                        {/* Node 1: Vendor Shop */}
                        <div className="relative mb-6">
                          <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950 border-2 border-blue-500 flex items-center justify-center text-blue-500">
                            <Store size={10} />
                          </div>
                          <div>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Store Pickup</span>
                            <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                              {order.vendorId?.shopName || "Partner Shop"}
                            </h4>
                            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                              <MapPin size={11} /> Pune, MH
                            </p>
                            {order.vendorId?.mobile && (
                              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                                <Phone size={11} /> {order.vendorId.mobile}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Node 2: Customer Address */}
                        <div className="relative">
                          <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-green-50 dark:bg-green-950 border-2 border-green-500 flex items-center justify-center text-green-500">
                            <User size={10} />
                          </div>
                          <div>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Customer Delivery</span>
                            <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                              {order.customer?.name}
                            </h4>
                            <p className="text-xs text-gray-500 mt-1 flex items-start gap-1 leading-relaxed">
                              <MapPin size={11} className="mt-0.5 shrink-0" />
                              <span>{order.customer?.address}</span>
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                              <Phone size={11} /> {order.customer?.phone}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Packages list */}
                      <div className="border-t border-gray-100 dark:border-gray-850 pt-4 space-y-1.5">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Package Details</span>
                        <div className="bg-gray-50 dark:bg-gray-850 p-3 rounded-xl space-y-1 max-h-[80px] overflow-y-auto">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs text-gray-600 dark:text-gray-300">
                              <span className="truncate pr-4">{item.name}</span>
                              <span className="font-bold shrink-0">x{item.qty}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Cash/Total */}
                      <div className="flex justify-between items-center bg-blue-50/20 dark:bg-blue-950/10 p-3 rounded-xl">
                        <span className="text-xs font-semibold text-gray-500">Value of Package</span>
                        <span className="text-sm font-bold text-blue-600 dark:text-blue-400">₹{order.totalAmount}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAcceptDelivery(order._id)}
                      className="btn-primary w-full mt-6 py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transform active:scale-95 transition-transform"
                    >
                      <CheckCircle2 size={15} />
                      Accept Delivery Job
                    </button>
                  </motion.div>
                ))}

                {availableOrders.length === 0 && (
                  <div className="col-span-full bg-white dark:bg-gray-900 rounded-[24px] p-12 text-center border border-gray-100 dark:border-gray-800">
                    <PackageOpen className="mx-auto text-gray-350 mb-4 animate-bounce" size={44} />
                    <h3 className="text-lg font-sora font-bold text-gray-800 dark:text-white">All Pickups Handled</h3>
                    <p className="text-sm text-gray-400 max-w-xs mx-auto mt-2">
                      There are currently no customer packages waiting at the regional shops.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {/* ACTIVE SHIPMENTS TAB */}
            {activeTab === "active" && (
              <motion.div
                key="active-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {myShipments
                  .filter((o) => o.status !== "delivered" && o.status !== "cancelled")
                  .map((order) => (
                    <motion.div
                      key={order._id}
                      className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                    >
                      {/* Left Block: ID & Status */}
                      <div className="md:col-span-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-blue-600 dark:text-blue-400 font-sora">
                            #{order._id.slice(-6).toUpperCase()}
                          </span>
                        </div>
                        <Badge className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase tracking-wider block w-fit ${statusColors[order.status] || ""}`}>
                          {order.status === "confirmed" ? "Accepted Pickup" : order.status}
                        </Badge>
                        <div className="text-[10px] text-gray-400">
                          Assigned on {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </div>

                      {/* Mid-Left Block: Store Details */}
                      <div className="md:col-span-3 text-xs space-y-1 border-l-2 border-blue-500 pl-4">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Pickup Shop</span>
                        <h4 className="font-bold text-sm text-gray-800 dark:text-white">
                          {order.vendorId?.shopName || "Partner Store"}
                        </h4>
                        <p className="text-gray-500 mt-1 flex items-center gap-1"><MapPin size={11} /> Pune, MH</p>
                        {order.vendorId?.mobile && (
                          <a href={`tel:${order.vendorId.mobile}`} className="text-blue-600 hover:underline flex items-center gap-1">
                            <Phone size={11} /> {order.vendorId.mobile}
                          </a>
                        )}
                      </div>

                      {/* Mid-Right Block: Destination Details */}
                      <div className="md:col-span-3 text-xs space-y-1 border-l-2 border-green-500 pl-4">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Ship to Client</span>
                        <h4 className="font-bold text-sm text-gray-800 dark:text-white">
                          {order.customer?.name}
                        </h4>
                        <p className="text-gray-500 mt-1 flex items-start gap-1 leading-relaxed">
                          <MapPin size={11} className="mt-0.5 shrink-0 text-gray-400" />
                          <span>{order.customer?.address}</span>
                        </p>
                        {order.customer?.phone && (
                          <a href={`tel:${order.customer.phone}`} className="text-green-600 hover:underline flex items-center gap-1">
                            <Phone size={11} /> {order.customer.phone}
                          </a>
                        )}
                      </div>

                      {/* Right Action Block */}
                      <div className="md:col-span-3 flex flex-col justify-center">
                        {order.status === "confirmed" && (
                          <button
                            onClick={() => handleUpdateStatus(order._id, "shipped")}
                            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/10 transition"
                          >
                            <Truck size={14} /> Start Dispatch (Ship)
                          </button>
                        )}
                        
                        {order.status === "shipped" && (
                          <button
                            onClick={() => handleUpdateStatus(order._id, "delivered")}
                            className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:opacity-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-green-500/10 transition"
                          >
                            <CheckCircle2 size={14} /> Confirm Dropoff (Delivered)
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}

                {activeShipments.length === 0 && (
                  <div className="bg-white dark:bg-gray-900 rounded-[24px] p-12 text-center border border-gray-100 dark:border-gray-800">
                    <Briefcase className="mx-auto text-gray-350 mb-4" size={44} />
                    <h3 className="text-lg font-sora font-bold text-gray-800 dark:text-white">No Active Shipments</h3>
                    <p className="text-sm text-gray-400 max-w-xs mx-auto mt-2">
                      Go to the **Available Jobs** tab to accept package pick-ups.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {/* RETURN PICKUPS TAB */}
            {activeTab === "returns" && (
              <motion.div
                key="returns-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {returnPickups.map((ret) => (
                  <motion.div
                    key={ret._id}
                    className="bg-white dark:bg-gray-900 rounded-[24px] border border-amber-200/60 dark:border-gray-800 shadow-sm p-6 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                            Return ID: #{ret._id.slice(-8).toUpperCase()}
                          </span>
                          <h4 className="text-base font-bold font-sora text-slate-900 dark:text-white mt-0.5">
                            Order #{ret.orderNumber || "—"}
                          </h4>
                        </div>
                        <Badge className="px-2.5 py-0.5 text-[9px] font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200 uppercase">
                          {ret.status.replace(/_/g, " ")}
                        </Badge>
                      </div>

                      {/* Items to pick up */}
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-1 text-xs">
                        <span className="font-bold text-gray-500 uppercase text-[10px] block">Items for Pickup</span>
                        {ret.items?.map((item: any, iIdx: number) => (
                          <div key={iIdx} className="flex justify-between font-semibold text-slate-800 dark:text-slate-200">
                            <span>{item.name}</span>
                            <span className="font-mono text-gray-500">Qty: {item.quantity}</span>
                          </div>
                        ))}
                      </div>

                      {/* Customer Address (Pickup Point) */}
                      <div className="space-y-1 text-xs">
                        <span className="font-bold text-gray-400 uppercase text-[10px] block">Customer Pickup Point</span>
                        <p className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                          <User size={13} className="text-gray-400" /> {ret.customer?.name}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                          <Phone size={13} className="text-gray-400" />
                          <a href={`tel:${ret.customer?.phone}`} className="font-bold text-blue-600 underline">
                            {ret.customer?.phone}
                          </a>
                        </p>
                        <p className="text-gray-600 dark:text-gray-300 flex items-start gap-1.5">
                          <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" /> {ret.customer?.address}
                        </p>
                      </div>

                      {/* Destination Vendor */}
                      {ret.vendorId && (
                        <div className="p-2.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl text-xs space-y-0.5">
                          <span className="text-[10px] font-bold text-blue-700 uppercase block">Drop-off Destination</span>
                          <p className="font-bold text-slate-800 dark:text-white">{ret.vendorId.shopName || ret.vendorId.name}</p>
                          <p className="text-gray-500 text-[11px]">{ret.vendorId.mobile || ret.vendorId.email}</p>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                      {ret.status === "PICKUP_ASSIGNED" && (
                        <button
                          onClick={() => handleMarkReturnPickedUp(ret._id)}
                          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <Package size={14} /> Confirm Picked Up from Customer
                        </button>
                      )}

                      {ret.status === "PICKED_UP" && (
                        <button
                          onClick={() => handleMarkReturnReceived(ret._id)}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <CheckCircle2 size={14} /> Confirm Handover to Vendor / Hub
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}

                {returnPickups.length === 0 && (
                  <div className="col-span-2 bg-white dark:bg-gray-900 rounded-[24px] p-12 text-center border border-gray-100 dark:border-gray-800">
                    <PackageCheck className="mx-auto text-gray-350 mb-4" size={44} />
                    <h3 className="text-lg font-sora font-bold text-gray-800 dark:text-white">No Return Pickups Assigned</h3>
                    <p className="text-sm text-gray-400 max-w-xs mx-auto mt-2">
                      When customers request product returns and you are assigned, they will appear here.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {/* DROP-OFF HISTORY TAB */}
            {activeTab === "history" && (
              <motion.div
                key="history-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {completedShipments.map((order) => (
                  <div
                    key={order._id}
                    className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center opacity-85 hover:opacity-100 transition-opacity"
                  >
                    {/* Left: ID & Completed Date */}
                    <div className="md:col-span-3 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-gray-500 font-sora">
                          #{order._id.slice(-6).toUpperCase()}
                        </span>
                      </div>
                      <Badge className="px-2.5 py-0.5 text-[9px] font-bold rounded-full bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 border border-green-150">
                        Delivered
                      </Badge>
                      {order.updatedAt && (
                        <div className="text-[10px] text-gray-400">
                          Completed: {new Date(order.updatedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    {/* Mid-Left: Store */}
                    <div className="md:col-span-3 text-xs space-y-1">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Store</span>
                      <p className="font-bold text-gray-700 dark:text-gray-200">{order.vendorId?.shopName || "Partner Shop"}</p>
                    </div>

                    {/* Mid-Right: Customer */}
                    <div className="md:col-span-3 text-xs space-y-1">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Customer</span>
                      <p className="font-bold text-gray-700 dark:text-gray-200">{order.customer?.name}</p>
                      <p className="text-[11px] text-gray-550 truncate">{order.customer?.address}</p>
                    </div>

                    {/* Right: Revenue/Earnings */}
                    <div className="md:col-span-3 flex justify-between items-center bg-gray-50 dark:bg-gray-800/30 p-3.5 rounded-xl">
                      <span className="text-xs font-semibold text-gray-400">Agent Fee Earned</span>
                      <span className="text-sm font-bold text-green-600 dark:text-green-400 flex items-center gap-0.5">
                        <TrendingUp size={13} /> +₹40.00
                      </span>
                    </div>
                  </div>
                ))}

                {completedShipments.length === 0 && (
                  <div className="bg-white dark:bg-gray-900 rounded-[24px] p-12 text-center border border-gray-100 dark:border-gray-800">
                    <CheckCircle className="mx-auto text-gray-350 mb-4" size={44} />
                    <h3 className="text-lg font-sora font-bold text-gray-800 dark:text-white">No Dropoffs Yet</h3>
                    <p className="text-sm text-gray-400 max-w-xs mx-auto mt-2">
                      When you successfully deliver active packages, they will be listed here.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        )}

      </main>
      <Footer />
    </div>
  );
};

export default DeliveryDashboard;
