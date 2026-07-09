import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Store,
  Plus,
  FileText,
  Eye,
  LogOut,
  Briefcase,
  AlertCircle,
  FileCode,
  User,
  X,
  FileCheck,
  Stethoscope,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  CheckCircle,
  Award,
  Truck,
  Trash2,
  Power
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Vet {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  experience: number;
  idProof?: string;
  license?: string;
  photo?: string;
  status: string;
  createdAt: string;
}

interface Vendor {
  _id: string;
  name: string;
  shopName: string;
  email: string;
  mobile: string;
  shopSince: string;
  idProof?: string;
  license?: string;
  photo?: string;
  shopDocs?: string;
  status: string;
}

const AgentDashboard: React.FC = () => {
  const { toast } = useToast();
  const [agent, setAgent] = useState<any>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vets, setVets] = useState<Vet[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"vendors" | "vets" | "delivery">("vendors");
  
  // Modal visibility
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddVet, setShowAddVet] = useState(false);
  const [showAddDelivery, setShowAddDelivery] = useState(false);
  const [showDocModal, setShowDocModal] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // Vendor Form Fields
  const [vendorForm, setVendorForm] = useState({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
  const [vendorPhotos, setVendorPhotos] = useState<{ idProof?: File; license?: File; photo?: File; shopDocs?: File }>({});

  // Vet Form Fields
  const [vetForm, setVetForm] = useState({ name: "", email: "", mobile: "", experience: "" });
  const [vetPhotos, setVetPhotos] = useState<{ idProof?: File; license?: File; photo?: File }>({});

  // Delivery Form Fields
  const [deliveryForm, setDeliveryForm] = useState({ name: "", email: "", phone: "", password: "" });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("agent");
      if (stored) {
        setAgent(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadAgentVendors = async () => {
    if (!agent?._id) return;
    try {
      const res = await axios.get(`/agents/${agent._id}/vendors`);
      setVendors(res.data || []);
    } catch (err) {
      console.error("Failed to load agent vendors", err);
    }
  };

  const loadAgentVets = async () => {
    if (!agent?._id) return;
    try {
      const res = await axios.get(`/agents/${agent._id}/vets`);
      setVets(res.data || []);
    } catch (err) {
      console.error("Failed to load agent vets", err);
    }
  };

  useEffect(() => {
    if (agent) {
      loadAgentVendors();
      loadAgentVets();
    }
  }, [agent]);

  // Submit new Vendor shop
  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vendorForm.name);
    data.append("shopName", vendorForm.shopName);
    data.append("email", vendorForm.email);
    data.append("mobile", vendorForm.mobile);
    data.append("shopSince", vendorForm.shopSince);
    data.append("submitBy", "agent");
    data.append("agentId", agent._id);

    if (vendorPhotos.idProof) data.append("idProof", vendorPhotos.idProof);
    if (vendorPhotos.license) data.append("license", vendorPhotos.license);
    if (vendorPhotos.photo) data.append("photo", vendorPhotos.photo);
    if (vendorPhotos.shopDocs) data.append("shopDocs", vendorPhotos.shopDocs);

    try {
      await axios.post("/vendors", data);
      toast({ title: "Vendor shop registered successfully!" });
      setShowAddVendor(false);
      setVendorForm({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
      setVendorPhotos({});
      loadAgentVendors();
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.error || "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Submit new Vet doctor
  const handleAddVet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vetForm.name);
    data.append("email", vetForm.email);
    data.append("mobile", vetForm.mobile);
    data.append("experience", vetForm.experience);
    data.append("agentId", agent._id);
    data.append("status", "inactive"); // pending verification

    if (vetPhotos.idProof) data.append("idProof", vetPhotos.idProof);
    if (vetPhotos.license) data.append("license", vetPhotos.license);
    if (vetPhotos.photo) data.append("photo", vetPhotos.photo);

    try {
      await axios.post("/vets", data);
      toast({ title: "Veterinarian registered successfully!" });
      setShowAddVet(false);
      setVetForm({ name: "", email: "", mobile: "", experience: "" });
      setVetPhotos({});
      loadAgentVets();
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.error || "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Load Delivery Partners
  const loadDeliveryPartners = async () => {
    try {
      const res = await axios.get("/delivery-partners");
      setDeliveryPartners(res.data);
    } catch (err) {
      console.error("Failed to load delivery partners", err);
    }
  };

  // Handle Add Delivery Partner
  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("/delivery-partners", deliveryForm);
      toast({ title: "Delivery Partner added successfully!" });
      setShowAddDelivery(false);
      setDeliveryForm({ name: "", email: "", phone: "", password: "" });
      loadDeliveryPartners();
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
      toast({ title: `Status set to ${newStatus}!` });
      loadDeliveryPartners();
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!confirm("Delete this Delivery Partner?")) return;
    try {
      await axios.delete(`/delivery-partners/${id}`);
      toast({ title: "Delivery Partner deleted!" });
      loadDeliveryPartners();
    } catch (err) {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  // Stats calculation
  const pendingCount = 
    vendors.filter(v => v.status === "inactive").length + 
    vets.filter(v => v.status === "inactive").length;

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 text-gray-900 dark:text-gray-100 flex flex-col font-sans">
      <Helmet>
        <title>Agent Dashboard | Field Operations | OSCPETS</title>
      </Helmet>
      
      {/* NAVBAR */}
      <header className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 py-4 px-6 shadow-sm flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <img
            src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png"
            alt="OSCPETS"
            className="h-10 object-contain"
          />
          <span className="h-5 w-px bg-gray-300 dark:bg-gray-700 inline-block" />
          <span className="text-sm font-bold bg-gradient-to-r from-purple-600 to-indigo-650 bg-clip-text text-transparent flex items-center gap-1.5 font-sora">
            <Briefcase size={16} /> Field Agent Workspace
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{agent?.name}</div>
            <div className="text-xs text-purple-600 font-bold uppercase tracking-wider">Field Registration Partner</div>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("agent");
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
        
        {/* Workspace Title & Add Button */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 dark:border-gray-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold font-sora text-osc-slate dark:text-white">Field Agent Panel</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
              Register local shop stores or veterinarians. All submissions undergo document verification by admin.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setActiveTab("vendors")}
              className={`px-4 py-2.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 ${
                activeTab === "vendors"
                  ? "bg-purple-600 text-white border-transparent shadow-md"
                  : "bg-white dark:bg-gray-800 border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Store size={14} /> Registered Shops ({vendors.length})
            </button>
            
            <button
              onClick={() => setActiveTab("vets")}
              className={`px-4 py-2.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 ${
                activeTab === "vets"
                  ? "bg-purple-600 text-white border-transparent shadow-md"
                  : "bg-white dark:bg-gray-800 border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Stethoscope size={14} /> Registered Vets ({vets.length})
            </button>

            <button
              onClick={() => { setActiveTab("delivery"); loadDeliveryPartners(); }}
              className={`px-4 py-2.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 ${
                activeTab === "delivery"
                  ? "bg-purple-600 text-white border-transparent shadow-md"
                  : "bg-white dark:bg-gray-800 border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Truck size={14} /> Delivery Partners ({deliveryPartners.length})
            </button>
          </div>
        </div>

        {/* STATS PANEL */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Shops Added</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{vendors.length}</p>
            </div>
            <div className="bg-gradient-to-tr from-purple-500/10 to-indigo-500/10 p-3.5 rounded-[16px] text-purple-600">
              <Store size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Vets Added</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{vets.length}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Stethoscope size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Delivery Partners</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{deliveryPartners.length}</p>
            </div>
            <div className="bg-gradient-to-tr from-teal-500/10 to-emerald-500/10 p-3.5 rounded-[16px] text-teal-600">
              <Truck size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Pending Verification</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{pendingCount}</p>
            </div>
            <div className="bg-gradient-to-tr from-amber-500/10 to-yellow-500/10 p-3.5 rounded-[16px] text-amber-600">
              <AlertCircle size={24} />
            </div>
          </div>
        </div>

        {/* TAB 1: MANAGE SHOpS */}
        {activeTab === "vendors" && (
          <div className="space-y-6">
            <div className="glass-card p-6 flex flex-col md:flex-row justify-between items-center gap-6 border-purple-500/10 bg-purple-500/5">
              <div className="space-y-1 text-center md:text-left">
                <h3 className="font-bold text-lg font-sora text-purple-950 dark:text-purple-300">Register new pet shop vendor</h3>
                <p className="text-xs text-purple-800 dark:text-purple-400 font-semibold">Store details, license, and ID proof are required for approval.</p>
              </div>
              <button
                onClick={() => setShowAddVendor(true)}
                className="btn-primary bg-gradient-to-r from-purple-600 to-indigo-650 hover:from-purple-700 hover:to-indigo-700 py-3.5 px-6 rounded-full flex items-center gap-1.5 transform hover:scale-[1.02] transition shadow-lg shadow-purple-500/10 text-xs font-bold shrink-0"
              >
                <Plus size={16} /> Register New Shop (Vendor)
              </button>
            </div>

            {/* Vendors Table */}
            <div className="glass-card border border-white/40 dark:border-gray-700/20 overflow-hidden">
              <div className="p-6 border-b border-gray-150 dark:border-gray-750">
                <h2 className="text-lg font-bold font-sora text-osc-slate dark:text-white">Registered Shop Stores</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                      <th className="p-4 font-bold text-gray-550 text-xs">Shop Details</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Contact Details</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Status</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">ID Documents</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendors.map((v) => (
                      <tr key={v._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-700/20 text-xs font-semibold text-gray-600 dark:text-gray-300">
                        <td className="p-4">
                          <div className="font-bold text-sm text-gray-900 dark:text-white">{v.shopName || "Unspecified Shop"}</div>
                          <div className="text-gray-400 mt-0.5">Rep Name: {v.name}</div>
                        </td>
                        <td className="p-4">
                          <div>{v.email}</div>
                          <div className="text-gray-400 mt-0.5">{v.mobile}</div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${
                            v.status === "active"
                              ? "bg-green-50/80 border-green-200/50 text-green-600"
                              : "bg-amber-50/80 border-amber-200/50 text-amber-600"
                          }`}>
                            {v.status === "active" ? "Approved & Active" : "Pending Verification"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} ID Proof`, path: v.idProof })}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg border border-gray-100 dark:border-gray-800 shadow-sm"
                                title="ID Proof"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} License`, path: v.license })}
                                className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg border border-gray-100 dark:border-gray-800 shadow-sm"
                                title="License"
                              >
                                <FileCode size={14} />
                              </button>
                            )}
                            {v.shopDocs && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} Shop Docs`, path: v.shopDocs })}
                                className="p-1.5 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 rounded-lg border border-gray-100 dark:border-gray-800 shadow-sm"
                                title="Shop Docs"
                              >
                                <Eye size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {vendors.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-12 text-center text-gray-400 font-semibold">No vendor stores registered by you.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MANAGE VETS */}
        {activeTab === "vets" && (
          <div className="space-y-6">
            <div className="glass-card p-6 flex flex-col md:flex-row justify-between items-center gap-6 border-purple-500/10 bg-purple-500/5">
              <div className="space-y-1 text-center md:text-left">
                <h3 className="font-bold text-lg font-sora text-purple-950 dark:text-purple-300">Register new veterinarian doctor</h3>
                <p className="text-xs text-purple-800 dark:text-purple-400 font-semibold">Doctor credentials, medical license, and ID proof are required.</p>
              </div>
              <button
                onClick={() => setShowAddVet(true)}
                className="btn-primary bg-gradient-to-r from-purple-600 to-indigo-650 hover:from-purple-700 hover:to-indigo-700 py-3.5 px-6 rounded-full flex items-center gap-1.5 transform hover:scale-[1.02] transition shadow-lg shadow-purple-500/10 text-xs font-bold shrink-0"
              >
                <Plus size={16} /> Register New Veterinarian
              </button>
            </div>

            {/* Vets Table */}
            <div className="glass-card border border-white/40 dark:border-gray-700/20 overflow-hidden">
              <div className="p-6 border-b border-gray-150 dark:border-gray-750">
                <h2 className="text-lg font-bold font-sora text-osc-slate dark:text-white">Registered Veterinarians</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800">
                      <th className="p-4 font-bold text-gray-550 text-xs">Doctor details</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Experience</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Contact Details</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Status</th>
                      <th className="p-4 font-bold text-gray-550 text-xs">Documents</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vets.map((v) => (
                      <tr key={v._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-700/20 text-xs font-semibold text-gray-600 dark:text-gray-300">
                        <td className="p-4 flex items-center gap-3">
                          <img
                            src={v.photo ? `${API_BASE}/${v.photo}` : "https://via.placeholder.com/80"}
                            alt={v.name}
                            className="w-10 h-10 object-cover rounded-full border"
                          />
                          <div>
                            <div className="font-bold text-sm text-gray-900 dark:text-white">{v.name}</div>
                            <div className="text-[10px] text-gray-400 mt-0.5">Added {v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "—"}</div>
                          </div>
                        </td>
                        <td className="p-4 font-bold text-purple-600">{v.experience} Years Exp</td>
                        <td className="p-4">
                          <div>{v.email}</div>
                          <div className="text-gray-400 mt-0.5">{v.mobile}</div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${
                            v.status === "active"
                              ? "bg-green-50/80 border-green-200/50 text-green-600"
                              : "bg-amber-50/80 border-amber-200/50 text-amber-600"
                          }`}>
                            {v.status === "active" ? "Approved & Active" : "Pending Verification"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} ID Proof`, path: v.idProof })}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg border border-gray-100 dark:border-gray-800 shadow-sm"
                                title="ID Proof"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} Medical License`, path: v.license })}
                                className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg border border-gray-100 dark:border-gray-800 shadow-sm"
                                title="Medical License"
                              >
                                <FileCode size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {vets.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-gray-400 font-semibold">No doctors registered by you.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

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

      {/* ADD VENDOR MODAL */}
      {showAddVendor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">Register Shop Vendor</h3>
              <button
                onClick={() => setShowAddVendor(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddVendor} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <input
                placeholder="Shop Representative Name"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-750 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vendorForm.name}
                onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
              />
              <input
                placeholder="Shop / Store Name"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-750 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vendorForm.shopName}
                onChange={(e) => setVendorForm({ ...vendorForm, shopName: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-750 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vendorForm.email}
                onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
              />
              <input
                placeholder="Mobile / Contact Number"
                required
                maxLength={10}
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-750 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vendorForm.mobile}
                onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="date"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-750 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold text-gray-500"
                value={vendorForm.shopSince}
                onChange={(e) => setVendorForm({ ...vendorForm, shopSince: e.target.value })}
              />

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">ID Proof</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, idProof: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">Store / Business License</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, license: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">Shop Documents</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, shopDocs: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">Representative Photo</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVendorPhotos({ ...vendorPhotos, photo: e.target.files?.[0] })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-[16px] text-sm font-bold hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 transition shadow-md shadow-purple-500/10"
              >
                {loading ? "Submitting Registration..." : "Submit Registration"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD VET MODAL */}
      {showAddVet && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold">Register Veterinarian Doctor</h3>
              <button
                onClick={() => setShowAddVet(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddVet} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <input
                placeholder="Doctor Full Name"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vetForm.name}
                onChange={(e) => setVetForm({ ...vetForm, name: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vetForm.email}
                onChange={(e) => setVetForm({ ...vetForm, email: e.target.value })}
              />
              <input
                placeholder="Mobile / Contact Number"
                required
                maxLength={10}
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold"
                value={vetForm.mobile}
                onChange={(e) => setVetForm({ ...vetForm, mobile: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="number"
                placeholder="Years of Experience"
                required
                min={0}
                className="w-full px-4 py-3 rounded-[16px] border border-gray-200/85 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-purple-500/20 outline-none text-sm font-semibold text-gray-500"
                value={vetForm.experience}
                onChange={(e) => setVetForm({ ...vetForm, experience: e.target.value })}
              />

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">ID Proof (Passport / Aadhar)</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, idProof: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">Medical Council license</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, license: e.target.files?.[0] })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1">Doctor Photo</label>
                <input
                  type="file"
                  required
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-400"
                  onChange={(e) => setVetPhotos({ ...vetPhotos, photo: e.target.files?.[0] })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-650 text-white rounded-[16px] text-sm font-bold hover:from-purple-700 hover:to-indigo-755 disabled:opacity-50 transition shadow-md shadow-purple-500/10"
              >
                {loading ? "Submitting Registration..." : "Submit Vet Registration"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: DELIVERY PARTNERS */}
      {activeTab === "delivery" && (
        <div className="space-y-6">
          <div className="glass-card p-6 flex flex-col md:flex-row justify-between items-center gap-6 border-teal-500/10 bg-teal-500/5">
            <div className="space-y-1 text-center md:text-left">
              <h3 className="font-bold text-lg font-sora text-teal-950 dark:text-teal-300">Register new delivery partner</h3>
              <p className="text-xs text-teal-800 dark:text-teal-400 font-semibold">Add delivery partners who will handle order shipments.</p>
            </div>
            <button
              onClick={() => setShowAddDelivery(true)}
              className="btn-primary bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 py-3.5 px-6 rounded-full flex items-center gap-1.5 transform hover:scale-[1.02] transition shadow-lg shadow-teal-500/10 text-xs font-bold shrink-0"
            >
              <Plus size={16} /> Add Delivery Partner
            </button>
          </div>

          <div className="glass-card overflow-hidden border border-white/40 dark:border-gray-700/20">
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
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-teal-500/20 outline-none text-sm font-semibold"
                value={deliveryForm.name}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, name: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-teal-500/20 outline-none text-sm font-semibold"
                value={deliveryForm.email}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, email: e.target.value })}
              />
              <input
                type="tel"
                placeholder="Phone Number"
                maxLength={10}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-teal-500/20 outline-none text-sm font-semibold"
                value={deliveryForm.phone}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="password"
                placeholder="Password"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent focus:ring-2 focus:ring-teal-500/20 outline-none text-sm font-semibold"
                value={deliveryForm.password}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, password: e.target.value })}
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-[16px] text-sm font-bold hover:from-teal-700 hover:to-emerald-700 disabled:opacity-50 transition shadow-md shadow-teal-500/10"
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

export default AgentDashboard;
