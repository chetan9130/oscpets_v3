import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "axios";
import {
  Check,
  Calendar,
  Clock,
  FileText,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  User,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useParams } from "react-router-dom";

import Header from "@/components/Header";
import { API_URL as API } from "@/lib/utils";
/* ---------- TIME SLOTS ---------- */
const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 9; hour < 18; hour++) {
    for (let minute of [0, 30]) {
      const time = `${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}`;
      slots.push({ time, isAvailable: Math.random() > 0.3 });
    }
  }
  return slots;
};

export default function BookTherapist() {
  const { vetId } = useParams<{ vetId: string }>();
  const [currentStep, setCurrentStep] = useState(1);
  const [therapists, setTherapists] = useState<any[]>([]);
  const [selectedTherapist, setSelectedTherapist] = useState<any | null>(null);
  const [selectedAppointmentType, setSelectedAppointmentType] = useState<any>(
    null
  );
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date()
  );
  const [selectedTime, setSelectedTime] = useState("");
  const [loading, setLoading] = useState(true);

  // Firebase slots state
  const [dbSlots, setDbSlots] = useState<Record<string, boolean>>({});
  const [hasSlots, setHasSlots] = useState(false);

  const isSlotPassed = (slotTime: string) => {
    if (!selectedDate) return false;
    const now = new Date();
    const formattedSelected = format(selectedDate, "yyyy-MM-dd");
    const formattedToday = format(now, "yyyy-MM-dd");

    if (formattedSelected === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  // Pet details state
  const [petName, setPetName] = useState("");
  const [petType, setPetType] = useState("");

  const [intakeForm, setIntakeForm] = useState({
    reason: "",
    previousTherapy: "",
    medications: "",
    concerns: "",
  });

  const [consentGiven, setConsentGiven] = useState(false);

  /* ---------- STEPS ---------- */
  const steps = [
    { number: 1, title: "Select Vet", icon: User },
    { number: 2, title: "Appointment Type", icon: Video },
    { number: 3, title: "Date & Time", icon: Calendar },
    { number: 4, title: "Intake Form", icon: FileText },
    { number: 5, title: "Payment", icon: CreditCard },
  ];

  /* ---------- MAP VET ---------- */
  const mapVet = (vet: any) => ({
    id: vet._id,
    name: `Dr. ${vet.name}`,
    image: `${API}/${vet.photo}`,
    experience: vet.experience,
    specialties: vet.specialties || ["General Care"],
    languages: vet.languages || ["English"],
    rating: vet.rating || 4.5,
    reviews: vet.reviews || 50,
    appointmentTypes: [
      {
        id: 1,
        name: "Initial Consultation",
        duration: 60,
        price: vet.fee || 500,
        description: "First-time consultation",
      },
      {
        id: 2,
        name: "Follow-up Session",
        duration: 45,
        price: Math.round((vet.fee || 500) * 0.4),
        description: "Regular follow-up",
      },
    ],
  });

  /* ---------- FETCH VETS ---------- */
  useEffect(() => {
    axios
      .get(`${API}/vets`)
      .then((res) => {
        setTherapists(res.data);
        if (vetId) {
          const found = res.data.find((v: any) => v._id === vetId);
          if (found) {
            setSelectedTherapist(mapVet(found));
            setCurrentStep(2); // Skip Step 1 (Select Vet)
          }
        }
      })
      .catch(() =>
        toast({
          title: "Failed to load veterinarians",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, [vetId]);

  /* ---------- FETCH SLOTS FROM MONGODB ---------- */
  useEffect(() => {
    if (!selectedTherapist?.id || !selectedDate) {
      setDbSlots({});
      setHasSlots(false);
      return;
    }

    const formattedDate = format(selectedDate, "yyyy-MM-dd");
    
    axios.get(`${API}/vets/${selectedTherapist.id}/slots/${formattedDate}`)
      .then((res) => {
        setDbSlots(res.data.slots || {});
        setHasSlots(true);
      })
      .catch(() => {
        // If request fails (e.g. 404), there are no slots created yet
        setDbSlots({});
        setHasSlots(false);
      });
  }, [selectedDate, selectedTherapist]);

  /* ---------- NAVIGATION ---------- */
  const handleNext = () => {
    if (currentStep === 1 && !selectedTherapist) {
      toast({ title: "Select a vet", variant: "destructive" });
      return;
    }
    if (currentStep === 2 && !selectedAppointmentType) {
      toast({ title: "Select appointment type", variant: "destructive" });
      return;
    }
    if (currentStep === 3) {
      if (!selectedDate || !selectedTime) {
        toast({ title: "Select date & time", variant: "destructive" });
        return;
      }
      if (isSlotPassed(selectedTime)) {
        toast({ title: "Selected time slot has already passed", variant: "destructive" });
        return;
      }
    }
    if (currentStep === 4) {
      if (!petName.trim() || !petType.trim() || !intakeForm.reason.trim()) {
        toast({ title: "Please fill out all fields", variant: "destructive" });
        return;
      }
      if (!consentGiven) {
        toast({ title: "Consent required", variant: "destructive" });
        return;
      }
    }
    if (currentStep === 5) {
      handleBooking();
      return;
    }
    setCurrentStep((p) => p + 1);
  };

  const handleBack = () => setCurrentStep((p) => p - 1);

  /* ---------- BOOK APPOINTMENT ---------- */
  const handleBooking = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      if (!user?._id) {
        toast({ title: "Please login to book an appointment", variant: "destructive" });
        return;
      }

      const formattedDate = format(selectedDate!, "yyyy-MM-dd");

      // 1. Save appointment in MongoDB
      await axios.post(`${API}/appointments`, {
        userId: user._id,
        vetId: selectedTherapist.id,
        petName,
        petType,
        ownerName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Anonymous",
        phone: user.phone || "",
        appointmentType: selectedAppointmentType.name,
        date: formattedDate,
        time: selectedTime,
        intakeForm,
        amount: selectedAppointmentType.price,
      });

      // 2. Mark slot as booked in MongoDB slots collection
      await axios.put(`${API}/vets/${selectedTherapist.id}/slots/${formattedDate}/book`, {
        time: selectedTime,
      }).catch((e) => console.warn("Slot already booked or failed:", e));

      toast({
        title: "Booking Confirmed!",
        description: `Appointment with ${selectedTherapist.name} booked`,
      });

      // Reset step
      setCurrentStep(1);
      setSelectedTherapist(null);
      setSelectedAppointmentType(null);
      setSelectedTime("");
      setPetName("");
      setPetType("");
      setIntakeForm({ reason: "", previousTherapy: "", medications: "", concerns: "" });
      setConsentGiven(false);
    } catch (err) {
      console.error(err);
      toast({ title: "Booking failed", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pt-28 pb-16 px-4">
      <Helmet>
        <title>Book a Veterinarian | Vet Appointment | OSCPETS</title>
      </Helmet>
      <Header />
      <div className="container mx-auto max-w-6xl">

        {/* ---------- STEPS ---------- */}
        <div className="flex flex-row flex-wrap md:flex-nowrap justify-between items-center mb-10 gap-2 px-2">
          {steps.map((step, i) => (
            <div key={i} className="flex-1 min-w-[60px] text-center flex flex-col items-center">
              <div
                className={`w-10 h-10 flex items-center justify-center rounded-full border transition-all ${
                  currentStep >= step.number
                    ? "bg-primary border-primary text-white shadow-md shadow-primary/20"
                    : "border-gray-200 dark:border-gray-800 text-muted-foreground bg-white dark:bg-gray-900"
                }`}
              >
                {currentStep > step.number ? (
                  <Check size={18} />
                ) : (
                  <step.icon size={18} />
                )}
              </div>
              <p className={`text-[10px] md:text-xs mt-2 font-semibold line-clamp-1 max-w-[80px] md:max-w-none ${
                currentStep === step.number ? "text-primary font-bold" : "text-gray-400 dark:text-gray-500"
              }`}>{step.title}</p>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{steps[currentStep - 1].title}</CardTitle>
          </CardHeader>
          <CardContent>

            {/* ---------- STEP 1 ---------- */}
            {currentStep === 1 && (
              <div className="space-y-4">
                {loading && <p>Loading vets...</p>}
                {!loading &&
                  therapists.map((vet) => {
                    const t = mapVet(vet);
                    return (
                      <Card
                        key={t.id}
                        className={`cursor-pointer ${
                          selectedTherapist?.id === t.id
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() => setSelectedTherapist(t)}
                      >
                        <CardContent className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 p-4">
                          <img
                            src={t.image}
                            className="w-20 h-20 rounded-full object-cover shrink-0"
                          />
                          <div>
                            <h3 className="font-semibold text-lg">{t.name}</h3>
                            <p className="text-sm text-muted-foreground font-semibold">
                              {t.experience} yrs experience
                            </p>
                            <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-2.5">
                              {t.specialties.map((s: string) => (
                                <Badge key={s} className="text-[10px] font-bold">{s}</Badge>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            )}

            {/* ---------- STEP 2 ---------- */}
            {currentStep === 2 && selectedTherapist && (
              <RadioGroup>
                {selectedTherapist.appointmentTypes.map((type: any) => (
                  <Card
                    key={type.id}
                    onClick={() => setSelectedAppointmentType(type)}
                    className={`cursor-pointer mb-4 ${
                      selectedAppointmentType?.id === type.id
                        ? "ring-2 ring-primary"
                        : ""
                    }`}
                  >
                    <CardContent className="flex justify-between p-4">
                      <div>
                        <Label>{type.name}</Label>
                        <p className="text-sm">{type.description}</p>
                        <p className="text-xs">
                          <Clock size={12} /> {type.duration} mins
                        </p>
                      </div>
                      <p className="font-bold text-primary">₹{type.price}</p>
                    </CardContent>
                  </Card>
                ))}
              </RadioGroup>
            )}

            {/* ---------- STEP 3 ---------- */}
            {/* ---------- STEP 3 ---------- */}
            {currentStep === 3 && (
              <div className="grid md:grid-cols-2 gap-6">
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
                />
                <div>
                  <h4 className="text-sm font-semibold mb-3">Available Slots</h4>
                  {hasSlots ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {Object.keys(dbSlots).map((time) => (
                        <Button
                          key={time}
                          disabled={dbSlots[time] || isSlotPassed(time)}
                          variant={
                            selectedTime === time ? "default" : "outline"
                          }
                          onClick={() => setSelectedTime(time)}
                          className={dbSlots[time] || isSlotPassed(time) ? "opacity-50 cursor-not-allowed" : ""}
                        >
                          {time}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 border border-dashed rounded-xl text-muted-foreground text-center">
                      <Clock className="w-8 h-8 mb-2 text-gray-400" />
                      <p className="text-sm font-semibold">No slots available for this date.</p>
                      <p className="text-xs mt-1">Dr. {selectedTherapist?.name.replace("Dr. ", "")} has not opened availability for the selected date.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---------- STEP 4 ---------- */}
            {currentStep === 4 && (
              <div className="space-y-4 max-w-md mx-auto">
                <div className="space-y-1.5">
                  <Label htmlFor="petName">Pet Name</Label>
                  <Input
                    id="petName"
                    placeholder="e.g. Max, Bella"
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="petType">Pet Type</Label>
                  <Input
                    id="petType"
                    placeholder="e.g. Dog, Cat, Bird"
                    value={petType}
                    onChange={(e) => setPetType(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reason">Reason for Appointment</Label>
                  <Textarea
                    id="reason"
                    placeholder="Describe symptoms or checkup reasons..."
                    value={intakeForm.reason}
                    onChange={(e) =>
                      setIntakeForm({ ...intakeForm, reason: e.target.value })
                    }
                    rows={4}
                  />
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <Checkbox
                    id="consent"
                    checked={consentGiven}
                    onCheckedChange={(v) => setConsentGiven(v as boolean)}
                  />
                  <Label htmlFor="consent" className="text-xs cursor-pointer">
                    I consent to share my information and pet details
                  </Label>
                </div>
              </div>
            )}

            {/* ---------- STEP 5 ---------- */}
            {currentStep === 5 && selectedAppointmentType && (
              <div className="space-y-3 max-w-md mx-auto border p-6 rounded-xl bg-gray-50/50 dark:bg-gray-900/50">
                <h4 className="text-lg font-bold border-b pb-2 mb-3">Booking Summary</h4>
                <p className="text-sm">
                  <strong>Vet:</strong> {selectedTherapist.name}
                </p>
                <p className="text-sm">
                  <strong>Pet Name:</strong> {petName} ({petType})
                </p>
                <p className="text-sm">
                  <strong>Date:</strong>{" "}
                  {selectedDate && format(selectedDate, "PP")} at{" "}
                  {selectedTime}
                </p>
                <p className="text-sm">
                  <strong>Appointment Type:</strong> {selectedAppointmentType.name}
                </p>
                <div className="pt-2 border-t flex justify-between items-center mt-4">
                  <span className="font-semibold text-sm">Consultation Fee:</span>
                  <span className="text-xl font-bold text-primary">
                    ₹{selectedAppointmentType.price}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ---------- NAV ---------- */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            disabled={currentStep === 1}
            onClick={handleBack}
          >
            <ChevronLeft size={16} /> Back
          </Button>
          <Button onClick={handleNext}>
            {currentStep === 5 ? "Confirm & Pay" : "Continue"}
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
