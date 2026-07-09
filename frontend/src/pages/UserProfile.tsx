import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import axios from "../lib/axios";
import { motion } from "framer-motion";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Edit3,
  Save,
  LogOut,
  ShoppingBag,
  Calendar,
  Plus,
  Trash2,
  CheckCircle,
  Briefcase,
  PawPrint
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_URL, formatImageUrl } from "@/lib/utils";

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

interface Address {
  _id?: string;
  address: string;
  label: string;
}

const UserProfile = () => {
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [pets, setPets] = useState<any[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<"info" | "addresses" | "quick" | "pets">("info");
  
  // Edit mode details
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  // Address inputs
  const [newAddress, setNewAddress] = useState("");
  const [addressLabel, setAddressLabel] = useState("Home");
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        const userData = JSON.parse(stored);
        setUser(userData);
        setFirstName(userData.firstName || "");
        setLastName(userData.lastName || "");
        setEmail(userData.email || "");
        setPhone(userData.phone || "");
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
      window.location.href = "/login";
    }
  }, []);

  // Fetch addresses
  const loadAddresses = async () => {
    if (!user?._id) return;
    try {
      const res = await axios.get(`/users/${user._id}/addresses`);
      setAddresses(res.data);
    } catch (err) {
      console.error("Failed to load addresses", err);
    }
  };

  // Fetch pet profiles
  const loadPets = async () => {
    if (!user?._id) return;
    setLoadingPets(true);
    try {
      const res = await axios.get(`/pets/owner/${user._id}`);
      setPets(res.data);
    } catch (err) {
      console.error("Failed to load user pets", err);
    } finally {
      setLoadingPets(false);
    }
  };

  const handleDeletePet = async (petId: string) => {
    if (!confirm("Are you sure you want to delete this pet profile?")) return;
    try {
      await axios.delete(`/pets/${petId}`);
      toast({ title: "Pet profile deleted successfully!" });
      loadPets();
    } catch (err) {
      toast({ title: "Failed to delete pet profile", variant: "destructive" });
    }
  };

  useEffect(() => {
    if (user?._id) {
      loadAddresses();
      loadPets();
    }
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    toast({ title: "Logged out successfully" });
    setTimeout(() => {
      window.location.href = "/login";
    }, 1000);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;
    setLoading(true);
    try {
      const res = await axios.put(`/users/${user._id}`, {
        firstName,
        lastName,
        email,
        phone,
      });

      if (res.data?.success) {
        const updatedUser = res.data.user;
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        toast({ title: "Profile updated successfully!" });
        setIsEditing(false);
      }
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.response?.data?.error || "Unable to save profile changes.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;
    if (!newAddress.trim()) {
      toast({ title: "Please enter an address", variant: "destructive" });
      return;
    }
    setSavingAddress(true);
    try {
      const res = await axios.post(`/users/${user._id}/addresses`, {
        address: newAddress,
        label: addressLabel
      });
      setAddresses(res.data);
      setNewAddress("");
      setAddressLabel("Home");
      toast({ title: "Address added successfully!" });
    } catch (err: any) {
      toast({
        title: "Failed to add address",
        description: err.response?.data?.error || "Maximum 3 addresses allowed",
        variant: "destructive"
      });
    } finally {
      setSavingAddress(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 font-semibold">Loading profile details...</p>
      </div>
    );
  }

  // Get initials for Avatar
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>My Profile | Account Settings | OSCPETS</title>
      </Helmet>
      <Header />
      
      {/* Decorative Blur Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[15%] right-[15%] w-[30rem] h-[30rem] rounded-full bg-blue-100/40 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute bottom-[20%] left-[10%] w-[35rem] h-[35rem] rounded-full bg-cyan-50/30 dark:bg-cyan-950/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full">
        
        {/* Page Title */}
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold font-sora text-osc-slate dark:text-white">Account Settings</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
            Manage your personal profile, registered delivery addresses, and account actions.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SIDEBAR PANEL */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* User Meta Glass Card */}
            <div className="glass-card p-6 text-center border border-white/40 dark:border-gray-700/20 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/10 to-cyan-300/15 rounded-bl-full -z-10" />
              
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-osc-blue to-osc-cyan text-white flex items-center justify-center text-2xl font-bold font-sora shadow-lg shadow-blue-500/10 mb-4">
                {initials || <UserIcon size={32} />}
              </div>
              
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white">
                {firstName} {lastName}
              </h2>
              <p className="text-sm text-gray-400 dark:text-gray-500 font-medium mb-4 mt-0.5">{email}</p>
              
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/80 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-xs font-bold text-blue-600 dark:text-blue-400">
                <CheckCircle size={12} className="text-blue-500" /> Premium Member
              </span>
            </div>

            {/* Navigation Tabs Glass Card */}
            <div className="glass-card p-3 border border-white/40 dark:border-gray-700/20 space-y-1">
              <button
                onClick={() => setActiveSubTab("info")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-sm font-bold transition-all ${
                  activeSubTab === "info"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <UserIcon size={18} /> Personal Info
              </button>
              
              <button
                onClick={() => setActiveSubTab("addresses")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-sm font-bold transition-all ${
                  activeSubTab === "addresses"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <MapPin size={18} /> Manage Addresses ({addresses.length})
              </button>

              <button
                onClick={() => setActiveSubTab("quick")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-sm font-bold transition-all ${
                  activeSubTab === "quick"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <ShoppingBag size={18} /> Quick Portal Actions
              </button>

              <button
                onClick={() => setActiveSubTab("pets")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-sm font-bold transition-all ${
                  activeSubTab === "pets"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <PawPrint size={18} /> {pets.length > 0 ? `My Pets (${pets.length})` : "Create Pet Profile"}
              </button>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-750/50">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                >
                  <LogOut size={18} /> Logout Account
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT DETAIL PANEL */}
          <div className="lg:col-span-8">
            
            {/* SUBTAB: PERSONAL INFO */}
            {activeSubTab === "info" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-750 pb-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Profile Details</h3>
                  
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1.5 text-xs font-bold text-osc-blue border border-osc-blue/20 px-3 py-1.5 rounded-full hover:bg-osc-pale-blue/30 transition-all"
                    >
                      <Edit3 size={14} /> Edit Details
                    </button>
                  )}
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">First Name</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Last Name</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={!isEditing}
                        className="w-full pl-12 pr-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Mobile Phone</label>
                    <div className="relative">
                      <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        disabled={!isEditing}
                        className="w-full pl-12 pr-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                      />
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary py-3 px-6 flex items-center gap-2 transform hover:scale-[1.02] transition-transform text-sm"
                      >
                        <Save size={16} /> {loading ? "Saving Changes..." : "Save Changes"}
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setFirstName(user.firstName || "");
                          setLastName(user.lastName || "");
                          setEmail(user.email || "");
                          setPhone(user.phone || "");
                        }}
                        className="btn-secondary py-3 px-6 text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* SUBTAB: MANAGE ADDRESSES */}
            {activeSubTab === "addresses" && (
              <div className="space-y-6">
                
                {/* List of Registered Addresses */}
                <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-750 pb-4">
                    Registered Delivery Addresses
                  </h3>

                  {addresses.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 font-medium py-6 text-center">
                      No shipping addresses saved yet. Save up to 3 addresses below!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {addresses.map((item, idx) => (
                        <div
                          key={item._id || idx}
                          className="p-4 rounded-[20px] bg-white/45 dark:bg-gray-900/40 border border-gray-100/80 dark:border-gray-800 shadow-sm relative flex flex-col justify-between"
                        >
                          <div>
                            <span className="inline-block px-2.5 py-1 text-[10px] font-bold bg-blue-50/80 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100/50 rounded-full mb-3 uppercase tracking-wider">
                              {item.label}
                            </span>
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-semibold">
                              {item.address}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add New Address Form */}
                {addresses.length < 3 && (
                  <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20">
                    <h3 className="text-lg font-bold font-sora mb-4 flex items-center gap-2">
                      <Plus className="text-osc-blue" size={20} /> Add New Address
                    </h3>

                    <form onSubmit={handleAddAddress} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Address Label</label>
                        <select
                          value={addressLabel}
                          onChange={(e) => setAddressLabel(e.target.value)}
                          className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold"
                        >
                          <option value="Home">Home 🏠</option>
                          <option value="Work">Work 🏢</option>
                          <option value="Other">Other 📍</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Shipping Address</label>
                        <textarea
                          placeholder="House No, Apartment Name, Street, City, State - Pincode"
                          value={newAddress}
                          onChange={(e) => setNewAddress(e.target.value)}
                          className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold h-24 resize-none"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="btn-primary py-3 px-6 flex items-center gap-2 transform hover:scale-[1.02] transition-transform text-sm"
                      >
                        <Save size={16} /> {savingAddress ? "Saving..." : "Save Address"}
                      </button>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* SUBTAB: QUICK PORTALS */}
            {activeSubTab === "quick" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-750 pb-4">
                  Quick Actions Panel
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <a
                    href="/myorders"
                    className="p-5 rounded-[20px] bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue shrink-0">
                      <ShoppingBag size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">My Shop Orders</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Track shipping and review receipt details.</p>
                    </div>
                  </a>

                  <a
                    href="/my-appointments"
                    className="p-5 rounded-[20px] bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue shrink-0">
                      <Calendar size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">My Vet Consultations</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Check dates, times, and prescription notes.</p>
                    </div>
                  </a>

                  <button
                    onClick={() => setActiveSubTab("pets")}
                    className="p-5 rounded-[20px] bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300 text-left w-full focus:outline-none"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue shrink-0">
                      <PawPrint size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">
                        {pets.length > 0 ? "My Pet Profiles" : "Create Pet Profile"}
                      </h4>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {pets.length > 0 ? `Manage your ${pets.length} registered pets.` : "Register pet details, age, weight, and history."}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* SUBTAB: MY PETS */}
            {activeSubTab === "pets" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-750 pb-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Registered Pets</h3>
                  <button
                    onClick={() => window.location.href = "/createpetprofile"}
                    className="flex items-center gap-1.5 text-xs font-bold text-osc-blue border border-osc-blue/20 px-3 py-1.5 rounded-full hover:bg-osc-pale-blue/30 transition-all"
                  >
                    <Plus size={14} /> Add Pet Profile
                  </button>
                </div>

                {loadingPets ? (
                  <div className="text-center py-12 text-gray-400">Loading pet profiles...</div>
                ) : pets.length === 0 ? (
                  <div className="text-center py-12 space-y-4">
                    <PawPrint size={48} className="mx-auto text-gray-300 dark:text-gray-750 animate-pulse" />
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-osc-slate dark:text-white">No Registered Pets</h4>
                      <p className="text-sm text-gray-500">Create a pet profile to manage their health record, track vaccinations, and book vet visits.</p>
                    </div>
                    <button
                      onClick={() => window.location.href = "/createpetprofile"}
                      className="btn-primary py-2 px-5 text-xs"
                    >
                      Register Pet Profile
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {pets.map((pet) => (
                      <div
                        key={pet._id}
                        className="p-5 rounded-[24px] bg-white/40 dark:bg-gray-900/35 border border-white/40 dark:border-gray-800 shadow-sm flex gap-4 hover:scale-[1.01] transition-transform duration-300 relative group"
                      >
                        {/* Pet Photo */}
                        <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-100 dark:border-gray-800 bg-muted shrink-0 flex items-center justify-center">
                          {pet.photo ? (
                            <img
                              src={formatImageUrl(pet.photo, API_URL)}
                              className="w-full h-full object-cover"
                              alt={pet.name}
                            />
                          ) : (
                            <PawPrint className="w-8 h-8 text-gray-300" />
                          )}
                        </div>

                        {/* Pet Details */}
                        <div className="space-y-1">
                          <h4 className="font-extrabold text-osc-slate dark:text-white text-base">{pet.name}</h4>
                          <p className="text-xs text-gray-400 font-semibold uppercase">{pet.type} &bull; {pet.breed || "Mixed Breed"}</p>
                          <p className="text-xs text-gray-500 font-medium">Age: {pet.age} &bull; Gender: {pet.gender}</p>
                          
                          {/* Badges */}
                          <div className="flex gap-1.5 pt-1.5">
                            {pet.vaccinated && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 border border-green-150/30">
                                Vaccinated
                              </span>
                            )}
                            {pet.dewormed && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-150/30">
                                Dewormed
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Delete action */}
                        <button
                          onClick={() => handleDeletePet(pet._id)}
                          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Delete pet profile"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

      </main>

      <Footer />
    </div>
  );
};

export default UserProfile;
