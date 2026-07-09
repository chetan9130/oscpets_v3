import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  PawPrint, Plus, Trash2, Edit2, Check, X, Calendar, 
  Scale, FileText, Camera, Loader2, Sparkles, Heart, 
  Info, ArrowLeft, AlertCircle, HeartHandshake, MapPin, CheckCircle, PlusCircle
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { API_URL as API } from "@/lib/utils";
interface PetType {
  _id: string;
  name: string;
  type: string;
  breed: string;
  age: string;
  gender: string;
  dob: string;
  weight: string;
  location: string;
  description: string;
  vaccinated: boolean;
  dewormed: boolean;
  medicalNotes: string;
  photo: string;
  ownerId: string;
  createdAt: string;
}

export default function CreatePetProfile() {
  const [activeTab, setActiveTab] = useState<"list" | "form">("list");
  const [editPetId, setEditPetId] = useState<string | null>(null);
  const [pets, setPets] = useState<PetType[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Form State
  const [form, setForm] = useState<any>({
    name: "",
    type: "Dog",
    breed: "",
    gender: "Male",
    dob: "",
    weight: "",
    location: "",
    description: "",
    vaccinated: false,
    dewormed: false,
    medicalNotes: "",
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Load User from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        const userData = JSON.parse(stored);
        setUser(userData);
      } else {
        // Redirection handled in UI via warning card if not logged in
        setLoadingPets(false);
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
      setLoadingPets(false);
    }
  }, []);

  // Fetch Pets
  const fetchPets = async () => {
    if (!user?._id) return;
    setLoadingPets(true);
    try {
      const res = await axios.get(`${API}/pets/owner/${user._id}`);
      setPets(res.data);
    } catch (err) {
      console.error("Error fetching pets:", err);
      toast({
        title: "Error fetching pets",
        description: "We couldn't retrieve your pet profiles at this moment.",
        variant: "destructive",
      });
    } finally {
      setLoadingPets(false);
    }
  };

  useEffect(() => {
    if (user?._id) {
      fetchPets();
    }
  }, [user]);

  // Calculate age helper
  const calculateAge = (dobString: string) => {
    if (!dobString) return "N/A";
    const dob = new Date(dobString);
    const today = new Date();
    
    // Check if valid date
    if (isNaN(dob.getTime())) return "N/A";

    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();
    
    if (months < 0 || (months === 0 && today.getDate() < dob.getDate())) {
      years--;
      months += 12;
    }
    
    if (years < 0) return "Just born";
    if (years === 0) {
      return `${months} month${months !== 1 ? "s" : ""}`;
    }
    return `${years} year${years !== 1 ? "s" : ""}${months > 0 ? `, ${months} month${months !== 1 ? "s" : ""}` : ""}`;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddClick = () => {
    setEditPetId(null);
    setForm({
      name: "",
      type: "Dog",
      breed: "",
      gender: "Male",
      dob: "",
      weight: "",
      location: "",
      description: "",
      vaccinated: false,
      dewormed: false,
      medicalNotes: "",
    });
    setPhotoPreview(null);
    setPhoto(null);
    setActiveTab("form");
  };

  const handleEditClick = (pet: PetType) => {
    setEditPetId(pet._id);
    setForm({
      name: pet.name || "",
      type: pet.type || "Dog",
      breed: pet.breed || "",
      gender: pet.gender || "Male",
      dob: pet.dob || "",
      weight: pet.weight || "",
      location: pet.location || "",
      description: pet.description || "",
      vaccinated: pet.vaccinated || false,
      dewormed: pet.dewormed || false,
      medicalNotes: pet.medicalNotes || "",
    });
    if (pet.photo) {
      setPhotoPreview(pet.photo.startsWith("http") ? pet.photo : `${API}/${pet.photo}`);
    } else {
      setPhotoPreview(null);
    }
    setPhoto(null);
    setActiveTab("form");
  };

  const submitPet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast({
        title: "Name Required",
        description: "Please specify a name for your pet.",
        variant: "destructive",
      });
      return;
    }
    if (!form.breed.trim()) {
      toast({
        title: "Breed Required",
        description: "Please enter your pet's breed.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      Object.keys(form).forEach(key => {
        data.append(key, form[key]);
      });
      if (photo) {
        data.append("photo", photo);
      }
      data.append("ownerId", user._id);
      
      if (form.dob) {
        data.append("age", calculateAge(form.dob));
      }

      if (editPetId) {
        await axios.put(`${API}/pets/${editPetId}`, data);
        toast({
          title: "Profile Updated 🐾",
          description: `${form.name}'s profile has been updated successfully.`,
        });
      } else {
        await axios.post(`${API}/pets`, data);
        toast({
          title: "Profile Created 🎉",
          description: `${form.name} has been added to your pet family.`,
        });
      }

      await fetchPets();
      setActiveTab("list");
    } catch (err: any) {
      console.error("Save Pet Error:", err);
      toast({
        title: "Failed to Save",
        description: err.response?.data?.error || "An error occurred while saving the pet profile.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePet = async (petId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove ${name}'s profile? This action cannot be undone.`)) {
      return;
    }

    try {
      await axios.delete(`${API}/pets/${petId}`);
      toast({
        title: "Profile Deleted 🐾",
        description: `${name} has been removed from your account.`,
      });
      fetchPets();
    } catch (err) {
      console.error("Delete Pet Error:", err);
      toast({
        title: "Delete Failed",
        description: "We couldn't delete the pet profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Helmet>
        <title>Register Pet Profile | Health Records | OSCPETS</title>
      </Helmet>
      <Header />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pt-24 pb-16 px-4 sm:px-6 md:px-8">
        <div className="max-w-5xl mx-auto">
          
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-3xl font-sora font-extrabold text-osc-slate dark:text-white flex items-center gap-2">
                  Pet Profiles
                </h1>
                {user && (
                  <span className="bg-osc-pale-blue text-osc-blue text-xs font-bold px-2.5 py-1 rounded-full dark:bg-blue-950/40 dark:text-blue-400">
                    {pets.length} {pets.length === 1 ? "Pet" : "Pets"}
                  </span>
                )}
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Manage your beloved pet companions, health records, and medical logs.
              </p>
            </div>
            
            {user && activeTab === "list" && (
              <button
                onClick={handleAddClick}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <Plus size={18} />
                Register New Pet
              </button>
            )}
          </div>

          {/* User Not Logged In State */}
          {!user ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-3xl p-12 text-center shadow-md border border-gray-100 dark:border-gray-800 max-w-md mx-auto mt-12"
            >
              <div className="w-16 h-16 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-sora font-bold mb-2">Access Restricted</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
                You need to log in to create and manage pet profiles.
              </p>
              <button
                onClick={() => window.location.href = "/login"}
                className="btn-primary w-full"
              >
                Login Now
              </button>
            </motion.div>
          ) : (
            <>
              {/* Tab Content Rendering */}
              <AnimatePresence mode="wait">
                {activeTab === "list" ? (
                  <motion.div
                    key="list-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {loadingPets ? (
                      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                        <Loader2 className="animate-spin text-osc-blue mb-4" size={40} />
                        <p className="text-sm font-medium">Fetching pet profiles...</p>
                      </div>
                    ) : pets.length === 0 ? (
                      <div className="bg-white dark:bg-gray-900 rounded-3xl p-12 text-center shadow-md border border-gray-100 dark:border-gray-800">
                        <div className="w-20 h-20 bg-osc-pale-blue dark:bg-blue-950/20 text-osc-blue rounded-full flex items-center justify-center mx-auto mb-6">
                          <PawPrint size={40} className="transform rotate-12" />
                        </div>
                        <h3 className="text-2xl font-sora font-bold mb-2 text-osc-slate dark:text-white">
                          No Pets Registered Yet
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-6 text-sm">
                          Keep all your pets' medical records, breed information, and personal details organized in one secure place.
                        </p>
                        <button
                          onClick={handleAddClick}
                          className="btn-primary inline-flex items-center gap-2"
                        >
                          <PlusCircle size={18} />
                          Register Your First Pet
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {pets.map((pet) => (
                          <motion.div
                            key={pet._id}
                            whileHover={{ y: -4 }}
                            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col h-full relative"
                          >
                            {/* Accent Top Bar */}
                            <div className={`h-2.5 w-full bg-gradient-to-r ${
                              pet.type?.toLowerCase() === "dog" ? "from-blue-400 to-indigo-500" :
                              pet.type?.toLowerCase() === "cat" ? "from-purple-400 to-pink-500" :
                              "from-emerald-400 to-teal-500"
                            }`} />

                            {/* Pet Image Header */}
                            <div className="p-6 pb-2 flex items-center gap-4">
                              <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-white dark:border-gray-700 shadow-sm shrink-0 flex items-center justify-center">
                                {pet.photo ? (
                                  <img 
                                    src={pet.photo.startsWith("http") ? pet.photo : `${API}/${pet.photo}`}
                                    alt={pet.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = ""; // Force fallback
                                    }}
                                  />
                                ) : (
                                  <PawPrint size={24} className="text-gray-400 dark:text-gray-600" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-xl font-sora font-bold text-osc-slate dark:text-white truncate">
                                  {pet.name}
                                </h3>
                                <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
                                  pet.gender === "Female" 
                                    ? "bg-pink-50 text-pink-700 dark:bg-pink-950/20 dark:text-pink-400"
                                    : "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400"
                                }`}>
                                  {pet.gender}
                                </span>
                              </div>
                            </div>

                            {/* Pet Stats / Details Grid */}
                            <div className="px-6 py-3 flex-grow">
                              <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50 dark:bg-gray-800/40 p-3 rounded-xl mb-4">
                                <div>
                                  <p className="text-gray-400 uppercase tracking-wider font-semibold">Breed</p>
                                  <p className="font-bold text-gray-700 dark:text-gray-200 truncate">{pet.breed || "Unknown"}</p>
                                </div>
                                <div>
                                  <p className="text-gray-400 uppercase tracking-wider font-semibold">Age</p>
                                  <p className="font-bold text-gray-700 dark:text-gray-200 truncate">{calculateAge(pet.dob)}</p>
                                </div>
                                <div>
                                  <p className="text-gray-400 uppercase tracking-wider font-semibold">Weight</p>
                                  <p className="font-bold text-gray-700 dark:text-gray-200 truncate">{pet.weight ? `${pet.weight} kg` : "N/A"}</p>
                                </div>
                                <div>
                                  <p className="text-gray-400 uppercase tracking-wider font-semibold">Type</p>
                                  <p className="font-bold text-gray-700 dark:text-gray-200 truncate">{pet.type || "Other"}</p>
                                </div>
                              </div>

                              {/* Vaccination & Deworming Checklists */}
                              <div className="space-y-2 mb-4">
                                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-gray-800">
                                  <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5 font-medium">
                                    <Sparkles size={13} className="text-yellow-500" />
                                    Vaccination Status
                                  </span>
                                  {pet.vaccinated ? (
                                    <span className="text-green-600 dark:text-green-400 flex items-center gap-1 font-bold">
                                      <CheckCircle size={14} /> Vaccinated
                                    </span>
                                  ) : (
                                    <span className="text-red-500 dark:text-red-400 flex items-center gap-1 font-semibold">
                                      <X size={14} /> Unvaccinated
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between text-xs py-1">
                                  <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5 font-medium">
                                    <HeartHandshake size={13} className="text-rose-500" />
                                    Deworming Treatment
                                  </span>
                                  {pet.dewormed ? (
                                    <span className="text-green-600 dark:text-green-400 flex items-center gap-1 font-bold">
                                      <CheckCircle size={14} /> Dewormed
                                    </span>
                                  ) : (
                                    <span className="text-red-500 dark:text-red-400 flex items-center gap-1 font-semibold">
                                      <X size={14} /> Undewormed
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Medical / Pet Notes */}
                              {pet.medicalNotes && (
                                <div className="mt-3">
                                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">Medical Records & Notes</p>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 bg-rose-50/30 dark:bg-rose-950/10 p-2.5 rounded-lg border border-rose-100/30">
                                    {pet.medicalNotes}
                                  </p>
                                </div>
                              )}

                              {pet.location && (
                                <div className="flex items-center gap-1 mt-3 text-xs text-gray-400">
                                  <MapPin size={12} />
                                  <span>{pet.location}</span>
                                </div>
                              )}
                            </div>

                            {/* Card Footer Actions */}
                            <div className="mt-auto px-6 py-4 bg-gray-50 dark:bg-gray-800/20 border-t border-gray-100 dark:border-gray-800 flex justify-between gap-3">
                              <button
                                onClick={() => handleEditClick(pet)}
                                className="flex items-center justify-center gap-1.5 flex-1 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                              >
                                <Edit2 size={13} />
                                Edit Profile
                              </button>
                              <button
                                onClick={() => handleDeletePet(pet._id, pet.name)}
                                className="flex items-center justify-center gap-1.5 flex-1 py-2 text-xs font-bold rounded-xl border border-red-200 dark:border-red-950 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                              >
                                <Trash2 size={13} />
                                Delete
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="form-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="bg-white dark:bg-gray-900 rounded-3xl p-6 sm:p-8 shadow-md border border-gray-100 dark:border-gray-800 max-w-3xl mx-auto"
                  >
                    {/* Back header */}
                    <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-100 dark:border-gray-800">
                      <button
                        onClick={() => setActiveTab("list")}
                        className="text-gray-500 hover:text-osc-blue flex items-center gap-1 text-sm font-semibold transition-colors"
                      >
                        <ArrowLeft size={16} />
                        Back to My Pets
                      </button>
                      <h2 className="text-xl font-sora font-extrabold text-osc-slate dark:text-white">
                        {editPetId ? "Edit Pet Profile" : "Register New Pet"}
                      </h2>
                    </div>

                    <form onSubmit={submitPet} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Image Upload Column */}
                        <div className="flex flex-col items-center">
                          <label className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-3">
                            Pet Photo
                          </label>
                          <div className="relative group w-44 h-44 rounded-3xl bg-gray-50 dark:bg-gray-850 border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center text-center overflow-hidden transition-colors hover:border-osc-blue/50">
                            {photoPreview ? (
                              <>
                                <img 
                                  src={photoPreview} 
                                  alt="Preview" 
                                  className="w-full h-full object-cover" 
                                />
                                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <Camera size={24} className="text-white" />
                                </div>
                              </>
                            ) : (
                              <div className="p-4 flex flex-col items-center">
                                <Camera size={28} className="text-gray-400 mb-2" />
                                <span className="text-xs text-gray-400 font-medium">Click to upload photo</span>
                              </div>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoChange}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-2 text-center max-w-[150px]">
                            Supports JPG, PNG formats up to 5MB.
                          </p>
                        </div>

                        {/* Details Columns */}
                        <div className="md:col-span-2 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            {/* Pet Name */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Pet Name *</label>
                              <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="e.g. Max"
                                className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                              />
                            </div>

                            {/* Pet Type */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Pet Type</label>
                              <select
                                name="type"
                                value={form.type}
                                onChange={handleChange}
                                className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-white dark:bg-gray-850 text-black dark:text-white focus:outline-none focus:border-osc-blue"
                              >
                                <option>Dog</option>
                                <option>Cat</option>
                                <option>Bird</option>
                                <option>Rabbit</option>
                                <option>Other</option>
                              </select>
                            </div>

                            {/* Breed */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Breed *</label>
                              <input
                                name="breed"
                                value={form.breed}
                                onChange={handleChange}
                                placeholder="e.g. Golden Retriever"
                                className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                              />
                            </div>

                            {/* Gender */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Gender</label>
                              <select
                                name="gender"
                                value={form.gender}
                                onChange={handleChange}
                                className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-white dark:bg-gray-850 text-black dark:text-white focus:outline-none focus:border-osc-blue"
                              >
                                <option>Male</option>
                                <option>Female</option>
                              </select>
                            </div>

                            {/* DOB */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Date of Birth</label>
                              <div className="relative">
                                <input
                                  type="date"
                                  name="dob"
                                  value={form.dob}
                                  onChange={handleChange}
                                  className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                                />
                              </div>
                            </div>

                            {/* Weight */}
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-gray-500">Weight (kg)</label>
                              <input
                                type="number"
                                step="0.1"
                                name="weight"
                                value={form.weight}
                                onChange={handleChange}
                                placeholder="e.g. 12.5"
                                className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                              />
                            </div>
                          </div>

                          {/* Location */}
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-gray-500">Location</label>
                            <input
                              name="location"
                              value={form.location}
                              onChange={handleChange}
                              placeholder="e.g. Pune, India"
                              className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                            />
                          </div>

                          {/* Bio Description */}
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-gray-500">About/Description</label>
                            <textarea
                              name="description"
                              value={form.description}
                              onChange={handleChange}
                              placeholder="Describe your pet's personality, likes, or habits..."
                              rows={2}
                              className="w-full p-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Health Checklist Section */}
                      <div className="bg-gray-50 dark:bg-gray-850 p-5 rounded-2xl border border-gray-105 dark:border-gray-800/50 mt-4">
                        <h4 className="text-sm font-sora font-extrabold text-osc-slate dark:text-white flex items-center gap-1.5 mb-4">
                          <Heart size={16} className="text-red-500" />
                          Pet Health Status Checklist
                        </h4>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label className="flex items-center gap-3 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl cursor-pointer hover:border-green-500/30 transition-colors">
                            <input
                              type="checkbox"
                              checked={form.vaccinated}
                              onChange={(e) => setForm({ ...form, vaccinated: e.target.checked })}
                              className="w-4 h-4 rounded text-osc-blue focus:ring-osc-blue"
                            />
                            <div className="text-left">
                              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Vaccinated</p>
                              <p className="text-[10px] text-gray-400">Pet is up-to-date with medical vaccines</p>
                            </div>
                          </label>

                          <label className="flex items-center gap-3 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl cursor-pointer hover:border-green-500/30 transition-colors">
                            <input
                              type="checkbox"
                              checked={form.dewormed}
                              onChange={(e) => setForm({ ...form, dewormed: e.target.checked })}
                              className="w-4 h-4 rounded text-osc-blue focus:ring-osc-blue"
                            />
                            <div className="text-left">
                              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Dewormed</p>
                              <p className="text-[10px] text-gray-400">Pet has completed the regular deworming cycle</p>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Medical Notes */}
                      <div className="space-y-1 mt-4">
                        <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                          <FileText size={14} /> Medical Notes & Chronic Records
                        </label>
                        <textarea
                          name="medicalNotes"
                          value={form.medicalNotes}
                          onChange={handleChange}
                          placeholder="List any past surgeries, chronic issues, allergies, or regular medications..."
                          rows={3}
                          className="w-full p-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-850 bg-transparent text-black dark:text-white focus:outline-none focus:border-osc-blue focus:ring-1 focus:ring-osc-blue"
                        />
                      </div>

                      {/* Form Actions */}
                      <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 dark:border-gray-800">
                        <button
                          type="button"
                          onClick={() => setActiveTab("list")}
                          className="px-5 py-3 rounded-full text-sm font-bold border border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn-primary min-w-[140px] flex items-center justify-center gap-1.5 text-sm"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="animate-spin" size={16} />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Check size={16} />
                              Save Pet Profile
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </>
  );
}
