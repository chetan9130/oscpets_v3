import { useState } from "react";
import axios from "../../lib/axios";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, Image as ImageIcon } from "lucide-react";

const IMAGE_PRESETS = [
  { name: "Golden Retriever", url: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80" },
  { name: "Husky", url: "https://images.unsplash.com/photo-1531804055935-76f44d7c3621?w=600&auto=format&fit=crop&q=80" },
  { name: "Frenchie", url: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&auto=format&fit=crop&q=80" },
  { name: "Persian Cat", url: "https://images.unsplash.com/photo-1618826411640-d6df44dd3f7a?w=600&auto=format&fit=crop&q=80" },
  { name: "Siamese Cat", url: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80" }
];

const AddPetForMating = () => {
  const [form, setForm] = useState({
    name: "",
    type: "Dog",
    breed: "",
    age: "",
    gender: "Male",
    location: "",
    description: "",
    image: "",
    vaccinated: false,
    dewormed: false,
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setForm({ ...form, [name]: checked });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const selectPresetImage = (url: string) => {
    setForm({ ...form, image: url });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const petPayload = {
        name: form.name,
        type: form.type,
        breed: form.breed,
        age: form.age,
        gender: form.gender,
        location: form.location,
        description: form.description,
        photo: form.image || "https://placehold.co/400x500?text=" + form.name,
        vaccinated: form.vaccinated,
        dewormed: form.dewormed,
        postedForBreeding: true,
        ownerId: user._id || "" // associate with logged-in user
      };
      await axios.post("/pets", petPayload);
      alert("Pet profile registered successfully for mating!");

      setForm({
        name: "",
        type: "Dog",
        breed: "",
        age: "",
        gender: "Male",
        location: "",
        description: "",
        image: "",
        vaccinated: false,
        dewormed: false,
      });
      // Force refresh of parent page if needed
      window.location.reload();
    } catch (err) {
      alert("Error adding pet profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6 shadow-xl border border-sky-100 rounded-3xl bg-white/95 backdrop-blur-md max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-4 border-b border-sky-50 pb-3">
        <Sparkles className="text-sky-500 fill-sky-100 animate-pulse" size={20} />
        <h2 className="text-xl font-extrabold text-slate-800 font-sora">
          Register Your Pet for Matchmaking
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pet Name</label>
          <Input name="name" placeholder="Buddy, Bella, etc." value={form.name} onChange={handleChange} required />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pet Type</label>
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="Dog">Dog</option>
            <option value="Cat">Cat</option>
            <option value="Bird">Bird</option>
            <option value="Rabbit">Rabbit</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Breed</label>
          <Input name="breed" placeholder="Golden Retriever, Persian Cat..." value={form.breed} onChange={handleChange} required />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Age Description</label>
          <Input name="age" placeholder="2 years, 6 months..." value={form.age} onChange={handleChange} required />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gender</label>
          <select
            name="gender"
            value={form.gender}
            onChange={handleChange}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location / City</label>
          <Input name="location" placeholder="Seattle, WA..." value={form.location} onChange={handleChange} required />
        </div>

        <div className="md:col-span-2 space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon size={14} className="text-sky-500" /> Image URL or Preset
            </label>
          </div>
          <Input name="image" placeholder="Paste image address (https://...) or choose a preset below" value={form.image} onChange={handleChange} />
          
          <div className="flex flex-wrap gap-2 pt-1">
            {IMAGE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => selectPresetImage(preset.url)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                  form.image === preset.url
                    ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/20"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-2 flex gap-6 py-2 border-y border-slate-50">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              name="vaccinated"
              checked={form.vaccinated}
              onChange={handleChange}
              className="rounded border-gray-300 text-sky-500 focus:ring-sky-500 h-4.5 w-4.5"
            />
            <span className="text-xs font-bold text-slate-700">Fully Vaccinated</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              name="dewormed"
              checked={form.dewormed}
              onChange={handleChange}
              className="rounded border-gray-300 text-sky-500 focus:ring-sky-500 h-4.5 w-4.5"
            />
            <span className="text-xs font-bold text-slate-700">Dewormed</span>
          </label>
        </div>

        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">About Pet & Breeding Goals</label>
          <Textarea
            name="description"
            placeholder="Tell other pet owners about your pet's personality, pedigree history, and what companion you are searching for..."
            className="h-20"
            value={form.description}
            onChange={handleChange}
          />
        </div>

        <Button type="submit" disabled={loading} className="md:col-span-2 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs uppercase tracking-wider py-2.5 rounded-xl shadow-lg shadow-sky-500/10 transition-all hover:translate-y-[-1px]">
          {loading ? "Registering..." : "Submit Pet Profile for Mating"}
        </Button>
      </form>
    </Card>
  );
};

export default AddPetForMating;
