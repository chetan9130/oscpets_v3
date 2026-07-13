import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AddPetForMating from "@/components/pets/AddPetForMating";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { API_URL as API } from "@/lib/utils";
import {
  Heart,
  X,
  Star,
  MessageCircle,
  Sparkles,
  User,
  Plus,
  MapPin,
  RotateCcw,
  Zap,
  Check,
  Send,
  Calendar,
  Activity,
  Info,
  ChevronRight,
  ShieldCheck,
  HeartHandshake
} from "lucide-react";

// Fallback high-quality mock pets when no other profiles are available
const MOCK_PETS_POOL = [
  {
    _id: "mock-1",
    name: "Bella",
    type: "Dog",
    breed: "Siberian Husky",
    age: "2 years",
    gender: "Female",
    location: "Seattle, WA",
    description: "Super active, friendly, and loves running in the snow! Fully vaccinated, dewormed, and has an excellent pedigree. Looking for a healthy male companion.",
    photo: "https://images.unsplash.com/photo-1531804055935-76f44d7c3621?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Sarah Miller"
  },
  {
    _id: "mock-2",
    name: "Milo",
    type: "Dog",
    breed: "French Bulldog",
    age: "1.5 years",
    gender: "Male",
    location: "Los Angeles, CA",
    description: "Gentle couch potato who loves belly rubs and squeaky toys. Very friendly and loves socializing. Fully vaccinated. Looking for a female Frenchie.",
    photo: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Robert Dow"
  },
  {
    _id: "mock-3",
    name: "Luna",
    type: "Cat",
    breed: "Persian Cat",
    age: "2 years",
    gender: "Female",
    location: "New York, NY",
    description: "Fluffy white princess looking for a handsome Persian prince. Calm, clean, and fully vaccinated. Likes window watching and high perches.",
    photo: "https://images.unsplash.com/photo-1618826411640-d6df44dd3f7a?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Emma Watson"
  },
  {
    _id: "mock-4",
    name: "Rocky",
    type: "Dog",
    breed: "German Shepherd",
    age: "3 years",
    gender: "Male",
    location: "Chicago, IL",
    description: "Loyal, protective, and highly trained. Certified pedigree, excellent hip scores, and active in agility training. Looking for a responsible breeding match.",
    photo: "https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "James Carter"
  },
  {
    _id: "mock-5",
    name: "Coco",
    type: "Dog",
    breed: "Golden Retriever",
    age: "3 years",
    gender: "Female",
    location: "San Francisco, CA",
    description: "Loves swimming, retrieving tennis balls, and long beach walks! Extremely gentle temperament, loves kids, and has a rich golden coat. Fully up to date on shots.",
    photo: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Michael Chang"
  },
  {
    _id: "mock-6",
    name: "Daisy",
    type: "Dog",
    breed: "Pembroke Welsh Corgi",
    age: "2 years",
    gender: "Female",
    location: "Boston, MA",
    description: "Stubby legs but infinite energy! Smart, playful, and very affectionate. Excellent structure. Looking for a male Corgi for mating.",
    photo: "https://images.unsplash.com/photo-1583511655826-05700d52f4d9?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Olivia Rose"
  }
];

const MOCK_LIKES_RECEIVED = [
  {
    _id: "like-1",
    name: "Teddy",
    breed: "Toy Poodle",
    age: "2 years",
    gender: "Male",
    location: "Denver, CO",
    photo: "https://images.unsplash.com/photo-1596492784531-6e6eb5ea9993?w=300&auto=format&fit=crop&q=80",
    description: "Tiny curly fluffball! Extremely smart and energetic.",
    ownerName: "Lily Evans"
  },
  {
    _id: "like-2",
    name: "Max",
    breed: "Rottweiler",
    age: "4 years",
    gender: "Male",
    location: "Houston, TX",
    photo: "https://images.unsplash.com/photo-1567752881298-894bb81f9379?w=300&auto=format&fit=crop&q=80",
    description: "Big protective teddy bear. AKC registered pedigree.",
    ownerName: "David Cole"
  }
];

// Tinder Swiper Card Component
interface TinderCardProps {
  pet: any;
  onSwipe: (direction: "left" | "right" | "up") => void;
  active: boolean;
}

