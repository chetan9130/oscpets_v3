import { useEffect, useState } from "react";
import axios from "../../lib/axios";
import PetMatchCard from "./PetMatchCard";

const PetMatchGrid = () => {
  const [pets, setPets] = useState<any[]>([]);

  useEffect(() => {
    axios.get("/pets").then((res) => {
      setPets(res.data);
    });
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {pets.map((pet) => (
        <PetMatchCard key={pet._id} pet={pet} />
      ))}
    </div>
  );
};

export default PetMatchGrid;
