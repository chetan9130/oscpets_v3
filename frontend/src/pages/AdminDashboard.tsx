import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import {
  Users,
  Store,
  Stethoscope,
  LayoutDashboard,
  Plus,
  Trash2,
  FileText,
  DollarSign,
  TrendingUp,
  Power,
  Eye,
  Check,
  X,
  FileCode,
  UserCheck,
  Truck,
  IndianRupee,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Package,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Stats {
  vetsCount: number;
  agentsCount: number;
  vendorsCount: number;
  petsCount: number;
  ordersCount: number;
  totalRevenue: number;
}

const AdminDashboard: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"overview" | "vets" | "agents" | "vendors" | "delivery" | "financials" | "returns">("overview");

  // State Lists
  const [vets, setVets] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [adminReturns, setAdminReturns] = useState<any[]>([]);
  const [returnStatusFilter, setReturnStatusFilter] = useState<string>("ALL");
  const [returnSearch, setReturnSearch] = useState<string>("");
  const [selectedReturnDetail, setSelectedReturnDetail] = useState<any | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>("");
  const [selectedDeliveryPartnerForPickup, setSelectedDeliveryPartnerForPickup] = useState<string>("");
  const [processingReturnAction, setProcessingReturnAction] = useState<boolean>(false);

  const [stats, setStats] = useState<Stats>({
    vetsCount: 0,
    agentsCount: 0,
    vendorsCount: 0,
    petsCount: 0,
    ordersCount: 0,
    totalRevenue: 0
  });

  // Financials & Settlements State
  const [financialOverview, setFinancialOverview] = useState({
    totalGrossRevenue: 0,
    totalPlatformCommission: 0,
    totalProviderEarnings: 0,
    totalRefunded: 0,
    paidTransactionsCount: 0,
    recentPayments: [] as any[],
  });
  const [settlements, setSettlements] = useState<any[]>([]);
  const [commissionConfigs, setCommissionConfigs] = useState<any[]>([]);
  const [editingCommission, setEditingCommission] = useState<any | null>(null);

  // Modal / Add Form States
  const [showAddVet, setShowAddVet] = useState(false);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddDelivery, setShowAddDelivery] = useState(false);
  const [showDocModal, setShowDocModal] = useState<any | null>(null);

  // Form Field States
  const [vetForm, setVetForm] = useState({ name: "", email: "", mobile: "", experience: "" });
  const [vetPhotos, setVetPhotos] = useState<{ idProof?: File; license?: File; photo?: File }>({});
  
  const [agentForm, setAgentForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [agentPhotos, setAgentPhotos] = useState<{ idProof?: File }>({});

  const [vendorForm, setVendorForm] = useState({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
  const [vendorPhotos, setVendorPhotos] = useState<{ idProof?: File; license?: File; photo?: File; shopDocs?: File }>({});

  const [deliveryForm, setDeliveryForm] = useState({ name: "", email: "", phone: "", password: "" });

  // Loading States
  const [loading, setLoading] = useState(false);

  // Load Data
  const loadDashboardData = async () => {
    try {
      const statsRes = await axios.get("/admin/stats");
      setStats(statsRes.data);

      const vetsRes = await axios.get("/vets");
      setVets(vetsRes.data);

      const agentsRes = await axios.get("/agents");
      setAgents(agentsRes.data);

      const vendorsRes = await axios.get("/vendors");
      setVendors(vendorsRes.data);

      const dpRes = await axios.get("/delivery-partners");
      setDeliveryPartners(dpRes.data);

      // Load Returns
      const returnsRes = await axios.get("/admin/returns").catch(() => ({ data: { returns: [] } }));
      if (returnsRes.data?.returns) {
        setAdminReturns(returnsRes.data.returns);
      }

      // Load Financials
      const finRes = await axios.get("/admin/financial-overview").catch(() => ({ data: { overview: {} } }));
      if (finRes.data?.overview) {
        setFinancialOverview(finRes.data.overview);
      }

      const settleRes = await axios.get("/admin/settlements").catch(() => ({ data: { settlements: [] } }));
      if (settleRes.data?.settlements) {
        setSettlements(settleRes.data.settlements);
      }

      const commRes = await axios.get("/admin/commission-configs").catch(() => ({ data: { configs: [] } }));
      if (commRes.data?.configs) {
        setCommissionConfigs(commRes.data.configs);
      }
    } catch (err) {
      console.error("Failed to load admin dashboard data", err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Return Action Handlers
  const handleApproveReturn = async (returnId: string) => {
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/approve`);
      toast({ title: "✅ Return Request Approved!" });
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to approve return", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleRejectReturn = async (returnId: string) => {
    if (!rejectionReasonInput.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/reject`, {
        rejectionReason: rejectionReasonInput.trim(),
      });
      toast({ title: "Return Request Rejected" });
      setRejectionReasonInput("");
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to reject return", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleAssignPickup = async (returnId: string) => {
    if (!selectedDeliveryPartnerForPickup) {
      alert("Please select a delivery partner.");
      return;
    }
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/assign-pickup`, {
        deliveryPartnerId: selectedDeliveryPartnerForPickup,
      });
      toast({ title: "🚚 Pickup Assigned to Delivery Partner!" });
      setSelectedDeliveryPartnerForPickup("");
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to assign pickup", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleProcessReturnRefund = async (returnId: string) => {
    if (!confirm("Are you sure you want to process the Razorpay refund and adjust vendor ledger?")) return;
    try {
      setProcessingReturnAction(true);
      await axios.post(`/admin/returns/${returnId}/refund`);
      toast({ title: "💰 Refund Processed & Vendor Ledger Adjusted Successfully!" });
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to process refund", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  // Handle Vet Actions
  const handleAddVet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vetForm.name);
    data.append("email", vetForm.email);
    data.append("mobile", vetForm.mobile);
    data.append("experience", vetForm.experience);
    if (vetPhotos.idProof) data.append("idProof", vetPhotos.idProof);
    if (vetPhotos.license) data.append("license", vetPhotos.license);
    if (vetPhotos.photo) data.append("photo", vetPhotos.photo);

    try {
      await axios.post("/vets", data);
      toast({ title: "Vet added successfully!" });
      setShowAddVet(false);
      setVetForm({ name: "", email: "", mobile: "", experience: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add vet", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVet = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Vet?")) return;
    try {
      await axios.delete(`/vets/${id}`);
      toast({ title: "Vet deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete vet", variant: "destructive" });
    }
  };

  // Handle Agent Actions
  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", agentForm.name);
    data.append("email", agentForm.email);
    data.append("phone", agentForm.phone);
    data.append("password", agentForm.password);
    if (agentPhotos.idProof) data.append("idProof", agentPhotos.idProof);

    try {
      await axios.post("/agents", data);
      toast({ title: "Agent added successfully!" });
      setShowAddAgent(false);
      setAgentForm({ name: "", email: "", phone: "", password: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add agent", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAgent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Agent?")) return;
    try {
      await axios.delete(`/agents/${id}`);
      toast({ title: "Agent deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete agent", variant: "destructive" });
    }
  };

  // Handle Vendor Actions
  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vendorForm.name);
    data.append("shopName", vendorForm.shopName);
    data.append("email", vendorForm.email);
    data.append("mobile", vendorForm.mobile);
    data.append("shopSince", vendorForm.shopSince);
    data.append("submitBy", "admin");
    if (vendorPhotos.idProof) data.append("idProof", vendorPhotos.idProof);
    if (vendorPhotos.license) data.append("license", vendorPhotos.license);
    if (vendorPhotos.photo) data.append("photo", vendorPhotos.photo);
    if (vendorPhotos.shopDocs) data.append("shopDocs", vendorPhotos.shopDocs);

    try {
      await axios.post("/vendors", data);
      toast({ title: "Vendor added successfully!" });
      setShowAddVendor(false);
      setVendorForm({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add vendor", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVendorStatus = async (vendor: any) => {
    const newStatus = vendor.status === "active" ? "inactive" : "active";
    try {
      await axios.put(`/vendors/${vendor._id}`, { status: newStatus });
      toast({ title: `Vendor status set to ${newStatus}!` });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to update vendor status", variant: "destructive" });
    }
  };

  const handleDeleteVendor = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Vendor?")) return;
    try {
      await axios.delete(`/vendors/${id}`);
      toast({ title: "Vendor deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete vendor", variant: "destructive" });
    }
  };

  // Handle Delivery Partner Actions
  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("/delivery-partners", deliveryForm);
      toast({ title: "Delivery Partner added successfully!" });
      setShowAddDelivery(false);
      setDeliveryForm({ name: "", email: "", phone: "", password: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add delivery partner", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDeliveryStatus = async (dp: any) => {
    const newStatus = dp.status === "active" ? "inactive" : "active";
    try {
      await axios.put(`/delivery-partners/${dp._id}`, { status: newStatus });
      toast({ title: `Delivery Partner status set to ${newStatus}!` });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Delivery Partner?")) return;
    try {
      await axios.delete(`/delivery-partners/${id}`);
      toast({ title: "Delivery Partner deleted!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete delivery partner", variant: "destructive" });
    }
  };

  const handleProcessSettlement = async (settlementId: string) => {
    try {
      setLoading(true);
      await axios.post(`/admin/settlements/${settlementId}/process`, {
        referenceNumber: "TXN_DISBURSE_" + Date.now(),
      });
      toast({ title: "✅ Settlement Disbursed & Ledger Debited!" });
      loadDashboardData();
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Failed to process settlement",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCommissionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommission) return;
    try {
      setLoading(true);
      await axios.put(`/admin/commission-configs/${editingCommission.module}`, {
        commissionPercentage: Number(editingCommission.commissionPercentage),
        fixedFee: Number(editingCommission.fixedFee || 0),
        isActive: Boolean(editingCommission.isActive),
      });
      toast({ title: "✅ Platform Commission Rule Updated!" });
      setEditingCommission(null);
      loadDashboardData();
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Failed to update commission config",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <Helmet>
        <title>Admin Dashboard | Management Console | OSCPETS</title>
      </Helmet>
      
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-8">
            <img
              src="/lovable-uploads/oscnew.png"
              alt="OSCPETS"
              className="h-9 object-contain"
            />
            <span className="text-lg font-bold bg-gradient-to-r from-[#0066FF] to-blue-700 bg-clip-text text-transparent">Admin</span>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "overview"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <LayoutDashboard size={20} /> Dashboard
            </button>

            <button
              onClick={() => setActiveTab("agents")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "agents"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <Users size={20} /> Agents
            </button>

            <button
              onClick={() => setActiveTab("vendors")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "vendors"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <Store size={20} /> Vendors
            </button>

            <button
              onClick={() => setActiveTab("vets")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "vets"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <Stethoscope size={20} /> Vets
            </button>

            <button
              onClick={() => setActiveTab("delivery")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "delivery"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <Truck size={20} /> Delivery
            </button>

            <button
              onClick={() => setActiveTab("returns")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "returns"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <RotateCcw size={20} /> Returns & Refunds ({adminReturns.filter((r) => r.status === "RETURN_REQUESTED").length})
            </button>

            <button
              onClick={() => setActiveTab("financials")}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeTab === "financials"
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50"
              }`}
            >
              <IndianRupee size={20} /> Financials & Settlements
            </button>
          </nav>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem("admin");
            window.location.href = "/login";
          }}
          className="flex items-center justify-center gap-2 w-full py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 rounded-xl transition font-semibold"
        >
          Logout
        </button>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-grow p-8 overflow-y-auto max-h-screen">
        
        {/* TOP BAR */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold capitalize text-gray-900 dark:text-white">
              {activeTab} Management
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              Overview and configuration of OSCPETS platforms, staff, and partners.
            </p>
          </div>

          <div className="flex gap-3">
            {activeTab === "vets" && (
              <button
                onClick={() => setShowAddVet(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/10 transition"
              >
                <Plus size={18} /> Add Vet
              </button>
            )}
            {activeTab === "agents" && (
              <button
                onClick={() => setShowAddAgent(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/10 transition"
              >
                <Plus size={18} /> Add Agent
              </button>
            )}
            {activeTab === "vendors" && (
              <button
                onClick={() => setShowAddVendor(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/10 transition"
              >
                <Plus size={18} /> Add Vendor
              </button>
            )}
            {activeTab === "delivery" && (
              <button
                onClick={() => setShowAddDelivery(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/10 transition"
              >
                <Plus size={18} /> Add Delivery Partner
              </button>
            )}
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-fadeIn">
            {/* STATS GRID */}
            {/* STATS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                <div>
                  <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Total Vets</h3>
                  <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.vetsCount}</p>
                </div>
                <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
                  <Stethoscope size={24} />
                </div>
              </div>

              <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                <div>
                  <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Total Agents</h3>
                  <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.agentsCount}</p>
                </div>
                <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
                  <Users size={24} />
                </div>
              </div>

              <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                <div>
                  <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Total Vendors</h3>
                  <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.vendorsCount}</p>
                </div>
                <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
                  <Store size={24} />
                </div>
              </div>

              <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                <div>
                  <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Total Revenue</h3>
                  <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
                  <DollarSign size={24} />
                </div>
              </div>

            </div>

            {/* ADITIONAL OVERVIEW INFO */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                <h2 className="text-xl font-bold mb-4">Platform Stats Breakdown</h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-500">Pets Registered</span>
                    <span className="font-bold">{stats.petsCount}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-500">Orders Processed</span>
                    <span className="font-bold">{stats.ordersCount}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VETS MANAGEMENT */}
        {activeTab === "vets" && (
          <div className="glass-card overflow-hidden animate-fadeIn border border-white/40 dark:border-gray-700/20">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
                    <th className="p-4 font-bold text-gray-500">Photo</th>
                    <th className="p-4 font-bold text-gray-500">Name</th>
                    <th className="p-4 font-bold text-gray-500">Email</th>
                    <th className="p-4 font-bold text-gray-500">Mobile</th>
                    <th className="p-4 font-bold text-gray-500">Experience</th>
                    <th className="p-4 font-bold text-gray-500">Documents</th>
                    <th className="p-4 font-bold text-gray-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vets.map((v) => (
                    <tr key={v._id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4">
                        <img
                          src={v.photo || "https://via.placeholder.com/80"}
                          alt={v.name}
                          className="w-10 h-10 object-cover rounded-full border"
                        />
                      </td>
                      <td className="p-4 font-semibold">{v.name}</td>
                      <td className="p-4">{v.email}</td>
                      <td className="p-4">{v.mobile}</td>
                      <td className="p-4">{v.experience} Yrs</td>
                      <td className="p-4 flex gap-2">
                        {v.idProof && (
                          <button
                            onClick={() => setShowDocModal({ title: `${v.name} ID Proof`, path: v.idProof })}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg"
                          >
                            <FileText size={16} />
                          </button>
                        )}
                        {v.license && (
                          <button
                            onClick={() => setShowDocModal({ title: `${v.name} License`, path: v.license })}
                            className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg"
                          >
                            <FileCode size={16} />
                          </button>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteVet(v._id)}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {vets.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-500">No veterinarians found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AGENTS MANAGEMENT */}
        {activeTab === "agents" && (
          <div className="glass-card overflow-hidden animate-fadeIn border border-white/40 dark:border-gray-700/20">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
                    <th className="p-4 font-bold text-gray-500">Name</th>
                    <th className="p-4 font-bold text-gray-500">Email</th>
                    <th className="p-4 font-bold text-gray-500">Mobile</th>
                    <th className="p-4 font-bold text-gray-500">Status</th>
                    <th className="p-4 font-bold text-gray-500">ID Proof</th>
                    <th className="p-4 font-bold text-gray-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <tr key={a._id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4 font-semibold">{a.name}</td>
                      <td className="p-4">{a.email}</td>
                      <td className="p-4">{a.phone || "—"}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          a.status === "active"
                            ? "bg-green-50 dark:bg-green-950/20 text-green-600"
                            : "bg-red-50 dark:bg-red-950/20 text-red-600"
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="p-4">
                        {a.idProof && (
                          <button
                            onClick={() => setShowDocModal({ title: `${a.name} ID Proof`, path: a.idProof })}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg"
                          >
                            <FileText size={16} />
                          </button>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteAgent(a._id)}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {agents.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500">No agents found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VENDORS MANAGEMENT */}
        {activeTab === "vendors" && (
          <div className="glass-card overflow-hidden animate-fadeIn border border-white/40 dark:border-gray-700/20">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
                    <th className="p-4 font-bold text-gray-500">Shop details</th>
                    <th className="p-4 font-bold text-gray-500">Contact</th>
                    <th className="p-4 font-bold text-gray-500">Submitted By</th>
                    <th className="p-4 font-bold text-gray-500">Status</th>
                    <th className="p-4 font-bold text-gray-500">Documents</th>
                    <th className="p-4 font-bold text-gray-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((v) => (
                    <tr key={v._id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4">
                        <div className="font-semibold text-gray-900 dark:text-white">{v.shopName || "Unspecified Shop"}</div>
                        <div className="text-xs text-gray-500">{v.name} (Since {v.shopSince ? new Date(v.shopSince).getFullYear() : "—"})</div>
                      </td>
                      <td className="p-4">
                        <div>{v.email}</div>
                        <div className="text-xs text-gray-500">{v.mobile}</div>
                      </td>
                      <td className="p-4 text-xs font-semibold capitalize text-[#0066FF]">{v.submitBy}</td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleVendorStatus(v)}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition ${
                            v.status === "active"
                              ? "bg-green-50 border-green-200 text-green-600 dark:bg-green-950/20 dark:border-green-900/30"
                              : "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/20 dark:border-red-900/30"
                          }`}
                        >
                          <Power size={12} />
                          {v.status}
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          {v.idProof && (
                            <button
                              onClick={() => setShowDocModal({ title: `${v.shopName} ID Proof`, path: v.idProof })}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg"
                              title="ID Proof"
                            >
                              <FileText size={16} />
                            </button>
                          )}
                          {v.license && (
                            <button
                              onClick={() => setShowDocModal({ title: `${v.shopName} License`, path: v.license })}
                              className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg"
                              title="License"
                            >
                              <FileCode size={16} />
                            </button>
                          )}
                          {v.shopDocs && (
                            <button
                              onClick={() => setShowDocModal({ title: `${v.shopName} Shop Docs`, path: v.shopDocs })}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-955/30 rounded-lg"
                              title="Shop Docs"
                            >
                              <Eye size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteVendor(v._id)}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {vendors.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500">No vendors found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* DOCUMENT PREVIEW MODAL */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">{showDocModal.title}</h3>
              <button
                onClick={() => setShowDocModal(null)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 flex justify-center bg-gray-50 dark:bg-gray-900/50">
              <img
                src={showDocModal.path}
                alt={showDocModal.title}
                className="max-h-[500px] object-contain rounded-xl border border-gray-200 dark:border-gray-700"
                onError={(e: any) => {
                  e.target.onerror = null;
                  e.target.src = "https://via.placeholder.com/500x300?text=Document+Format+Not+Supported+Or+Not+Found";
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ADD VET MODAL */}
      {showAddVet && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">Add Veterinarian</h3>
              <button
                onClick={() => setShowAddVet(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddVet} className="p-6 space-y-4">
              <input
                placeholder="Doctor's Name"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vetForm.name}
                onChange={(e) => setVetForm({ ...vetForm, name: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vetForm.email}
                onChange={(e) => setVetForm({ ...vetForm, email: e.target.value })}
              />
              <input
                placeholder="Mobile Number"
                required
                maxLength={10}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vetForm.mobile}
                onChange={(e) => setVetForm({ ...vetForm, mobile: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="number"
                placeholder="Experience (Years)"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vetForm.experience}
                onChange={(e) => setVetForm({ ...vetForm, experience: e.target.value })}
              />
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">ID Proof</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, idProof: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Medical License</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, license: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Doctor Photo</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, photo: e.target.files?.[0] })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? "Adding..." : "Add Veterinarian"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD AGENT MODAL */}
      {showAddAgent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">Add Field Agent</h3>
              <button
                onClick={() => setShowAddAgent(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddAgent} className="p-6 space-y-4">
              <input
                placeholder="Agent Full Name"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={agentForm.name}
                onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={agentForm.email}
                onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
              />
              <input
                placeholder="Phone Number"
                required
                maxLength={10}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={agentForm.phone}
                onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="password"
                placeholder="Set Portal Password"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={agentForm.password}
                onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
              />

              <div>
                <label className="block text-xs text-gray-400 mb-1">Agent ID / Address Proof</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setAgentPhotos({ ...agentPhotos, idProof: e.target.files?.[0] })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? "Adding..." : "Add Agent"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD VENDOR MODAL */}
      {showAddVendor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">Add Vendor (Shop)</h3>
              <button
                onClick={() => setShowAddVendor(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddVendor} className="p-6 space-y-4">
              <input
                placeholder="Vendor Representative Name"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vendorForm.name}
                onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
              />
              <input
                placeholder="Shop Name"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vendorForm.shopName}
                onChange={(e) => setVendorForm({ ...vendorForm, shopName: e.target.value })}
              />
              <input
                type="email"
                placeholder="Shop Email Address"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vendorForm.email}
                onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
              />
              <input
                placeholder="Mobile / Contact Number"
                required
                maxLength={10}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vendorForm.mobile}
                onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="date"
                placeholder="Shop Established Since"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/50 outline-none"
                value={vendorForm.shopSince}
                onChange={(e) => setVendorForm({ ...vendorForm, shopSince: e.target.value })}
              />

              <div>
                <label className="block text-xs text-gray-400 mb-1">ID Proof</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, idProof: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Shop License</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, license: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Shop Docs</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, shopDocs: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Shop Representative Photo</label>
                <input
                  type="file"
                  required
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, photo: e.target.files?.[0] })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? "Adding..." : "Add Vendor"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DELIVERY PARTNERS MANAGEMENT */}
      {activeTab === "delivery" && (
          <div className="glass-card overflow-hidden animate-fadeIn border border-white/40 dark:border-gray-700/20">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                    <th className="p-4 font-bold text-gray-500 text-xs uppercase">Name</th>
                    <th className="p-4 font-bold text-gray-500 text-xs uppercase">Email</th>
                    <th className="p-4 font-bold text-gray-500 text-xs uppercase">Phone</th>
                    <th className="p-4 font-bold text-gray-500 text-xs uppercase">Status</th>
                    <th className="p-4 font-bold text-gray-500 text-xs uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveryPartners.map((dp: any) => (
                    <tr key={dp._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4 font-bold text-sm">{dp.name}</td>
                      <td className="p-4 text-sm text-gray-500">{dp.email}</td>
                      <td className="p-4 text-sm text-gray-500">{dp.phone || "—"}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                          dp.status === "active"
                            ? "bg-green-50 text-green-600 border border-green-200/50"
                            : "bg-amber-50 text-amber-600 border border-amber-200/50"
                        }`}>
                          {dp.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleToggleDeliveryStatus(dp)}
                            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                            title="Toggle Status"
                          >
                            <Power size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteDelivery(dp._id)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {deliveryPartners.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-gray-400 font-semibold">
                        No delivery partners registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ADD DELIVERY PARTNER MODAL */}
        {showAddDelivery && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-xl font-bold">Add Delivery Partner</h3>
                <button
                  onClick={() => setShowAddDelivery(false)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddDelivery} className="p-6 space-y-4">
                <input
                  placeholder="Full Name"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={deliveryForm.name}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, name: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={deliveryForm.email}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, email: e.target.value })}
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  maxLength={10}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={deliveryForm.phone}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="password"
                  placeholder="Password"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  value={deliveryForm.password}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, password: e.target.value })}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {loading ? "Adding..." : "Add Delivery Partner"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* FINANCIALS & SETTLEMENTS MANAGEMENT */}
        {activeTab === "financials" && (
          <div className="space-y-8 animate-fadeIn pb-12">
            
            {/* KPI STATS ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Gross Revenue</p>
                  <p className="text-2xl font-extrabold text-osc-slate dark:text-white mt-1">
                    ₹{(financialOverview?.totalGrossRevenue ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-green-600 font-semibold mt-1">
                    {financialOverview?.paidTransactionsCount ?? 0} paid transactions
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center font-bold text-xl">
                  ₹
                </div>
              </div>

              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Platform Commission</p>
                  <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
                    ₹{(financialOverview?.totalPlatformCommission ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Direct platform retained fee</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center">
                  <TrendingUp size={24} />
                </div>
              </div>

              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Provider Earnings</p>
                  <p className="text-2xl font-extrabold text-green-600 dark:text-green-400 mt-1">
                    ₹{(financialOverview?.totalProviderEarnings ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">In vendor/vet ledgers</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-green-50 dark:bg-green-900/30 text-green-600 flex items-center justify-center">
                  <ShieldCheck size={24} />
                </div>
              </div>

              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Refunds & Reversals</p>
                  <p className="text-2xl font-extrabold text-red-600 dark:text-red-400 mt-1">
                    ₹{(financialOverview?.totalRefunded ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Reversed to customers</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/30 text-red-600 flex items-center justify-center">
                  <AlertCircle size={24} />
                </div>
              </div>
            </div>

            {/* DYNAMIC COMMISSION RULES CONFIGURATION */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold">Platform Commission Matrix</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Manage automated percentage fee or fixed fee by marketplace service</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {commissionConfigs.map((config: any) => (
                  <div
                    key={config._id}
                    className="p-5 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 space-y-3 relative group"
                  >
                    <div className="flex justify-between items-start">
                      <span className="px-2.5 py-1 text-[11px] font-extrabold rounded-md uppercase bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        {config.module}
                      </span>
                      <button
                        onClick={() => setEditingCommission(config)}
                        className="text-xs text-blue-600 font-bold hover:underline"
                      >
                        Edit Rule
                      </button>
                    </div>

                    <div className="space-y-1">
                      <p className="text-2xl font-black text-osc-slate dark:text-white">
                        {config.commissionPercentage}%
                      </p>
                      <p className="text-xs text-gray-500">
                        Fixed base fee: ₹{config.fixedFee || 0}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-100 dark:border-gray-750 flex justify-between items-center text-xs">
                      <span className="text-gray-400 font-medium">Status</span>
                      <span className={`font-bold ${config.isActive ? "text-green-600" : "text-red-500"}`}>
                        {config.isActive ? "● Active" : "○ Disabled"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* PROVIDER SETTLEMENT QUEUE */}
            <div className="glass-card overflow-hidden border border-white/40 dark:border-gray-700/20">
              <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold">Provider Settlement Queue</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Automated hold period disbursements for Vendors and Veterinarians</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase">Provider</th>
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase">Type</th>
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase">Net Payable</th>
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase">Hold Release</th>
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase">Status</th>
                      <th className="p-4 font-bold text-gray-500 text-xs uppercase text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlements.map((s: any) => (
                      <tr key={s._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                        <td className="p-4 font-semibold text-sm">
                          {s.providerId?.name || s.providerId?.shopName || s.providerId?._id || "Verified Provider"}
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 uppercase">
                            {s.providerType}
                          </span>
                        </td>
                        <td className="p-4 font-extrabold text-sm text-green-600 dark:text-green-400">
                          ₹{(s.netPayableAmount ?? s.amount ?? 0).toLocaleString()}
                        </td>
                        <td className="p-4 text-xs text-gray-500">
                          {s.eligibleAt ? new Date(s.eligibleAt).toLocaleDateString() : "—"}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                            s.status === "PAID"
                              ? "bg-green-50 text-green-600 dark:bg-green-950/20"
                              : s.status === "ELIGIBLE"
                              ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20"
                              : "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                          }`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {s.status !== "PAID" && (
                            <button
                              onClick={() => handleProcessSettlement(s._id)}
                              disabled={loading}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
                            >
                              Process Payout
                            </button>
                          )}
                          {s.status === "PAID" && (
                            <span className="text-xs text-gray-400 font-semibold">Disbursed ✓</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {settlements.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-gray-400 text-sm">
                          No settlements currently in queue.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* RETURNS & REFUNDS TAB */}
        {activeTab === "returns" && (
          <div className="space-y-6">
            {/* Header & Quick stats */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold font-sora text-slate-900 dark:text-white flex items-center gap-2">
                  <RotateCcw className="text-blue-600" size={22} /> Return & Refund Management
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Inspect customer return requests, assign delivery pickups, and execute automated Razorpay refunds.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-amber-700 uppercase block">Pending Approval</span>
                  <span className="text-lg font-black text-amber-800 dark:text-amber-400">
                    {adminReturns.filter((r) => r.status === "RETURN_REQUESTED").length}
                  </span>
                </div>

                <div className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200/60 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-blue-700 uppercase block">Pickups in Transit</span>
                  <span className="text-lg font-black text-blue-800 dark:text-blue-400">
                    {adminReturns.filter((r) => ["PICKUP_ASSIGNED", "PICKED_UP"].includes(r.status)).length}
                  </span>
                </div>

                <div className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase block">Refunds Issued</span>
                  <span className="text-lg font-black text-emerald-800 dark:text-emerald-400">
                    {adminReturns.filter((r) => r.status === "REFUNDED").length}
                  </span>
                </div>
              </div>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Status Filter Badges */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                {[
                  { key: "ALL", label: "All Returns" },
                  { key: "RETURN_REQUESTED", label: "Requested" },
                  { key: "RETURN_APPROVED", label: "Approved" },
                  { key: "PICKUP_ASSIGNED", label: "Pickup Assigned" },
                  { key: "PICKED_UP", label: "Picked Up" },
                  { key: "RETURN_RECEIVED", label: "Received" },
                  { key: "REFUNDED", label: "Refunded" },
                  { key: "RETURN_REJECTED", label: "Rejected" },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setReturnStatusFilter(f.key)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors ${
                      returnStatusFilter === f.key
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="w-full md:w-64">
                <input
                  type="text"
                  placeholder="Search order or customer..."
                  value={returnSearch}
                  onChange={(e) => setReturnSearch(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            {/* Returns Table */}
            <div className="glass-card overflow-hidden border border-white/40 dark:border-gray-700/20">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50/50 dark:bg-gray-800/50">
                      <th className="p-4">Return ID / Order</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Vendor</th>
                      <th className="p-4">Returned Item(s)</th>
                      <th className="p-4">Refund Amount</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                    {adminReturns
                      .filter((r) => {
                        if (returnStatusFilter !== "ALL" && r.status !== returnStatusFilter) return false;
                        if (returnSearch) {
                          const s = returnSearch.toLowerCase();
                          const matchesOrder = (r.orderNumber || "").toLowerCase().includes(s);
                          const matchesCust = (r.customer?.name || "").toLowerCase().includes(s);
                          const matchesPhone = (r.customer?.phone || "").toLowerCase().includes(s);
                          if (!matchesOrder && !matchesCust && !matchesPhone) return false;
                        }
                        return true;
                      })
                      .map((ret) => (
                        <tr key={ret._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                          <td className="p-4">
                            <span className="font-mono font-bold text-slate-900 dark:text-white block text-[11px]">
                              #{ret._id.slice(-8).toUpperCase()}
                            </span>
                            <span className="text-[10px] text-gray-400">Order #{ret.orderNumber || "—"}</span>
                            <span className="text-[10px] text-gray-400 block">
                              {new Date(ret.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                            </span>
                          </td>

                          <td className="p-4">
                            <p className="font-bold text-slate-800 dark:text-slate-200">{ret.customer?.name || "Customer"}</p>
                            <p className="text-gray-400 text-[11px]">{ret.customer?.phone || "—"}</p>
                          </td>

                          <td className="p-4">
                            <span className="font-bold text-slate-700 dark:text-slate-300 block">
                              {ret.vendorId?.shopName || ret.vendorId?.name || "Vendor"}
                            </span>
                            <span className="text-[10px] text-gray-400">{ret.vendorId?.email}</span>
                          </td>

                          <td className="p-4 space-y-1">
                            {ret.items?.map((item: any, iIdx: number) => (
                              <div key={iIdx} className="flex items-center gap-2">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                                <span className="text-gray-400 font-mono text-[10px]">x{item.quantity}</span>
                              </div>
                            ))}
                            <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full inline-block font-semibold">
                              {(ret.items?.[0]?.reason || "OTHER").replace(/_/g, " ")}
                            </span>
                          </td>

                          <td className="p-4 font-extrabold font-sora text-sm text-osc-blue">
                            ₹{ret.totalRefundAmount?.toLocaleString() || 0}
                          </td>

                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-block border ${
                                ret.status === "REFUNDED"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : ret.status === "RETURN_REJECTED"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : ret.status === "RETURN_APPROVED"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : ret.status === "RETURN_RECEIVED"
                                  ? "bg-teal-50 text-teal-700 border-teal-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              }`}
                            >
                              {ret.status.replace(/_/g, " ")}
                            </span>
                            {ret.pickup?.deliveryPartner && (
                              <span className="block text-[10px] text-gray-400 mt-1">
                                Agent: {ret.pickup.deliveryPartner.name}
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-right">
                            <button
                              onClick={() => setSelectedReturnDetail(ret)}
                              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:hover:bg-blue-900/40 rounded-xl font-bold text-xs transition-colors inline-flex items-center gap-1"
                            >
                              <Eye size={13} /> Manage
                            </button>
                          </td>
                        </tr>
                      ))}

                    {adminReturns.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-gray-400 text-sm font-semibold">
                          No return requests logged on the platform yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* RETURN DETAIL & ACTION MODAL */}
        {selectedReturnDetail && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl p-6 space-y-6 my-8 max-h-[90vh] overflow-y-auto font-sans">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="text-blue-600" size={20} />
                    <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                      Return #{selectedReturnDetail._id.slice(-8).toUpperCase()}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Order Ref: #{selectedReturnDetail.orderNumber} • Submitted on{" "}
                    {new Date(selectedReturnDetail.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedReturnDetail(null)}
                  className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Status Banner */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-200 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px] block">Current Status</span>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white capitalize">
                    {selectedReturnDetail.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-gray-400 font-bold uppercase text-[10px] block">Refund Payable</span>
                  <span className="text-base font-extrabold font-sora text-emerald-600">
                    ₹{selectedReturnDetail.totalRefundAmount}
                  </span>
                </div>
              </div>

              {/* Customer & Vendor Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-gray-50/70 dark:bg-gray-750/50 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-1">
                  <span className="font-bold text-gray-400 uppercase text-[10px] block">Customer Details</span>
                  <p className="font-bold text-slate-800 dark:text-white">{selectedReturnDetail.customer?.name}</p>
                  <p className="text-gray-500">{selectedReturnDetail.customer?.phone}</p>
                  <p className="text-gray-500">{selectedReturnDetail.customer?.address}</p>
                </div>

                <div className="p-4 bg-gray-50/70 dark:bg-gray-750/50 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-1">
                  <span className="font-bold text-gray-400 uppercase text-[10px] block">Vendor Details</span>
                  <p className="font-bold text-slate-800 dark:text-white">
                    {selectedReturnDetail.vendorId?.shopName || selectedReturnDetail.vendorId?.name || "Vendor"}
                  </p>
                  <p className="text-gray-500">{selectedReturnDetail.vendorId?.email}</p>
                  <p className="text-gray-500">{selectedReturnDetail.vendorId?.mobile}</p>
                </div>
              </div>

              {/* Items & Evidence Photos */}
              <div className="space-y-3 text-xs">
                <span className="font-bold text-gray-400 uppercase text-[10px] block">Returned Items & Reason</span>
                <div className="divide-y divide-gray-100 dark:divide-gray-700 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden p-3 bg-white dark:bg-gray-800 space-y-2">
                  {selectedReturnDetail.items?.map((item: any, idx: number) => (
                    <div key={idx} className="pt-2 first:pt-0 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {item.name} (Qty: {item.quantity})
                        </span>
                        <span className="font-extrabold text-blue-600 font-sora">₹{item.refundAmount}</span>
                      </div>
                      <p className="text-amber-700 dark:text-amber-400 font-semibold text-[11px]">
                        Reason: {item.reason.replace(/_/g, " ")}
                      </p>
                      {item.description && (
                        <p className="text-gray-500 italic bg-gray-50 dark:bg-gray-700 p-2 rounded-lg">
                          "{item.description}"
                        </p>
                      )}

                      {/* Photo evidence */}
                      {item.images && item.images.length > 0 && (
                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {item.images.map((img: string, i: number) => (
                            <a key={i} href={img} target="_blank" rel="noreferrer">
                              <img
                                src={img}
                                alt={`Evidence ${i + 1}`}
                                className="w-16 h-16 object-cover rounded-xl border border-gray-200 dark:border-gray-700 hover:opacity-90"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Timeline */}
              {selectedReturnDetail.timeline && selectedReturnDetail.timeline.length > 0 && (
                <div className="space-y-2 text-xs">
                  <span className="font-bold text-gray-400 uppercase text-[10px] block">Audit Trail & Timeline</span>
                  <div className="p-3 bg-gray-50 dark:bg-gray-750 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2">
                    {selectedReturnDetail.timeline.map((event: any, eIdx: number) => (
                      <div key={eIdx} className="flex items-start justify-between text-[11px]">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-white block">{event.message}</span>
                          <span className="text-gray-400 capitalize text-[10px]">Actor: {event.actorRole || "System"}</span>
                        </div>
                        <span className="text-gray-400 font-mono text-[10px]">
                          {new Date(event.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Controls based on Status */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-700 space-y-4">
                {/* 1. If RETURN_REQUESTED: Show Approve / Reject */}
                {selectedReturnDetail.status === "RETURN_REQUESTED" && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleApproveReturn(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 size={16} /> Approve Return Request
                      </button>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Rejection reason if declining..."
                        value={rejectionReasonInput}
                        onChange={(e) => setRejectionReasonInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-xl outline-none"
                      />
                      <button
                        onClick={() => handleRejectReturn(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. If RETURN_APPROVED: Show Assign Delivery Partner */}
                {selectedReturnDetail.status === "RETURN_APPROVED" && (
                  <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-3">
                    <span className="font-bold text-blue-900 text-xs flex items-center gap-1.5">
                      <Truck size={15} /> Assign Pickup to Delivery Partner
                    </span>
                    <div className="flex items-center gap-3">
                      <select
                        value={selectedDeliveryPartnerForPickup}
                        onChange={(e) => setSelectedDeliveryPartnerForPickup(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs border border-blue-200 rounded-xl font-bold bg-white text-slate-800"
                      >
                        <option value="">-- Choose Delivery Partner --</option>
                        {deliveryPartners
                          .filter((dp) => dp.status === "active")
                          .map((dp) => (
                            <option key={dp._id} value={dp._id}>
                              {dp.name} ({dp.phone || dp.email})
                            </option>
                          ))}
                      </select>

                      <button
                        onClick={() => handleAssignPickup(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors"
                      >
                        Assign Pickup
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. If RETURN_RECEIVED or REFUND_FAILED or Direct Refund: Show Process Razorpay Refund */}
                {["RETURN_RECEIVED", "REFUND_FAILED", "RETURN_APPROVED"].includes(selectedReturnDetail.status) && (
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-center justify-between gap-4">
                    <div>
                      <span className="font-bold text-emerald-900 text-xs block">
                        Ready for Refund & Ledger Settlement
                      </span>
                      <span className="text-[11px] text-emerald-700">
                        Will credit customer source account (₹{selectedReturnDetail.totalRefundAmount}) and record vendor ledger debit.
                      </span>
                    </div>

                    <button
                      onClick={() => handleProcessReturnRefund(selectedReturnDetail._id)}
                      disabled={processingReturnAction}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-1.5 shrink-0"
                    >
                      <IndianRupee size={15} /> Process Razorpay Refund
                    </button>
                  </div>
                )}

                {/* 4. If REFUNDED: Summary badge */}
                {selectedReturnDetail.status === "REFUNDED" && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 size={16} className="text-emerald-600" />
                      Refund of ₹{selectedReturnDetail.totalRefundAmount} completed successfully.
                    </span>
                    {selectedReturnDetail.refund?.razorpayRefundId && (
                      <span className="font-mono text-[11px] text-emerald-700">
                        Refund ID: {selectedReturnDetail.refund.razorpayRefundId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* EDIT COMMISSION MODAL */}
        {editingCommission && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-5">
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-3">
                <h3 className="text-lg font-bold">Edit Commission Rule: {editingCommission.module}</h3>
                <button
                  onClick={() => setEditingCommission(null)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveCommissionConfig} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    Commission Percentage (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    value={editingCommission.commissionPercentage}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, commissionPercentage: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">
                    Fixed Transaction Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingCommission.fixedFee || 0}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, fixedFee: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-semibold"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={editingCommission.isActive}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, isActive: e.target.checked })
                    }
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="isActive" className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Rule is Active
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition mt-4"
                >
                  Save Changes
                </button>
              </form>
            </div>
          </div>
        )}

    </div>
  );
};

export default AdminDashboard;