const TinderCard: React.FC<TinderCardProps> = ({ pet, onSwipe, active }) => {
  const [showInfo, setShowInfo] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Transform coordinates for drag effects (rotation and opacity stamp fades)
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0.6, 1, 1, 1, 0.6]);
  
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const superLikeOpacity = useTransform(y, [-80, 0], [1, 0]);

  const handleDragEnd = (event: any, info: any) => {
    if (!active) return;
    const threshold = 140;
    const yThreshold = -100;

    if (info.offset.x > threshold) {
      onSwipe("right");
    } else if (info.offset.x < -threshold) {
      onSwipe("left");
    } else if (info.offset.y < yThreshold) {
      onSwipe("up");
    }
  };

  return (
    <motion.div
      style={active ? { x, y, rotate, opacity, zIndex: 10 } : { zIndex: 1 }}
      drag={active}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={handleDragEnd}
      className={`absolute w-full h-[520px] max-w-[380px] rounded-[28px] overflow-hidden shadow-2xl bg-white border border-gray-150 cursor-grab active:cursor-grabbing select-none transition-shadow duration-300 ${
        active ? "shadow-sky-100/50 hover:shadow-sky-200/50" : "scale-[0.96] translate-y-3 opacity-60 pointer-events-none"
      }`}
    >
      {/* Visual Swipe Stamps */}
      {active && (
        <>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute top-8 left-8 border-4 border-emerald-500 text-emerald-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg rotate-[-12deg] z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            LIKE
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="absolute top-8 right-8 border-4 border-rose-500 text-rose-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg rotate-[12deg] z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            NOPE
          </motion.div>
          <motion.div
            style={{ opacity: superLikeOpacity }}
            className="absolute bottom-36 left-1/2 transform -translate-x-1/2 border-4 border-sky-500 text-sky-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            SUPER
          </motion.div>
        </>
      )}

      {/* Pet Image */}
      <div className="relative w-full h-full">
        <img
          src={pet.photo || "https://placehold.co/400x500?text=Pet+Profile"}
          alt={pet.name}
          className="w-full h-full object-cover pointer-events-none"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

        {/* Profile Card Header Info */}
        <div className="absolute bottom-0 inset-x-0 p-6 text-white space-y-2 flex flex-col justify-end">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-extrabold font-sora">{pet.name}</h2>
              <span className="text-lg font-semibold opacity-90">{pet.age}</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowInfo(!showInfo);
              }}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-colors"
            >
              <Info size={18} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-sm opacity-90">
            <Badge className="bg-sky-500/20 text-sky-200 border-sky-400/30 font-bold hover:bg-sky-500/20">{pet.breed}</Badge>
            <Badge className={`border-none font-bold text-white ${pet.gender === "Male" ? "bg-blue-500/50" : "bg-rose-500/50"}`}>{pet.gender}</Badge>
          </div>

          <div className="flex items-center gap-1 text-xs opacity-80 pt-0.5">
            <MapPin size={12} className="text-sky-400" />
            <span>{pet.location}</span>
          </div>

          {/* Collapsible Info Drawer */}
          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden text-xs text-gray-200 pt-2.5 border-t border-white/15 space-y-2"
              >
                <p className="leading-relaxed whitespace-pre-wrap">{pet.description}</p>
                <div className="flex gap-4 pt-1.5 font-semibold text-sky-200">
                  {pet.vaccinated && (
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> Vaccinated
                    </span>
                  )}
                  {pet.dewormed && (
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> Dewormed
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-gray-400 pt-1">Owned by {pet.ownerName || "Pet Parent"}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

// Main Matchmaking Component
const PetMatchmaking = () => {
  const { toast } = useToast();
  const userObj = JSON.parse(localStorage.getItem("user") || "{}");

  const [showForm, setShowForm] = useState(false);
  const [userPets, setUserPets] = useState<any[]>([]);
  const [selectedUserPet, setSelectedUserPet] = useState<any | null>(null);
  const [petsPool, setPetsPool] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipedCards, setSwipedCards] = useState<any[]>([]);

  // Matches, Likes & Chat States
  const [matches, setMatches] = useState<any[]>([]);
  const [likesReceived, setLikesReceived] = useState<any[]>(MOCK_LIKES_RECEIVED);
  const [showMatchOverlay, setShowMatchOverlay] = useState(false);
  const [matchedPet, setMatchedPet] = useState<any | null>(null);

  // Chat panel states
  const [activeChatPet, setActiveChatPet] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<Record<string, any[]>>({});
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch pet profiles from MongoDB
  const fetchPets = () => {
    axios
      .get("/pets")
      .then((res) => {
        const allPets = res.data || [];
        
        // Find User's Pets
        const userRegisteredPets = allPets
          .filter((p: any) => p.ownerId === userObj._id)
          .map((p: any) => ({
            ...p,
            photo: p.photo
              ? (p.photo.startsWith("http") || p.photo.startsWith("data:")
                  ? p.photo
                  : `${API}/${p.photo}`)
              : "https://placehold.co/400x500?text=Pet"
          }));
        setUserPets(userRegisteredPets);
        
        if (userRegisteredPets.length > 0) {
          setSelectedUserPet(userRegisteredPets[0]);
        } else {
          // Fallback user pet if none created yet
          const defaultUserPet = {
            _id: "default-user-pet",
            name: "Buddy",
            type: "Dog",
            breed: "Golden Retriever",
            age: "3 years",
            gender: "Male",
            location: "Seattle, WA",
            photo: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=300&auto=format&fit=crop&q=80",
            description: "Friendly Golden boy looking for playmates!",
            ownerId: userObj._id
          };
          setUserPets([defaultUserPet]);
          setSelectedUserPet(defaultUserPet);
        }

        // Find potential mates (not own pets)
        // Map backend photo paths or fallback
        const otherPets = allPets
          .filter((p: any) => p.ownerId !== userObj._id)
          .map((p: any) => ({
            ...p,
            photo: p.photo
              ? (p.photo.startsWith("http") || p.photo.startsWith("data:")
                  ? p.photo
                  : `${API}/${p.photo}`)
              : "https://placehold.co/400x500?text=Pet",
            ownerName: p.ownerName || "Pet Parent"
          }));

        // Combine with high quality mock pets to ensure a premium initial pool
        const combinedPool = [...otherPets, ...MOCK_PETS_POOL];
        
        // Remove duplicates just in case
        const uniquePool = combinedPool.filter(
          (pet, index, self) => self.findIndex((p) => p._id === pet._id) === index
        );
        
        setPetsPool(uniquePool);
        setCurrentIndex(uniquePool.length - 1);
      })
      .catch((err) => {
        console.error(err);
        setPetsPool(MOCK_PETS_POOL);
        setCurrentIndex(MOCK_PETS_POOL.length - 1);
      });
  };

  useEffect(() => {
    fetchPets();
  }, []);

  // Scroll chat to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, activeChatPet, isTyping]);

  // Swipe Action Handler
  const handleSwipe = (direction: "left" | "right" | "up", cardIndex?: number) => {
    const targetIndex = cardIndex !== undefined ? cardIndex : currentIndex;
    if (targetIndex < 0 || targetIndex >= petsPool.length) return;

    const swipedPet = petsPool[targetIndex];
    setSwipedCards((prev) => [...prev, { pet: swipedPet, direction }]);

    // Move to next card in stack
    setCurrentIndex((prev) => prev - 1);

    if (direction === "right" || direction === "up") {
      // Swipe Right / Up (Like / Super Like) has a chance of match
      const isMatchChance = direction === "up" ? 0.7 : 0.45; // 70% for super like, 45% for normal like
      if (Math.random() < isMatchChance) {
        // Trigger Match
        setMatchedPet(swipedPet);
        setMatches((prev) => [...prev, swipedPet]);
        setShowMatchOverlay(true);
        toast({
          title: "💖 It's a Match!",
          description: `You and ${swipedPet.name} matched!`,
        });
      } else {
        toast({
          title: "Liked!",
          description: `Interested in Dr. ${swipedPet.name.replace("Dr. ", "") || swipedPet.name}'s pet`,
        });
      }
    } else {
      // Nope
      toast({
        title: "Passed",
        description: `Skipped ${swipedPet.name}`,
      });
    }
  };

  // Tinder Control Buttons
  const handleLikeClick = () => {
    if (currentIndex >= 0) handleSwipe("right");
  };

  const handleNopeClick = () => {
    if (currentIndex >= 0) handleSwipe("left");
  };

  const handleSuperLikeClick = () => {
    if (currentIndex >= 0) handleSwipe("up");
  };

  const handleRewindClick = () => {
    if (swipedCards.length === 0) {
      toast({ title: "Nothing to rewind!" });
      return;
    }
    const lastSwiped = swipedCards[swipedCards.length - 1];
    setSwipedCards((prev) => prev.slice(0, -1));
    setCurrentIndex((prev) => prev + 1);
    toast({ title: "Rewound last swipe" });
  };

  const handleBoostClick = () => {
    toast({
      title: "⚡ Boost Activated!",
      description: "Your pet profile is boosted for 30 minutes! Matching rates increased.",
    });
  };

  // Like back from Likes Received list
  const handleLikeBack = (pet: any) => {
    setMatches((prev) => [...prev, pet]);
    setLikesReceived((prev) => prev.filter((p) => p._id !== pet._id));
    setMatchedPet(pet);
    setShowMatchOverlay(true);
    toast({
      title: "🎉 It's a Match!",
      description: `Matched with ${pet.name}!`,
    });
  };

  // Live Chat Simulator
  const handleSendMessage = () => {
    if (!chatInput.trim() || !activeChatPet) return;

    const userMsg = {
      _id: `msg-${Date.now()}`,
      text: chatInput,
      sender: "user",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    const petId = activeChatPet._id;
    const currentMsgs = chatMessages[petId] || [];
    setChatMessages({
      ...chatMessages,
      [petId]: [...currentMsgs, userMsg]
    });
    setChatInput("");

    // Simulate Reply
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      
      const responsePool = [
        `Hi there! Thanks for matching! ${activeChatPet.name} is a healthy ${activeChatPet.breed}. Where are you guys located?`,
        `Aww, ${selectedUserPet?.name || "your pet"} looks so cute! Mating date sounds like a plan. When are you free for a meet?`,
        `${activeChatPet.name} is fully vaccinated and dewormed. Let's arrange a friendly playdate first to see if they get along!`,
        `Hello! Yes, we're definitely interested. Is your pet pedigree certified?`,
      ];
      
      const prevMsgsCount = currentMsgs.filter(m => m.sender === "other").length;
      const botResponseText = responsePool[Math.min(prevMsgsCount, responsePool.length - 1)];

      const botMsg = {
        _id: `msg-bot-${Date.now()}`,
        text: botResponseText,
        sender: "other",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      setChatMessages((prev) => ({
        ...prev,
        [petId]: [...(prev[petId] || []), botMsg]
      }));
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-sky-50 via-white to-blue-50/50 text-slate-800 flex flex-col font-sans">
      <Helmet>
        <title>Pet Breeding Matchmaking | Tinder of Pets | OSCPETS</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 md:px-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
        
        {/* Top bar header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-sky-100 pb-4">
          <div>
            <h1 className="text-3xl font-extrabold font-sora text-slate-900 flex items-center gap-2">
              🐾 Pet Matchmaking <span className="text-xs bg-rose-100 text-rose-600 font-bold py-1 px-2.5 rounded-full flex items-center gap-1"><Heart className="fill-rose-500 text-rose-500" size={10} /> Pet Tinder</span>
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Find the perfect breeding and mating matches for your pets with swiping mechanics.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => setShowForm(!showForm)}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-full shadow-md shadow-sky-500/10 flex items-center gap-2"
            >
              <Plus size={16} /> {showForm ? "Close Form" : "Register a Pet"}
            </Button>
          </div>
        </div>

        {/* Collapsible registration form */}
        {showForm && (
          <div className="w-full max-w-2xl mx-auto animate-fade-in">
            <AddPetForMating />
          </div>
        )}

        {/* Triple Column Layout */}
        <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Pet selector & Matches List (col-span-3) */}
          <aside className="lg:col-span-3 space-y-6">
            
            {/* Active profile selector */}
            <Card className="rounded-[24px] border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 border-b pb-2.5 border-slate-100">
                  <div className="p-1.5 bg-sky-50 rounded-lg text-sky-500">
                    <User size={16} />
                  </div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Swiping As</h4>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={selectedUserPet?.photo || "https://placehold.co/100"}
                    alt={selectedUserPet?.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-sky-200 shadow-sm"
                  />
                  <div className="flex-grow min-w-0">
                    <div className="font-bold text-slate-800 text-sm truncate">{selectedUserPet?.name}</div>
                    <div className="text-xs text-slate-500 truncate">{selectedUserPet?.breed}</div>
                  </div>
                </div>

                {userPets.length > 1 && (
                  <div className="pt-2">
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Switch Pet Profile</label>
                    <select
                      value={selectedUserPet?._id}
                      onChange={(e) => {
                        const found = userPets.find(p => p._id === e.target.value);
                        if (found) setSelectedUserPet(found);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-sky-100 bg-white text-xs outline-none focus:ring-1 focus:ring-sky-400 text-slate-700 font-semibold"
                    >
                      {userPets.map(p => (
                        <option key={p._id} value={p._id}>{p.name} ({p.breed})</option>
                      ))}
                    </select>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Matches Sidebar */}
            <Card className="rounded-[24px] border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden flex flex-col h-[380px]">
              <CardContent className="p-4 flex flex-col h-full overflow-hidden">
                <div className="flex items-center justify-between border-b pb-2.5 border-slate-100 mb-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-rose-50 rounded-lg text-rose-500">
                      <HeartHandshake size={16} />
                    </div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Matches ({matches.length})</h4>
                  </div>
                </div>

                {/* Match Lists */}
                <div className="flex-grow overflow-y-auto space-y-3 pr-1 no-scrollbar">
                  {matches.map((pet) => (
                    <div
                      key={pet._id}
                      onClick={() => setActiveChatPet(pet)}
                      className={`flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                        activeChatPet?._id === pet._id
                          ? "bg-sky-50/80 border-sky-200 shadow-sm"
                          : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <img
                        src={pet.photo}
                        alt={pet.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-100 shadow-sm shrink-0"
                      />
                      <div className="flex-grow min-w-0">
                        <div className="flex justify-between items-baseline">
                          <div className="font-bold text-slate-800 text-xs truncate">{pet.name}</div>
                          <span className="text-[8px] text-gray-400 font-bold">Today</span>
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {chatMessages[pet._id]?.slice(-1)[0]?.text || `Matched with ${pet.name}! Send a message.`}
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    </div>
                  ))}

                  {matches.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
                      <Heart className="w-8 h-8 text-rose-300 animate-pulse mb-2" />
                      <div className="text-xs font-bold">No Matches yet</div>
                      <p className="text-[10px] mt-0.5 text-slate-500 leading-normal">
                        Swipe right on other pets to discover matches!
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Likes Received */}
            {likesReceived.length > 0 && (
              <Card className="rounded-[24px] border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 border-b pb-2.5 border-slate-100">
                    <Sparkles className="text-amber-500" size={16} />
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Likes Received ({likesReceived.length})</h4>
                  </div>

                  <div className="space-y-2.5">
                    {likesReceived.map((pet) => (
                      <div key={pet._id} className="flex items-center justify-between p-2 bg-slate-50/50 border border-slate-100 rounded-xl">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={pet.photo}
                            alt={pet.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 text-xs truncate">{pet.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">{pet.breed}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleLikeBack(pet)}
                          className="p-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-full transition shadow-sm"
                          title="Like Back"
                        >
                          <Check size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </aside>

          {/* MIDDLE COLUMN: The Tinder Swiper viewport (col-span-5) */}
          <section className="lg:col-span-5 flex flex-col items-center justify-center gap-6 min-h-[580px]">
            
            {/* Cards Stack Frame */}
            <div className="relative w-full h-[520px] max-w-[380px] flex items-center justify-center">
              <AnimatePresence>
                {currentIndex >= 0 ? (
                  // Map active stack of cards (top 2 cards for performance)
                  petsPool.map((pet, idx) => {
                    if (idx < currentIndex - 1 || idx > currentIndex) return null;
                    return (
                      <TinderCard
                        key={pet._id}
                        pet={pet}
                        onSwipe={handleSwipe}
                        active={idx === currentIndex}
                      />
                    );
                  })
                ) : (
                  // EMPTY STATE: No more profiles
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full h-[500px] rounded-[28px] bg-white border border-sky-100 shadow-xl flex flex-col items-center justify-center p-6 text-center space-y-4 shadow-sky-100/20"
                  >
                    <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center text-sky-500">
                      <Sparkles size={32} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold font-sora text-slate-800">No More Profiles Around You</h3>
                      <p className="text-xs text-slate-500 px-4 leading-normal">
                        You have swiped through all available pets. Check back later or adjust your filters!
                      </p>
                    </div>
                    <Button
                      onClick={fetchPets}
                      variant="outline"
                      className="border-sky-200 text-sky-600 hover:bg-sky-50 rounded-full font-bold shadow-sm"
                    >
                      <RotateCcw size={14} className="mr-1.5" /> Start Over
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Tinder Controls buttons */}
            <div className="flex items-center gap-4.5 justify-center mt-2 select-none">
              {/* Rewind */}
              <button
                onClick={handleRewindClick}
                className="w-11 h-11 bg-white hover:bg-slate-50 text-amber-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 transition-all"
                title="Rewind Last Swipe"
              >
                <RotateCcw size={16} />
              </button>

              {/* Nope */}
              <button
                onClick={handleNopeClick}
                disabled={currentIndex < 0}
                className="w-14 h-14 bg-white hover:bg-rose-50 text-rose-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                title="Swipe Nope"
              >
                <X size={24} />
              </button>

              {/* Super Like */}
              <button
                onClick={handleSuperLikeClick}
                disabled={currentIndex < 0}
                className="w-11 h-11 bg-white hover:bg-sky-50 text-sky-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                title="Super Like"
              >
                <Star size={16} />
              </button>

              {/* Like */}
              <button
                onClick={handleLikeClick}
                disabled={currentIndex < 0}
                className="w-14 h-14 bg-white hover:bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                title="Swipe Like"
              >
                <Heart size={24} className="fill-emerald-100/50" />
              </button>

              {/* Boost */}
              <button
                onClick={handleBoostClick}
                className="w-11 h-11 bg-white hover:bg-violet-50 text-violet-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 transition-all"
                title="Boost Availability"
              >
                <Zap size={16} />
              </button>
            </div>
          </section>

          {/* RIGHT COLUMN: Active Chat Panel (col-span-4) */}
          <aside className="lg:col-span-4 h-[580px]">
            <Card className="rounded-[28px] border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden h-full flex flex-col">
              {activeChatPet ? (
                // ACTIVE CHAT SCREEN
                <div className="flex flex-col h-full overflow-hidden">
                  {/* Chat Header */}
                  <div className="p-4 border-b border-sky-50 flex items-center justify-between bg-sky-50/10 shrink-0">
                    <div className="flex items-center gap-3">
                      <img
                        src={activeChatPet.photo}
                        alt={activeChatPet.name}
                        className="w-10 h-10 rounded-full object-cover border shadow-sm"
                      />
                      <div>
                        <div className="font-extrabold text-slate-800 text-sm">{activeChatPet.name}</div>
                        <div className="text-[10px] text-slate-500 font-semibold">{activeChatPet.breed} • Owner</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveChatPet(null)}
                      className="text-slate-400 hover:text-slate-700 text-xs font-bold"
                    >
                      Close
                    </button>
                  </div>

                  {/* Messages list */}
                  <div className="flex-grow overflow-y-auto p-4 space-y-3.5 bg-slate-50/20 no-scrollbar">
                    {/* Welcome notice */}
                    <div className="text-center p-4 border border-dashed rounded-2xl bg-white/50 border-sky-100 text-[10px] text-slate-400 space-y-1 mb-2">
                      <div className="font-bold text-sky-600 flex items-center justify-center gap-1">
                        <Sparkles size={11} /> Matched with {activeChatPet.name}!
                      </div>
                      <p>You can now inquire about vaccinations, pedigree, and arrange a breeding playdate.</p>
                    </div>

                    {(chatMessages[activeChatPet._id] || []).map((msg) => (
                      <div
                        key={msg._id}
                        className={`flex flex-col max-w-[85%] ${
                          msg.sender === "user" ? "ml-auto items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`px-3.5 py-2 rounded-[16px] text-xs shadow-sm leading-relaxed ${
                            msg.sender === "user"
                              ? "bg-sky-500 text-white rounded-tr-none"
                              : "bg-white text-slate-700 border border-sky-100/60 rounded-tl-none"
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[8px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
                      </div>
                    ))}

                    {/* Typing bubble */}
                    {isTyping && (
                      <div className="flex items-center gap-1 bg-white border border-sky-100/60 px-3.5 py-2.5 rounded-full w-fit">
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    )}
                    
                    <div ref={chatEndRef} />
                  </div>

                  {/* Message Input bar */}
                  <div className="p-3 border-t border-sky-50 bg-sky-50/20 flex gap-2 shrink-0">
                    <input
                      type="text"
                      placeholder={`Message ${activeChatPet.name}'s owner...`}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                      className="flex-grow px-4 py-2.5 rounded-full bg-white border border-sky-200/80 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200 transition"
                    />
                    <button
                      onClick={handleSendMessage}
                      className="p-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-full transition shadow-md shadow-sky-500/10 flex items-center justify-center shrink-0"
                    >
                      <Send size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                // INACTIVE CHAT / PLACEHOLDER SCREEN
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-sky-50 flex items-center justify-center text-sky-500">
                    <MessageCircle size={24} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-700">Chat Messenger</h4>
                    <p className="text-xs text-slate-500 px-4 leading-normal mt-0.5">
                      Select one of your breeding matches from the sidebar to chat live with their owners.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          </aside>

        </div>
      </main>

      {/* FULL SCREEN MATCH OVERLAY DIALOG */}
      {showMatchOverlay && matchedPet && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/75 backdrop-blur-md animate-fade-in">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gradient-to-br from-rose-500/90 via-pink-600/95 to-orange-500/90 rounded-[32px] p-8 w-full max-w-lg mx-4 text-center text-white shadow-2xl relative overflow-hidden flex flex-col items-center"
          >
            {/* Sparkle background elements */}
            <div className="absolute top-[-10%] left-[-15%] w-[20rem] h-[20rem] rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-15%] w-[20rem] h-[20rem] rounded-full bg-yellow-500/20 blur-3xl pointer-events-none" />

            <div className="text-3xl font-extrabold uppercase tracking-widest font-mono animate-bounce mb-2">
              🎉 IT'S A MATCH! 🎉
            </div>
            
            <p className="text-sm opacity-90 mb-8 max-w-xs">
              You and {matchedPet.name} have liked each other's profiles!
            </p>

            {/* Side-by-Side Avatars */}
            <div className="flex items-center justify-center gap-6 mb-8 relative">
              {/* Heart logo overlay in center */}
              <div className="absolute z-10 w-12 h-12 rounded-full bg-white flex items-center justify-center text-rose-500 shadow-md">
                <Heart size={24} className="fill-rose-500 animate-pulse" />
              </div>

              {/* User Pet */}
              <div className="space-y-1.5 flex flex-col items-center">
                <img
                  src={selectedUserPet?.photo || "https://placehold.co/150"}
                  alt={selectedUserPet?.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white shadow-lg"
                />
                <span className="text-xs font-bold">{selectedUserPet?.name}</span>
              </div>

              {/* Matched Pet */}
              <div className="space-y-1.5 flex flex-col items-center">
                <img
                  src={matchedPet.photo}
                  alt={matchedPet.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white shadow-lg"
                />
                <span className="text-xs font-bold">{matchedPet.name}</span>
              </div>
            </div>

            {/* Match CTA buttons */}
            <div className="w-full space-y-3 max-w-xs relative z-10">
              <Button
                onClick={() => {
                  setActiveChatPet(matchedPet);
                  setShowMatchOverlay(false);
                }}
                className="w-full py-3.5 bg-white hover:bg-slate-100 text-rose-600 text-xs font-extrabold rounded-xl shadow-lg transition-transform hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <MessageCircle size={14} /> Send Message
              </Button>
              
              <Button
                onClick={() => setShowMatchOverlay(false)}
                className="w-full py-3.5 bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold rounded-xl border border-white/20 transition-all hover:scale-[1.02]"
              >
                Keep Swiping
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default PetMatchmaking;
