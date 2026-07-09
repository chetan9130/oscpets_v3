import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { IndianRupee, Loader2, ArrowLeft, ShieldCheck, MapPin, User, Phone, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { API_URL as API } from "@/lib/utils";
const Checkout = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?._id) {
      setName(`${user.firstName || ""} ${user.lastName || ""}`.trim());
      setPhone(user.phone || "");
      
      // Attempt to load their default address
      axios
        .get(`${API}/users/${user._id}/addresses`)
        .then((res) => {
          if (res.data.length > 0) {
            setAddress(res.data[0].address);
          }
        })
        .catch(() => {});
    }
  }, []);

  const totalAmount = cart.reduce(
    (sum: number, item: any) => sum + item.price * item.qty,
    0
  );

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }

    try {
      setLoading(true);
      await axios.post(`${API}/orders/checkout`, {
        userId: user._id || null,
        customer: {
          name,
          phone,
          address,
        },
        cart: cart.map((i: any) => ({
          productId: i._id,
          vendorId: i.vendorId,
          name: i.name,
          price: i.price,
          qty: i.qty,
        })),
      });

      localStorage.removeItem("cart");
      toast({ title: "Order placed successfully! 🎉" });
      navigate("/myorders");
    } catch (err: any) {
      console.error("Checkout Error:", err);
      toast({
        title: err.response?.data?.error || "Failed to place order",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 flex flex-col font-sans">
        <Header />
        <main className="flex-grow pt-32 pb-16 px-4 flex items-center justify-center">
          <div className="glass-card p-10 text-center max-w-md border border-white/40 dark:border-gray-700/20 space-y-4">
            <h2 className="text-xl font-bold font-sora">Your Cart is Empty</h2>
            <p className="text-sm text-gray-500">Explore the pet store to add products before checking out.</p>
            <Link to="/store" className="btn-primary inline-block">Go Shopping</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>Checkout | Order Placement | OSCPETS</title>
      </Helmet>
      <Header />
      
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[10%] right-[10%] w-[35rem] h-[35rem] rounded-full bg-blue-100/30 blur-3xl" />
        <div className="absolute bottom-[20%] left-[5%] w-[40rem] h-[40rem] rounded-full bg-cyan-100/20 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-5xl mx-auto w-full">
        
        {/* Navigation back */}
        <div className="mb-6">
          <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-500 hover:text-osc-blue transition-colors">
            <ArrowLeft size={16} /> Return to Cart
          </Link>
        </div>

        {/* Title */}
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold font-sora text-osc-slate dark:text-white">Secure Checkout</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
            Please review your item summary and enter your delivery details to place your order.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* CUSTOMER INFO & FORM */}
          <div className="lg:col-span-7">
            <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
              <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-750 pb-3 flex items-center gap-2">
                <ShieldCheck size={20} className="text-green-500" /> Shipping Details
              </h3>

              <form onSubmit={placeOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      maxLength={10}
                      className="w-full pl-12 pr-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Shipping Address</label>
                  <div className="relative">
                    <MapPin size={16} className="absolute left-4 top-4 text-gray-400" />
                    <textarea
                      placeholder="Enter delivery address, Landmark, City, Pincode"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold h-24 resize-none transition"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-4 mt-6 flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10 text-base font-bold"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={18} /> Placing Order...
                    </>
                  ) : (
                    <>
                      Place Order (₹{totalAmount.toLocaleString()})
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* CART SUMMARY SIDEBAR */}
          <div className="lg:col-span-5">
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
              <h3 className="text-lg font-bold font-sora text-osc-slate dark:text-white border-b border-gray-150 pb-3">
                Order Summary
              </h3>

              <div className="divide-y divide-gray-100 dark:divide-gray-750/50 space-y-3.5">
                {cart.map((item: any, i: number) => (
                  <div key={i} className={`flex justify-between items-start gap-4 ${i > 0 ? "pt-3.5" : ""}`}>
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm text-osc-slate dark:text-white leading-tight">{item.name}</p>
                      <p className="text-xs text-gray-400 font-bold">Qty: {item.qty} × ₹{item.price}</p>
                    </div>
                    <span className="font-bold text-sm text-osc-slate dark:text-white shrink-0">
                      ₹{(item.price * item.qty).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 dark:border-gray-750 pt-4 flex justify-between items-center font-bold text-lg text-osc-slate dark:text-white">
                <span>Total Payment</span>
                <span className="font-sora text-xl">₹{totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

        </div>

      </main>

      <Footer />
    </div>
  );
};

export default Checkout;
