import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Pet {
    name: string;
    breed: string;
    age: string;
    gender: string;
    location: string;
    image: string;
}

const PetMatchCard = ({ pet }: { pet: Pet }) => {
    return (
        <Card className="rounded-2xl shadow-md overflow-hidden hover:scale-[1.02] transition">
            <img
                src={pet.image || "https://placehold.co/400x300?text=Pet"}
                alt={pet.name}
                className="h-48 w-full object-cover"
            />

            <div className="p-4 space-y-2">
                <h3 className="text-lg font-semibold">{pet.name}</h3>
                <p className="text-sm text-gray-600">{pet.breed}</p>
                <p className="text-sm">Age: {pet.age}</p>
                <p className="text-sm">Gender: {pet.gender}</p>
                <p className="text-sm">Location: {pet.location}</p>

                <Button className="w-full mt-2">Send Interest</Button>
            </div>
        </Card>
    );
};

export default PetMatchCard;
