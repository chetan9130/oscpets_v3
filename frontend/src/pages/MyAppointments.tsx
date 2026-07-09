import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "axios";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, User, PawPrint, HeartPulse, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Appointment {
  _id: string;
  petName: string;
  petType?: string;
  ownerName?: string;
  appointmentType?: string;
  date: string;
  time: string;
  intakeForm?: {
    reason?: string;
  };
  reason?: string;
  status: string;
  vetId?: {
    name: string;
  };
  createdAt: string;
  amount?: number;
}

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/30",
  "in-progress": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/30",
  completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200/50 dark:border-green-800/30",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200/50 dark:border-red-800/30",
};

const UserAppointments = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?._id) return;

    axios
      .get(`${API}/appointments/user/${user._id}`)
      .then((res) => setAppointments(res.data))
      .catch((err) => console.error("Appointment fetch error:", err))
      .finally(() => setLoading(false));
  }, [user?._id]);

  if (!user?._id) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <p className="text-gray-500 dark:text-gray-400">Please sign in to view your veterinarian appointments.</p>
          <Button onClick={() => navigate("/login")} className="w-full font-bold">
            Login Now
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-955 pt-28 pb-16 transition-colors duration-300">
      <Helmet>
        <title>My Appointments | Vet Consultations | OSCPETS</title>
      </Helmet>
      <Header />

      {/* Decorative Blob */}
      <div className="absolute top-[10%] left-[5%] w-[25rem] h-[25rem] rounded-full bg-blue-100/20 dark:bg-blue-950/10 blur-3xl pointer-events-none" />

      <div className="container-custom relative z-10 max-w-5xl mx-auto px-4 w-full space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-150 dark:border-gray-800 pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold font-sora text-osc-slate dark:text-white flex items-center gap-2">
              <HeartPulse className="text-osc-blue" size={28} /> My Appointments
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold tracking-wider uppercase">
              Manage and track scheduled veterinarian consultations
            </p>
          </div>
          <div className="text-sm font-bold text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 px-4 py-2 rounded-xl border border-gray-150 dark:border-gray-800 shadow-sm shrink-0 w-fit">
            Total Bookings: <span className="text-osc-blue font-extrabold">{appointments.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 rounded-full border-4 border-osc-blue border-t-transparent animate-spin" />
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Loading consultations...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="glass-card p-16 text-center border border-white/40 dark:border-gray-700/20 max-w-lg mx-auto space-y-4">
            <Calendar size={48} className="mx-auto text-gray-300 dark:text-gray-700 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-osc-slate dark:text-white">No Consultations Found</h3>
              <p className="text-sm text-gray-500">You haven't scheduled any veterinarian appointments yet.</p>
            </div>
            <Button onClick={() => navigate("/vets")} className="font-bold px-6 py-2.5">
              Find and Book a Vet
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {appointments.map((a) => (
              <Card 
                key={a._id} 
                className="glass-card p-6 border border-white/40 dark:border-gray-700/20 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top Row: ID & Status */}
                  <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 pb-3">
                    <div className="space-y-0.5">
                      <span className="block text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">Booking ID</span>
                      <span className="font-extrabold text-sm text-osc-slate dark:text-white font-mono">
                        #{a._id.toUpperCase().slice(-8)}
                      </span>
                    </div>
                    <Badge className={`${statusColors[a.status] || "bg-gray-100 text-gray-700"} capitalize px-2.5 py-0.5 rounded-full font-bold text-[10px]`}>
                      {a.status}
                    </Badge>
                  </div>

                  {/* Booking Metadata Details */}
                  <div className="grid grid-cols-1 gap-3">
                    {/* Vet */}
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center text-osc-blue shrink-0">
                        <User size={15} />
                      </div>
                      <div>
                        <span className="block text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">Consultant Veterinarian</span>
                        <span className="text-xs font-bold text-osc-slate dark:text-gray-200">
                          {a.vetId?.name || "Not Assigned"}
                        </span>
                      </div>
                    </div>

                    {/* Pet */}
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/30 flex items-center justify-center text-osc-cyan shrink-0">
                        <PawPrint size={15} />
                      </div>
                      <div>
                        <span className="block text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">Pet Name / Type</span>
                        <span className="text-xs font-bold text-osc-slate dark:text-gray-200">
                          {a.petName} {a.petType ? `(${a.petType})` : ""}
                        </span>
                      </div>
                    </div>

                    {/* Schedule Timing */}
                    <div className="grid grid-cols-2 gap-3 border-t border-gray-100/60 dark:border-gray-800/40 pt-3">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                          {new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-gray-400" />
                        <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                          {a.time}
                        </span>
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="pt-2 border-t border-gray-100/60 dark:border-gray-800/40">
                      <span className="block text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase mb-0.5">Reason for Visit</span>
                      <p className="text-xs text-gray-500 dark:text-gray-450 leading-relaxed font-medium bg-gray-100/30 dark:bg-gray-900/30 p-2.5 rounded-lg border border-gray-150/40 dark:border-gray-800/30">
                        {a.intakeForm?.reason || a.reason || "General Consultation"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Creation timestamp & Booking charge */}
                <div className="mt-4 pt-3 border-t border-gray-150/50 dark:border-gray-800/40 flex items-center justify-between text-[10px] text-gray-400 font-semibold uppercase">
                  <span>Booked: {new Date(a.createdAt).toLocaleDateString()}</span>
                  {a.amount !== undefined && (
                    <span className="text-xs font-extrabold text-osc-slate dark:text-white normal-case">
                      Paid: ₹{a.amount}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserAppointments;
