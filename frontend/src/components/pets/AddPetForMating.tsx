import { useState } from "react";
import axios from "../../lib/axios";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const AddPetForMating = () => {
  const [form, setForm] = useState({
    name: "",
    breed: "",
    age: "",
    gender: "",
    location: "",
    description: "",
    image: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const petPayload = {
        ...form,
        photo: form.image, // map to photo field in database schema
        type: "Dog",       // default type
        ownerId: user._id || "" // associate with logged-in user
      };
      await axios.post("/pets", petPayload);
      alert("Pet added successfully!");

      setForm({
        name: "",
        breed: "",
        age: "",
        gender: "",
        location: "",
        description: "",
        image: "",
      });
    } catch (err) {
      alert("Error adding pet");
    }
  };

  return (
    <Card className="p-6 shadow-md rounded-2xl">
      <h2 className="text-xl font-semibold mb-4">
        Add Your Pet for Mating
      </h2>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <Input name="name" placeholder="Pet Name" value={form.name} onChange={handleChange} required />
        <Input name="breed" placeholder="Breed" value={form.breed} onChange={handleChange} required />
        <Input name="age" placeholder="Age" value={form.age} onChange={handleChange} required />
        <Input name="gender" placeholder="Gender" value={form.gender} onChange={handleChange} required />
        <Input name="location" placeholder="Location" value={form.location} onChange={handleChange} required />
        <Input name="image" placeholder="Image URL" value={form.image} onChange={handleChange} />

        <Textarea
          name="description"
          placeholder="About your pet"
          className="md:col-span-2"
          value={form.description}
          onChange={handleChange}
        />

        <Button type="submit" className="md:col-span-2">
          Submit Pet Profile
        </Button>
      </form>
    </Card>
  );
};

export default AddPetForMating;
