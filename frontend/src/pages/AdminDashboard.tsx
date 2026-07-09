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
  Truck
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
  const [activeTab, setActiveTab] = useState<"overview" | "vets" | "agents" | "vendors" | "delivery">("overview");

  // State Lists
  const [vets, setVets] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [stats, setStats] = useState<Stats>({
    vetsCount: 0,
    agentsCount: 0,
    vendorsCount: 0,
    petsCount: 0,
    ordersCount: 0,
    totalRevenue: 0
  });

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
    } catch (err) {
      console.error("Failed to load admin dashboard data", err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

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
              src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png"
              alt="OSCPETS"
              className="h-9 object-contain"
            />
            <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Admin</span>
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
                          src={v.photo ? `${API_BASE}/${v.photo}` : "https://via.placeholder.com/80"}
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
                      <td className="p-4 text-xs font-semibold capitalize text-purple-600">{v.submitBy}</td>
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
                              className="p-1.5 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 rounded-lg"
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
                src={`${API_BASE}/${showDocModal.path}`}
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

    </div>
  );
};

export default AdminDashboard;
