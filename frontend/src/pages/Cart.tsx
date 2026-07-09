import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Minus, Plus, Trash2, ShoppingBag, MapPin, PlusCircle, ArrowRight, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { API_URL as API } from "@/lib/utils";
interface CartItem {
  _id: string;
  vendorId: string;
  name: string;
  price: number;
  qty: number;
}

interface Address {
  _id: string;
  label: string;
  address: string;
}

const Cart = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addingAddress, setAddingAddress] = useState(false);

  // Load cart & addresses
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));

    if (user?._id) {
      axios
        .get(`${API}/users/${user._id}/addresses`)
        .then((res) => {
          setAddresses(res.data);
          if (res.data.length > 0) {
            setSelectedAddress(res.data[0].address);
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const updateQty = (id: string, change: number) => {
    setCart((prev) =>
      prev.map((i) =>
        i._id === id ? { ...i, qty: Math.max(1, i.qty + change) } : i
      )
    );
  };

  const removeItem = (id: string) => {
    setCart((prev) => prev.filter((i) => i._id !== id));
    toast({ title: "Item removed from cart" });
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.trim() || !user?._id) return;

    try {
      const res = await axios.post(`${API}/users/${user._id}/addresses`, {
        label: addressLabel,
        address: newAddress,
      });

      setAddresses(res.data);
      setSelectedAddress(newAddress);
      setNewAddress("");
      setAddressLabel("Home");
      setAddingAddress(false);
      toast({ title: "New address added!" });
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Address error",
        variant: "destructive",
      });
    }
  };

  const checkout = async () => {
    if (!selectedAddress) {
      toast({ title: "Please select a delivery address", variant: "destructive" });
      return;
    }

    if (!user?._id) {
      toast({ title: "Please login to place an order", variant: "destructive" });
      navigate("/login");
      return;
    }

    try {
      await axios.post(`${API}/orders/checkout`, {
        userId: user._id,
        customer: {
          name: `${user.firstName} ${user.lastName}`,
          phone: user.phone,
          address: selectedAddress,
        },
        cart: cart.map(i => ({
          productId: i._id,
          vendorId: i.vendorId,
          name: i.name,
          price: i.price,
          qty: i.qty,
        })),
      });

      localStorage.removeItem("cart");
      setCart([]);
      toast({ title: "Order placed successfully 🎉" });
      navigate("/myorders");

    } catch (err: any) {
      console.error(err);
      toast({
        title: err.response?.data?.error || "Checkout failed",
        variant: "destructive",
      });
    }
  };

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>Shopping Cart | OSCPETS</title>
      </Helmet>
      <Header />
      
      {/* Background Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[15%] right-[10%] w-[30rem] h-[30rem] rounded-full bg-blue-100/40 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute bottom-[20%] left-[5%] w-[35rem] h-[35rem] rounded-full bg-cyan-50/30 dark:bg-cyan-950/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-5xl mx-auto w-full">
        
        {/* Title */}
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold font-sora text-osc-slate dark:text-white">Shopping Cart</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
            Review your items and complete checkout with your delivery details.
          </p>
        </div>

        {cart.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-12 text-center border border-white/40 dark:border-gray-700/20 max-w-xl mx-auto space-y-6"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 flex items-center justify-center text-osc-blue">
              <ShoppingBag size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold font-sora">Your Cart is Empty</h2>
              <p className="text-sm text-gray-500 max-w-xs mx-auto">
                Explore the OSCPETS store to find premium accessories, food, and toys for your pet.
              </p>
            </div>
            <Link to="/store" className="btn-primary inline-flex items-center gap-2 transform hover:scale-[1.02] transition-transform">
              Explore Store <ArrowRight size={16} />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* CART ITEMS LIST */}
            <div className="lg:col-span-7 space-y-4">
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-6">
                <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Items in Cart</h2>
                
                <div className="divide-y divide-gray-100 dark:divide-gray-750 space-y-4">
                  {cart.map((item, idx) => (
                    <div key={item._id} className={`flex items-center justify-between gap-4 ${idx > 0 ? "pt-4" : ""}`}>
                      <div className="space-y-1">
                        <h3 className="font-bold text-base text-osc-slate dark:text-white leading-tight">{item.name}</h3>
                        <p className="text-sm text-gray-400 font-bold">₹{item.price.toLocaleString()}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Qty controller pill */}
                        <div className="flex items-center bg-gray-50 dark:bg-gray-900 border border-gray-150/80 dark:border-gray-700 p-1 rounded-full shadow-sm">
                          <button
                            onClick={() => updateQty(item._id, -1)}
                            className="p-1.5 rounded-full hover:bg-white dark:hover:bg-gray-800 text-gray-500 transition-colors"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="px-3 text-sm font-bold text-osc-slate dark:text-white">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item._id, 1)}
                            className="p-1.5 rounded-full hover:bg-white dark:hover:bg-gray-800 text-gray-500 transition-colors"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {/* Remove item button */}
                        <button
                          onClick={() => removeItem(item._id)}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-full transition-colors"
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CHECKOUT / ADDRESS PANEL */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Address Selection Card */}
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                <div className="flex justify-between items-center border-b border-gray-150/80 dark:border-gray-750 pb-3">
                  <h3 className="text-lg font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                    <MapPin size={18} className="text-osc-blue" /> Delivery Address
                  </h3>
                  {addresses.length < 3 && !addingAddress && (
                    <button
                      onClick={() => setAddingAddress(true)}
                      className="text-xs font-bold text-osc-blue flex items-center gap-1 hover:underline"
                    >
                      <PlusCircle size={14} /> Add New
                    </button>
                  )}
                </div>

                {addingAddress ? (
                  <form onSubmit={addAddress} className="space-y-3.5 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Label</label>
                      <select
                        value={addressLabel}
                        onChange={(e) => setAddressLabel(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold outline-none focus:ring-2 focus:ring-osc-blue/20"
                      >
                        <option value="Home">Home 🏠</option>
                        <option value="Work">Work 🏢</option>
                        <option value="Other">Other 📍</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Full Address</label>
                      <textarea
                        value={newAddress}
                        onChange={(e) => setNewAddress(e.target.value)}
                        placeholder="House / Flat No, Pincode, City, State"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold outline-none focus:ring-2 focus:ring-osc-blue/20 h-16 resize-none"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-osc-blue hover:opacity-95 text-white text-xs font-bold rounded-full shadow-sm"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingAddress(false)}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold rounded-full"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3 pt-2">
                    {addresses.map((a) => (
                      <label
                        key={a._id}
                        className={`flex items-start gap-3 p-3.5 rounded-[16px] border transition cursor-pointer ${
                          selectedAddress === a.address
                            ? "bg-blue-50/20 border-osc-blue/50 dark:border-osc-blue"
                            : "border-gray-100 hover:bg-gray-50/30 dark:border-gray-800"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddress === a.address}
                          onChange={() => setSelectedAddress(a.address)}
                          className="mt-1 text-osc-blue focus:ring-osc-blue/20"
                        />
                        <div>
                          <span className="inline-block px-2 py-0.5 text-[9px] font-bold bg-blue-50/80 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100/50 rounded-full mb-1">
                            {a.label}
                          </span>
                          <p className="text-xs text-gray-600 dark:text-gray-300 font-semibold leading-relaxed">
                            {a.address}
                          </p>
                        </div>
                      </label>
                    ))}
                    {addresses.length === 0 && (
                      <p className="text-xs text-gray-400 text-center py-4 font-semibold">
                        No shipping address saved. Please add one above.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Order Summary & Pay */}
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                <h3 className="text-lg font-bold font-sora text-osc-slate dark:text-white border-b border-gray-150 pb-3">
                  Payment Summary
                </h3>

                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm text-gray-500 font-medium">
                    <span>Subtotal</span>
                    <span>₹{total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500 font-medium">
                    <span>Shipping fee</span>
                    <span className="text-green-600 font-bold">FREE</span>
                  </div>
                  
                  <div className="border-t border-gray-100 dark:border-gray-750 pt-3 flex justify-between items-center font-bold text-lg text-osc-slate dark:text-white">
                    <span>Total Amount</span>
                    <span className="font-sora">₹{total.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={checkout}
                  className="btn-primary w-full py-4 flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10 text-base font-bold mt-4"
                >
                  Confirm & Place Order
                </button>
              </div>

            </div>

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default Cart;
