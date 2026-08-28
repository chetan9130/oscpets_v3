import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Store,
  Plus,
  Trash2,
  Edit2,
  LogOut,
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  X,
  RefreshCw,
  CheckCircle,
  Truck,
  PackageCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_URL as API_BASE, formatImageUrl } from "@/lib/utils";
const VendorDashboard: React.FC = () => {
  const { toast } = useToast();
  const [vendor, setVendor] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<"products" | "orders" | "returns" | "financials">("products");

  // State lists
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [vendorReturns, setVendorReturns] = useState<any[]>([]);
  const [selectedReturnImage, setSelectedReturnImage] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalRevenue: 0
  });

  const [ledgerSummary, setLedgerSummary] = useState({
    availableBalance: 0,
    pendingHold: 0,
    totalSettled: 0,
    totalEarned: 0,
  });
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);

  // Modal controls
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editProduct, setEditProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [productForm, setProductForm] = useState({ name: "", price: "", stock: "", category: "Food", description: "" });
  const [productImages, setProductImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<{ url: string; public_id: string }[]>([]);
  const [deletedImageIds, setDeletedImageIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("vendor");
      if (stored) {
        setVendor(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadVendorData = async () => {
    if (!vendor?._id) return;
    try {
      // Load stats
      const statsRes = await axios.get(`/vendor-dashboard/${vendor._id}`);
      setStats(statsRes.data);

      // Load products
      const productsRes = await axios.get(`/products/vendor/${vendor._id}`);
      setProducts(productsRes.data);

      // Load orders
      const ordersRes = await axios.get(`/orders/vendor/${vendor._id}`);
      setOrders(ordersRes.data);

      // Load returns for this vendor
      const returnsRes = await axios.get(`/returns/vendor/${vendor._id}`).catch(() => ({ data: { returns: [] } }));
      if (returnsRes.data?.returns) {
        setVendorReturns(returnsRes.data.returns);
      }

      // Load Financial Ledger & Balance
      const balanceRes = await axios.get(`/payments/balance/vendor/${vendor._id}`).catch(() => ({ data: { balance: {} } }));
      if (balanceRes.data?.balance) {
        setLedgerSummary(balanceRes.data.balance);
      }

      const ledgerRes = await axios.get(`/payments/ledger/vendor/${vendor._id}`).catch(() => ({ data: { entries: [] } }));
      if (ledgerRes.data?.entries) {
        setLedgerEntries(ledgerRes.data.entries);
      }
    } catch (err) {
      console.error("Failed to load vendor dashboard details", err);
    }
  };

  useEffect(() => {
    if (vendor) {
      loadVendorData();
    }
  }, [vendor]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("vendorId", vendor._id);
    data.append("name", productForm.name);
    data.append("price", productForm.price);
    data.append("stock", productForm.stock);
    data.append("category", productForm.category);
    data.append("description", productForm.description);
    
    productImages.forEach((file) => {
      data.append("images", file);
    });

    try {
      await axios.post("/products", data);
      toast({ title: "Product added successfully!" });
      setShowAddProduct(false);
      setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
      setProductImages([]);
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to add product", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    setLoading(true);
    const data = new FormData();
    data.append("name", productForm.name);
    data.append("price", productForm.price);
    data.append("stock", productForm.stock);
    data.append("category", productForm.category);
    data.append("description", productForm.description);
    data.append("deletedImageIds", JSON.stringify(deletedImageIds));
    
    productImages.forEach((file) => {
      data.append("images", file);
    });

    try {
      await axios.put(`/products/${editProduct._id}`, data);
      toast({ title: "Product updated successfully!" });
      setEditProduct(null);
      setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
      setProductImages([]);
      setExistingImages([]);
      setDeletedImageIds([]);
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to update product", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await axios.delete(`/products/${id}`);
      toast({ title: "Product deleted successfully!" });
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to delete product", variant: "destructive" });
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await axios.put(`/orders/${orderId}`, { status: newStatus });
      toast({ title: `Order status updated to ${newStatus}` });
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to update order status", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 text-gray-900 dark:text-gray-100 flex flex-col font-sans">
      <Helmet>
        <title>Vendor Dashboard | Seller Partner Panel | OSCPETS</title>
      </Helmet>
      
      {/* NAVBAR */}
      <header className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 py-4 px-6 shadow-sm flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <img
            src="/lovable-uploads/oscnew.png"
            alt="OSCPETS"
            className="h-10 object-contain"
          />
          <span className="h-5 w-px bg-gray-300 dark:bg-gray-700 inline-block" />
          <span className="text-sm font-bold bg-gradient-to-r from-osc-blue to-osc-cyan bg-clip-text text-transparent flex items-center gap-1.5">
            <Store size={16} /> Vendor Partner Panel
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{vendor?.name}</div>
            <div className="text-xs text-gray-500">{vendor?.email}</div>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("vendor");
              window.location.href = "/login";
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/45 text-red-600 rounded-xl transition text-xs font-bold"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* DASHBOARD HERO */}
      <main className="flex-grow p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-sora text-osc-slate dark:text-white">Store Vendor Dashboard</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              Manage your pet store products, handle customer orders, and track your revenue.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadVendorData}
              className="p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 shadow-sm"
            >
              <RefreshCw size={18} />
            </button>
            <button
              onClick={() => {
                setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
                setProductImages([]);
                setShowAddProduct(true);
              }}
              className="btn-primary flex items-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10"
            >
              <Plus size={18} /> Add Store Product
            </button>
          </div>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Products</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.totalProducts}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Package size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Orders</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.totalOrders}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <ShoppingBag size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Customers</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.totalCustomers}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Users size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Total Revenue</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">₹{stats.totalRevenue.toLocaleString()}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        {/* SUBTABS */}
        <div className="border-b border-gray-100 dark:border-gray-800 flex gap-6">
          <button
            onClick={() => setActiveSubTab("products")}
            className={`pb-3 font-bold text-sm transition-all border-b-2 ${
              activeSubTab === "products"
                ? "border-osc-blue text-osc-blue"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            My Products ({products.length})
          </button>
          <button
            onClick={() => setActiveSubTab("orders")}
            className={`pb-3 font-bold text-sm transition-all border-b-2 ${
              activeSubTab === "orders"
                ? "border-osc-blue text-osc-blue"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Incoming Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveSubTab("returns")}
            className={`pb-3 font-bold text-sm transition-all border-b-2 ${
              activeSubTab === "returns"
                ? "border-osc-blue text-osc-blue"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Return Requests ({vendorReturns.length})
          </button>
          <button
            onClick={() => setActiveSubTab("financials")}
            className={`pb-3 font-bold text-sm transition-all border-b-2 ${
              activeSubTab === "financials"
                ? "border-osc-blue text-osc-blue"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Financials & Settlements
          </button>
        </div>

        {/* PRODUCTS LIST */}
        {activeSubTab === "products" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {products.map((p) => (
              <div key={p._id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <img
                    src={p.imageUrl ? formatImageUrl(p.imageUrl, API_BASE) : "https://via.placeholder.com/300x180?text=Product+Image"}
                    alt={p.name}
                    className="w-full h-44 object-cover border-b"
                  />
                  <div className="p-5 space-y-2">
                    <span className="px-2 py-0.5 text-xs bg-orange-50 dark:bg-orange-950/20 text-orange-600 font-bold rounded-md capitalize">
                      {p.category}
                    </span>
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white line-clamp-1">{p.name}</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm line-clamp-2">{p.description || "No description provided."}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-gray-50 dark:border-gray-700/50 mt-auto">
                  <div>
                    <div className="text-xs text-gray-400">Price & Stock</div>
                    <div className="font-extrabold text-gray-900 dark:text-white">
                      ₹{p.price} <span className="text-xs text-gray-400 font-normal">({p.stock} in stock)</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditProduct(p);
                        setProductForm({
                          name: p.name,
                          price: p.price.toString(),
                          stock: p.stock.toString(),
                          category: p.category,
                          description: p.description || ""
                        });
                        setExistingImages(p.images || []);
                        setProductImages([]);
                        setDeletedImageIds([]);
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-xl"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(p._id)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {products.length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-500 bg-white dark:bg-gray-800 rounded-2xl border border-dashed">
                You haven't listed any products in your store yet.
              </div>
            )}
          </div>
        )}

        {/* ORDERS LIST */}
        {activeSubTab === "orders" && (
          <div className="glass-card border border-white/40 dark:border-gray-700/20 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                    <th className="p-4 font-bold text-gray-550 text-xs">Order ID & Date</th>
                    <th className="p-4 font-bold text-gray-550 text-xs">Customer Details</th>
                    <th className="p-4 font-bold text-gray-550 text-xs">Items Ordered</th>
                    <th className="p-4 font-bold text-gray-550 text-xs">Total Price</th>
                    <th className="p-4 font-bold text-gray-550 text-xs">Delivery Partner</th>
                    <th className="p-4 font-bold text-gray-550 text-xs">Current Status</th>
                    <th className="p-4 font-bold text-gray-550 text-xs text-right">Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4">
                        <div className="font-bold text-xs text-gray-800 dark:text-gray-200">#{o._id.slice(-8).toUpperCase()}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5">{new Date(o.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-sm">{o.customer?.name}</div>
                        <div className="text-xs text-gray-450 font-bold">{o.customer?.phone}</div>
                        <div className="text-xs text-gray-500 line-clamp-1 max-w-[200px]">{o.customer?.address}</div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {o.items?.map((item: any, idx: number) => (
                            <div key={idx} className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                              {item.name} <span className="text-gray-400 font-bold">x{item.qty || item.quantity || 1}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 font-bold text-sm text-gray-905 dark:text-white">₹{o.totalAmount.toLocaleString()}</td>
                      <td className="p-4">
                        {o.agentId ? (
                          <div className="text-xs font-bold text-[#0066FF]">
                            <div className="flex items-center gap-1">
                              <Truck size={12} /> {o.agentId.name}
                            </div>
                            {o.agentId.phone && <div className="text-[10px] text-gray-400 font-normal mt-0.5">{o.agentId.phone}</div>}
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-900 border text-gray-400">
                            Assigning partner...
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border capitalize ${
                          o.status === "completed" || o.status === "delivered"
                            ? "bg-green-50/80 border-green-200/50 text-green-600"
                            : o.status === "shipped"
                            ? "bg-indigo-50/80 border-indigo-200/50 text-indigo-600"
                            : o.status === "ready_to_pick"
                            ? "bg-teal-50/80 border-teal-200/50 text-teal-600"
                            : o.status === "cancelled"
                            ? "bg-red-50/80 border-red-200/50 text-red-600"
                            : "bg-amber-50/80 border-amber-200/50 text-amber-600"
                        }`}>
                          {o.status === "ready_to_pick" ? "Ready to Pick" : o.status}
                        </span>
                      </td>
                      <td className="p-4 text-right flex justify-end gap-1.5">
                        {(o.status === "pending" || o.status === "confirmed" || o.status === "processing") && (
                          <button
                            onClick={() => handleUpdateOrderStatus(o._id, "ready_to_pick")}
                            className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-600 rounded-lg dark:bg-teal-950/20"
                            title="Mark Ready to Pick"
                          >
                            <PackageCheck size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => handleUpdateOrderStatus(o._id, "shipped")}
                          className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg dark:bg-indigo-950/20"
                          title="Mark as Shipped"
                        >
                          <Truck size={14} />
                        </button>
                        <button
                          onClick={() => handleUpdateOrderStatus(o._id, "delivered")}
                          className="p-1.5 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg dark:bg-green-950/20"
                          title="Mark as Delivered"
                        >
                          <PackageCheck size={14} />
                        </button>
                        <button
                          onClick={() => handleUpdateOrderStatus(o._id, "cancelled")}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg dark:bg-red-950/20"
                          title="Cancel Order"
                        >
                          <X size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-gray-400 font-semibold">No incoming orders found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RETURNS SUBTAB */}
        {activeSubTab === "returns" && (
          <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
              <div>
                <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                  <RefreshCw className="text-amber-500" size={20} /> Product Return Requests
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Customer return requests, uploaded evidence photos, pickup statuses, and refund calculations for your items.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="pb-3">Return ID / Order</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Returned Product(s)</th>
                    <th className="pb-3">Reason / Note</th>
                    <th className="pb-3">Evidence</th>
                    <th className="pb-3">Refund Amount</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                  {vendorReturns.map((ret: any) => (
                    <tr key={ret._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="py-3.5">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200 block text-[11px]">
                          #{ret._id.slice(-8).toUpperCase()}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          Order #{ret.orderNumber || (ret.orderId?._id ? ret.orderId._id.slice(-6) : "—")}
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          {new Date(ret.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <p className="font-bold text-slate-800 dark:text-slate-200">{ret.customer?.name || "Customer"}</p>
                        <p className="text-gray-400 text-[11px]">{ret.customer?.phone || "—"}</p>
                      </td>

                      <td className="py-3.5 space-y-1">
                        {ret.items?.map((item: any, idx: number) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                            <span className="text-gray-400 font-mono text-[10px]">x{item.quantity}</span>
                          </div>
                        ))}
                      </td>

                      <td className="py-3.5 max-w-xs">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">
                          {(ret.items?.[0]?.reason || "OTHER").replace(/_/g, " ")}
                        </span>
                        {ret.items?.[0]?.description && (
                          <p className="text-gray-500 text-[11px] mt-1 line-clamp-2 italic">
                            "{ret.items[0].description}"
                          </p>
                        )}
                        {ret.rejectionReason && (
                          <p className="text-red-500 text-[10px] mt-1 font-semibold">
                            Rejected: {ret.rejectionReason}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ret.items?.flatMap((i: any) => i.images || []).map((imgUrl: string, imgIdx: number) => (
                            <img
                              key={imgIdx}
                              src={imgUrl}
                              alt="Evidence"
                              onClick={() => setSelectedReturnImage(imgUrl)}
                              className="w-9 h-9 object-cover rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                          ))}
                          {(!ret.items || !ret.items.some((i: any) => i.images && i.images.length > 0)) && (
                            <span className="text-gray-400 text-[11px] italic">No photos</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 font-bold font-sora text-sm text-osc-blue">
                        ₹{ret.totalRefundAmount?.toLocaleString() || 0}
                      </td>

                      <td className="py-3.5 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-block border ${
                            ret.status === "REFUNDED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : ret.status === "RETURN_REJECTED"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : ret.status === "RETURN_APPROVED"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {ret.status.replace(/_/g, " ")}
                        </span>
                        {ret.pickup?.deliveryPartner && (
                          <span className="block text-[10px] text-gray-400 mt-1">
                            Pickup: {ret.pickup.deliveryPartner.name}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {vendorReturns.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-gray-400 font-semibold">
                        No return requests found for your store products.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Photo Modal */}
            {selectedReturnImage && (
              <div
                onClick={() => setSelectedReturnImage(null)}
                className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4"
              >
                <div className="relative max-w-xl max-h-[85vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2">
                  <img
                    src={selectedReturnImage}
                    alt="Evidence Preview"
                    className="max-h-[75vh] w-auto mx-auto object-contain rounded-xl"
                  />
                  <button
                    onClick={() => setSelectedReturnImage(null)}
                    className="absolute top-4 right-4 bg-slate-900/70 text-white rounded-full p-2 hover:bg-slate-900"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FINANCIALS & SETTLEMENTS */}
        {activeSubTab === "financials" && (
          <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
              <div>
                <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                  <TrendingUp className="text-osc-blue" size={20} /> Vendor Earnings & Ledger Balance
                </h2>
                <p className="text-xs text-gray-400 mt-1">Immutable transaction ledger with automated platform commission & disbursements</p>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Available Balance</span>
                  <span className="text-xl font-black text-green-600 dark:text-green-400">
                    ₹{(ledgerSummary.availableBalance || 0).toLocaleString()}
                  </span>
                </div>
                <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Hold Queue</span>
                  <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                    ₹{(ledgerSummary.pendingHold || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="pb-3">Entry / Type</th>
                    <th className="pb-3">Gross Amount</th>
                    <th className="pb-3">Platform Fee</th>
                    <th className="pb-3">Net Credit</th>
                    <th className="pb-3">Balance After</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                  {ledgerEntries.map((entry: any) => (
                    <tr key={entry._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="py-3.5">
                        <p className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                          {entry.type}
                        </p>
                        <p className="text-[10px] text-gray-400 font-mono">{entry.referenceId || "Store Sale"}</p>
                      </td>
                      <td className="py-3.5 font-semibold text-gray-600 dark:text-gray-300">
                        ₹{entry.grossAmount?.toLocaleString() || 0}
                      </td>
                      <td className="py-3.5 text-red-500 font-semibold">
                        -₹{entry.platformFee?.toLocaleString() || 0}
                      </td>
                      <td className="py-3.5 font-extrabold text-sm text-green-600 dark:text-green-400">
                        ₹{entry.netAmount?.toLocaleString()}
                      </td>
                      <td className="py-3.5 font-mono text-gray-600 dark:text-gray-300 font-semibold">
                        ₹{entry.balanceAfter?.toLocaleString()}
                      </td>
                      <td className="py-3.5 text-gray-500 text-[11px]">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          entry.status === "CONFIRMED"
                            ? "bg-green-50 text-green-600 dark:bg-green-950/20"
                            : entry.status === "HOLD"
                            ? "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                            : "bg-blue-50 text-blue-600 dark:bg-blue-950/20"
                        }`}>
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {ledgerEntries.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400 text-xs font-semibold">
                        No ledger transactions yet. Earnings from fulfilled store orders will appear here automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {(showAddProduct || editProduct) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">{editProduct ? "Edit Product" : "Add Store Product"}</h3>
              <button
                onClick={() => {
                  setShowAddProduct(false);
                  setEditProduct(null);
                }}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={editProduct ? handleEditProduct : handleAddProduct} className="p-6 space-y-4">
              <input
                placeholder="Product Name"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              />

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="number"
                  placeholder="Price (₹)"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Stock count"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                />
              </div>

              <select
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold text-gray-700 dark:text-gray-300"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
              >
                <option value="Food">Food</option>
                <option value="Toys">Toys</option>
                <option value="Accessories">Accessories</option>
                <option value="Clothing">Clothing</option>
                <option value="Grooming">Grooming</option>
              </select>

              <textarea
                placeholder="Product Description"
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none resize-none text-sm font-semibold"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
              />

              {/* Existing Images for Edit */}
              {editProduct && existingImages.length > 0 && (
                <div>
                  <label className="block text-xs text-gray-400 mb-2">Current Images</label>
                  <div className="flex flex-wrap gap-2">
                    {existingImages.map((img) => (
                      <div key={img.public_id} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 group">
                        <img src={formatImageUrl(img.url, API_BASE)} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setDeletedImageIds((prev) => [...prev, img.public_id]);
                            setExistingImages((prev) => prev.filter((item) => item.public_id !== img.public_id));
                          }}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity rounded-xl"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Images */}
              <div>
                <label className="block text-xs text-gray-450 mb-1">Upload Product Images (Max 5)</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => {
                    if (e.target.files) {
                      const filesArray = Array.from(e.target.files);
                      setProductImages((prev) => [...prev, ...filesArray].slice(0, 5));
                    }
                  }}
                />
              </div>

              {/* Selected Files Preview List */}
              {productImages.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-[10px] text-gray-400 font-bold uppercase">Files to upload ({productImages.length})</span>
                  <div className="flex flex-wrap gap-2">
                    {productImages.map((file, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 group">
                        <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setProductImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity rounded-xl"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 bg-gradient-to-r from-[#0066FF] to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition shadow-md shadow-blue-500/10"
              >
                {loading ? "Saving..." : editProduct ? "Update Product" : "Add Store Product"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default VendorDashboard;
