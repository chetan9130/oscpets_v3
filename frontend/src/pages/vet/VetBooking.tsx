import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import axios from "../../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Stethoscope, Calendar, Clock, User, Mail, ShieldAlert, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { openRazorpayModal } from "@/lib/razorpay";

const timeSlots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

const VetBooking = () => {
  const { vetId } = useParams<{ vetId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [vetName, setVetName] = useState("Veterinarian");
  const [vetFee, setVetFee] = useState(500);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Record<string, boolean>>({});
  const [hasSlots, setHasSlots] = useState(false);
  const [loadingVet, setLoadingVet] = useState(true);

  const isSlotPassed = (slotTime: string) => {
    if (!date) return false;
    const now = new Date();
    
    // Format current date to yyyy-MM-dd
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const formattedToday = `${year}-${month}-${day}`;

    if (date === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  // Form states
  const [petName, setPetName] = useState("");
  const [petType, setPetType] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch Vet details
  useEffect(() => {
    if (!vetId) return;
    setLoadingVet(true);
    axios
      .get(`/vets/${vetId}`)
      .then((res) => {
        setVetName(res.data.name);
        if (res.data.fee) {
          setVetFee(res.data.fee);
        }
      })
      .catch((err) => {
        console.error(err);
        toast({ title: "Failed to load Vet details", variant: "destructive" });
      })
      .finally(() => setLoadingVet(false));
  }, [vetId]);

  // Fetch availability slots from MongoDB
  useEffect(() => {
    if (!vetId || !date) {
      setSlots({});
      setHasSlots(false);
      return;
    }

    axios
      .get(`/vets/${vetId}/slots/${date}`)
      .then((res) => {
        setSlots(res.data.slots || {});
        setHasSlots(true);
      })
      .catch(() => {
        setSlots({});
        setHasSlots(false);
      });
  }, [date, vetId]);

  const bookSlot = async (time: string) => {
    if (!date) {
      toast({ title: "Please select a date first", variant: "destructive" });
      return;
    }

    if (isSlotPassed(time)) {
      toast({ title: "Selected time slot has already passed", variant: "destructive" });
      return;
    }

    if (!petName.trim() || !petType.trim() || !reason.trim()) {
      toast({ title: "Please fill out all pet and consult fields first", variant: "destructive" });
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user?._id) {
      toast({ title: "Please login to book an appointment", variant: "destructive" });
      return;
    }

    try {
      setLoading(true);

      // 1. Post appointment to MongoDB
      const apptRes = await axios.post("/appointments", {
        userId: user._id,
        vetId,
        petName,
        petType,
        ownerName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Anonymous",
        phone: user.phone || "",
        appointmentType: "Initial Consultation",
        date: date,
        time,
        intakeForm: { reason },
        amount: vetFee,
      });

      const appointment = apptRes.data?.appointment || apptRes.data;

      // 2. Mark the slot as booked in MongoDB slots database
      await axios.put(`/vets/${vetId}/slots/${date}/book`, {
        time,
      }).catch((e) => console.warn("Slot already booked or failed:", e));

      // 3. If fee > 0, Open Razorpay Gateway Modal
      if (vetFee > 0 && appointment?._id) {
        try {
          const payOrderRes = await axios.post("/payments/create-order", {
            userId: user._id,
            module: "VIDEO_CONSULTATION",
            referenceId: appointment._id,
            referenceType: "Appointment",
            amount: vetFee,
            providerId: vetId,
            providerType: "vet",
          });

          const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

          await openRazorpayModal({
            key: keyId || "rzp_test_placeholder",
            amount: Math.round(vetFee * 100),
            currency: "INR",
            name: `Dr. ${vetName}`,
            description: `Telehealth Consultation Fee (${date} ${time})`,
            order_id: razorpayOrderId,
            prefill: {
              name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
              contact: user.phone || "",
              email: user.email || "",
            },
            theme: { color: "#2563EB" },
            handler: async (response) => {
              try {
                await axios.post("/payments/verify", {
                  paymentId,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  paymentMethod: "razorpay",
                });
              } catch (e) {}

              toast({
                title: "✅ Consultation Confirmed & Paid!",
                description: `Successfully booked appointment with Dr. ${vetName} at ${time}`,
              });
              navigate("/my-appointments");
            },
          });
          return;
        } catch (payErr) {
          console.warn("Payment gateway launch fallback:", payErr);
        }
      }

      toast({
        title: "✅ Booking Confirmed!",
        description: `Successfully booked appointment with Dr. ${vetName} at ${time}`,
      });

      navigate("/my-appointments");
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to confirm booking", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 flex flex-col font-sans">
      <Helmet>
        <title>Book Vet Appointment | Telehealth Consultation | OSCPETS</title>
      </Helmet>
      <Header />
      
      <main className="flex-grow pt-28 pb-16 px-4 flex items-center justify-center">
        <div className="glass-card p-8 w-full max-w-2xl border border-white/40 dark:border-gray-700/20 relative overflow-hidden">
          
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 flex items-center justify-center text-osc-blue mb-3">
              <Stethoscope size={24} />
            </div>
            <h3 className="text-2xl font-bold font-sora text-osc-slate dark:text-white">
              {loadingVet ? "Loading Vet..." : `Book Dr. ${vetName}`}
            </h3>
            <div className="flex justify-center gap-2 items-center mt-1 text-xs">
              <span className="text-gray-400 font-semibold uppercase tracking-wider">
                Veterinary Telehealth Booking
              </span>
              <span className="text-gray-300 dark:text-gray-700">|</span>
              <span className="text-green-600 dark:text-green-400 font-bold">
                Fee: ₹{vetFee}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Form Info */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm border-b pb-1 text-gray-700 dark:text-gray-300">Pet & Consultation Info</h4>
              
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Name</label>
                <input
                  type="text"
                  placeholder="e.g. Max"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-gray-200/80 dark:border-gray-700 bg-transparent text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Type</label>
                <input
                  type="text"
                  placeholder="e.g. Dog, Cat"
                  value={petType}
                  onChange={(e) => setPetType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-gray-200/80 dark:border-gray-700 bg-transparent text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Reason for consultation</label>
                <textarea
                  placeholder="Describe details..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-gray-200/80 dark:border-gray-700 bg-transparent text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none transition"
                  rows={3}
                />
              </div>
            </div>

            {/* Right Column: Date & Slot Picker */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm border-b pb-1 text-gray-700 dark:text-gray-300">Choose Date & Slot</h4>
              
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Select Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-gray-200/80 dark:border-gray-700 bg-transparent text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Available Slots</label>
                {!date ? (
                  <p className="text-xs text-gray-400 text-center py-4 border border-dashed rounded-xl">Please choose a date first</p>
                ) : hasSlots ? (
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {Object.keys(slots).map((time) => (
                      <button
                        key={time}
                        disabled={slots[time] || loading || isSlotPassed(time)}
                        onClick={() => bookSlot(time)}
                        className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                          slots[time] || isSlotPassed(time)
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800/40 dark:border-gray-800"
                            : "bg-blue-50 border-blue-200 hover:bg-blue-600 hover:text-white text-blue-600 hover:scale-[1.02] dark:bg-blue-950/20"
                        }`}
                      >
                        {time} {slots[time] ? "(Booked)" : ""}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 border border-dashed rounded-xl text-center text-gray-400">
                    <ShieldAlert size={20} className="mb-1 text-gray-400" />
                    <p className="text-xs font-bold">No slots opened</p>
                    <p className="text-[10px] text-gray-400">No availability slots opened by this Vet for this date.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method Notice */}
          <div className="mt-6 p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                ₹
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Payment Mode: Online Prepaid Consultation (Razorpay)
                </p>
                <p className="text-[11px] text-gray-500">
                  Includes Doctor Consultation Fee & instant video room access. UPI, Cards & NetBanking accepted.
                </p>
              </div>
            </div>
            <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
              ₹{vetFee}
            </span>
          </div>

          {loading && (
            <div className="absolute inset-0 bg-white/60 dark:bg-gray-950/60 backdrop-blur-sm flex items-center justify-center z-20">
              <Loader2 className="animate-spin text-osc-blue" size={32} />
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
};

export default VetBooking;
