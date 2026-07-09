import { useState } from "react";
import { Helmet } from "react-helmet-async";
import AddPetForMating from "@/components/pets/AddPetForMating";
import PetMatchGrid from "@/components/pets/PetMatchGrid";
import { Button } from "@/components/ui/button";

const PetMatchmaking = () => {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="p-6 space-y-6">
      <Helmet>
        <title>Pet Breeding Matchmaking | OSCPETS</title>
      </Helmet>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">🐾 Pet Matchmaking</h1>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? "Close Form" : "Add Your Pet"}
        </Button>
      </div>

      {showForm && <AddPetForMating />}

      <PetMatchGrid />
    </div>
  );
};

export default PetMatchmaking;
