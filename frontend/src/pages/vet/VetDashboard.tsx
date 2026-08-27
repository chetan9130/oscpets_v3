import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Stethoscope,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  LogOut,
  TrendingUp,
  Activity,
  Award,
  Video,
  UserCheck,
  CreditCard,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const timeSlots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

const VetDashboard = () => {
  const { toast } = useToast();
  const [vet, setVet] = useState<any>(null);
  const [date, setDate] = useState("");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalAppointments: 0,
    scheduled: 0,
    completed: 0,
    todayAppointments: 0,
    totalRevenue: 0
  });

  const [ledgerSummary, setLedgerSummary] = useState({
    availableBalance: 0,
    pendingHold: 0,
    totalSettled: 0,
    totalEarned: 0,
  });
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);

  const [createdSlots, setCreatedSlots] = useState<Record<string, boolean> | null>(null);

  // Reschedule state
  const [rescheduleAppt, setRescheduleAppt] = useState<any>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<Record<string, boolean>>({});
  const [hasRescheduleSlots, setHasRescheduleSlots] = useState(false);

  const isRescheduleSlotPassed = (slotTime: string) => {
    if (!rescheduleDate) return false;
    const now = new Date();
    
    // Format current date to yyyy-MM-dd
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const formattedToday = `${year}-${month}-${day}`;

    if (rescheduleDate === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  // Consultation charges state
  const [consultationFee, setConsultationFee] = useState<number | string>(500);
  const [updatingFee, setUpdatingFee] = useState(false);

  useEffect(() => {
    if (!vet?._id || !rescheduleDate) {
      setRescheduleSlots({});
      setHasRescheduleSlots(false);
      return;
    }
    axios
      .get(`/vets/${vet._id}/slots/${rescheduleDate}`)
      .then((res) => {
        setRescheduleSlots(res.data.slots || {});
        setHasRescheduleSlots(true);
      })
      .catch(() => {
        setRescheduleSlots({});
        setHasRescheduleSlots(false);
      });
  }, [rescheduleDate, vet]);

  const handleReschedule = async (time: string) => {
    if (!rescheduleAppt || !rescheduleDate) return;
    if (isRescheduleSlotPassed(time)) {
      toast({ title: "Selected time slot has already passed", variant: "destructive" });
      return;
    }
    try {
      await axios.post(`/appointments/${rescheduleAppt._id}/reschedule`, {
        newDate: rescheduleDate,
        newTime: time
      });
      toast({ title: "✅ Consultation Rescheduled Successfully!" });
      setRescheduleAppt(null);
      setRescheduleDate("");
      loadVetData();
    } catch (err) {
      toast({ title: "Failed to reschedule appointment", variant: "destructive" });
    }
  };

  const handleStartCall = async (appt: any) => {
    try {
      if (appt.status === "scheduled") {
        await axios.put(`/appointments/${appt._id}`, { status: "in-progress" });
        toast({ title: "Room initiated! Client can join now." });
      }
      window.location.href = `/video-consultation/${appt._id}?role=vet`;
    } catch (err) {
      toast({ title: "Failed to initiate call", variant: "destructive" });
    }
  };

  const fetchSlots = async () => {
    if (!vet?._id || !date) {
      setCreatedSlots(null);
      return;
    }
    try {
      const res = await axios.get(`/vets/${vet._id}/slots/${date}`);
      setCreatedSlots(res.data.slots || {});
    } catch (err) {
      setCreatedSlots(null);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, [vet, date]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("vet");
      if (stored) {
        setVet(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadVetData = async () => {
    if (!vet?._id) return;
    try {
      // Load stats
      const statsRes = await axios.get(`/stats/vet/${vet._id}`);
      setStats(statsRes.data);

      // Load appointments
      const appointmentsRes = await axios.get(`/appointments/vet/${vet._id}`);
      setAppointments(appointmentsRes.data);

      // Load Financial Ledger & Balance
      const balanceRes = await axios.get(`/payments/balance/vet/${vet._id}`).catch(() => ({ data: { balance: {} } }));
      if (balanceRes.data?.balance) {
        setLedgerSummary(balanceRes.data.balance);
      }

      const ledgerRes = await axios.get(`/payments/ledger/vet/${vet._id}`).catch(() => ({ data: { entries: [] } }));
      if (ledgerRes.data?.entries) {
        setLedgerEntries(ledgerRes.data.entries);
      }
    } catch (err) {
      console.error("Failed to load vet details", err);
    }
  };

  useEffect(() => {
    if (vet) {
      loadVetData();
    }
  }, [vet]);

  useEffect(() => {
    if (!vet?._id) return;
    axios.get(`/vets/${vet._id}`)
      .then((res) => {
        const updatedVet = { ...vet, ...res.data };
        setVet(updatedVet);
        localStorage.setItem("vet", JSON.stringify(updatedVet));
        setConsultationFee(res.data.fee || 500);
      })
      .catch((err) => {
        console.error("Failed to load live vet profile:", err);
      });
  }, [vet?._id]);

  const handleUpdateFee = async () => {
    if (!vet?._id) return;
    const feeNum = Number(consultationFee);
    if (isNaN(feeNum) || feeNum <= 0) {
      toast({ title: "Please enter a valid fee amount", variant: "destructive" });
      return;
    }

    try {
      setUpdatingFee(true);
      const res = await axios.put(`/vets/${vet._id}`, { fee: feeNum });
      const updatedVet = { ...vet, fee: res.data.fee };
      setVet(updatedVet);
      localStorage.setItem("vet", JSON.stringify(updatedVet));
      toast({ title: `✅ Consultation fee updated to ₹${res.data.fee}!` });
    } catch (err) {
      console.error("Failed to update consultation fee:", err);
      toast({ title: "Failed to update consultation fee", variant: "destructive" });
    } finally {
      setUpdatingFee(false);
    }
  };

  const createSlots = async () => {
    if (!date) {
      toast({ title: "Please choose a date", variant: "destructive" });
      return;
    }

    const slotsObj: any = {};
    timeSlots.forEach((t) => (slotsObj[t] = false));

    try {
      await axios.post(`/vets/${vet._id}/slots`, {
        date,
        slots: slotsObj,
      });

      toast({ title: "✅ Availability slots created in MongoDB!" });
      fetchSlots(); // refresh UI
    } catch (err) {
      toast({ title: "Failed to create slots", variant: "destructive" });
    }
  };

  const handleUpdateStatus = async (appointmentId: string, status: string) => {
    try {
      await axios.put(`/appointments/${appointmentId}`, { status });
      toast({ title: `Appointment status set to ${status}!` });
      loadVetData();
    } catch (err) {
      toast({ title: "Failed to update appointment", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 text-gray-900 dark:text-gray-100 flex flex-col font-sans">
      <Helmet>
        <title>Vet Dashboard | Doctor Portal | OSCPETS</title>
      </Helmet>
      
      {/* NAVBAR */}
      <header className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 py-4 px-6 shadow-sm flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <img
            src="/lovable-uploads/oscnew.png"
            alt="OSCPETS"
            className="h-10 object-contain"
          />
          <span className="h-5 w-px bg-gray-300 dark:bg-gray-700 inline-block" />
          <span className="text-sm font-bold bg-gradient-to-r from-osc-blue to-osc-cyan bg-clip-text text-transparent flex items-center gap-1.5 font-sora">
            <Stethoscope size={16} /> Vet Portal
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{vet?.name}</div>
            <div className="text-xs text-gray-500">{vet?.mobile}</div>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("vet");
              window.location.href = "/login";
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/45 text-red-600 rounded-xl transition text-xs font-bold"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* DASHBOARD HERO */}
      <main className="flex-grow p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
        <div>
          <h1 className="text-3xl font-bold font-sora text-osc-slate dark:text-white">Veterinarian Workspace</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Manage your daily slot availability, check scheduled checkups, and review earnings.
          </p>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Appointments</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.totalAppointments}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Activity size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Scheduled</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.scheduled}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Calendar size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Completed</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">{stats.completed}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <Award size={24} />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
            <div>
              <h3 className="text-gray-400 dark:text-gray-500 font-bold text-xs uppercase tracking-wider">Revenue</h3>
              <p className="text-3xl font-bold font-sora text-osc-slate dark:text-white mt-1">₹{stats.totalRevenue.toLocaleString()}</p>
            </div>
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-[16px] text-osc-blue">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        {/* CORE WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="flex flex-col gap-6 h-fit">
            {/* SLOT MANAGER */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4 h-fit">
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                <Clock className="text-osc-blue" size={20} /> Availability Creator
              </h2>
              <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                Set available time slots for booking by choosing a date. Slots are created in Realtime DB.
              </p>

              <div className="space-y-3">
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-osc-blue/20 outline-none"
                />

                <button
                  onClick={createSlots}
                  className="btn-primary w-full flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10"
                >
                  Open Slots for Date
                </button>
              </div>

              {createdSlots && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700 space-y-2">
                  <div className="text-xs font-semibold text-gray-400">Current Slots status for {date}:</div>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.keys(createdSlots).map((time) => (
                      <div
                        key={time}
                        className={`px-3 py-2 text-xs font-bold rounded-xl border text-center ${
                          createdSlots[time]
                            ? "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/20 dark:text-red-400"
                            : "bg-green-50 border-green-200 text-green-600 dark:bg-green-950/20 dark:text-green-400"
                        }`}
                      >
                        {time} ({createdSlots[time] ? "Booked" : "Available"})
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                <div className="text-xs font-semibold text-gray-400 mb-2">Default Active Time Slots:</div>
                <div className="flex flex-wrap gap-1.5">
                  {timeSlots.map((ts) => (
                    <span key={ts} className="px-2.5 py-1 bg-gray-100 dark:bg-gray-900 text-[10px] font-bold rounded-lg text-gray-500">
                      {ts}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* CONSULTANCY FEE MANAGER */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4 h-fit">
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                <CreditCard className="text-osc-blue" size={20} /> Consultation Charges
              </h2>
              <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                Update your per-session consultation fee. This charge will be shown to clients when booking appointments.
              </p>
              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    placeholder="e.g. 500"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm"
                  />
                </div>
                <button
                  onClick={handleUpdateFee}
                  disabled={updatingFee}
                  className="btn-primary w-full flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10"
                >
                  {updatingFee ? (
                    <>
                      <Loader2 className="animate-spin animate-infinite" size={14} /> Updating...
                    </>
                  ) : (
                    "Update Charge"
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* APPOINTMENTS PANEL */}
          <div className="lg:col-span-2 glass-card overflow-hidden flex flex-col border border-white/40 dark:border-gray-700/20">
            <div className="p-6 border-b border-gray-100 dark:border-gray-750">
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                <Video className="text-osc-blue" size={20} /> Client Consultations
              </h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
                    <th className="p-4 font-bold text-gray-500 text-xs">Pet & Owner</th>
                    <th className="p-4 font-bold text-gray-500 text-xs">Date & Time</th>
                    <th className="p-4 font-bold text-gray-500 text-xs">Reason / Mode</th>
                    <th className="p-4 font-bold text-gray-500 text-xs">Payment</th>
                    <th className="p-4 font-bold text-gray-500 text-xs">Status</th>
                    <th className="p-4 font-bold text-gray-500 text-xs text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50/50 dark:hover:bg-gray-700/20">
                      <td className="p-4">
                        <div className="font-semibold text-sm">{a.petName || "Pet Checkup"}</div>
                        <div className="text-xs text-gray-400">{a.ownerName || "Unspecified Owner"} ({a.phone || "—"})</div>
                      </td>
                      <td className="p-4">
                        <div className="text-sm font-semibold">{a.date ? new Date(a.date).toLocaleDateString() : "—"}</div>
                        <div className="text-xs text-gray-400 font-medium flex items-center gap-1 mt-0.5">
                          <Clock size={11} /> {a.time}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-xs font-semibold">{a.reason || "General Checkup"}</div>
                        <div className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold capitalize">{a.type || "Online"}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                          a.paymentStatus === "paid"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-800/40"
                            : a.paymentStatus === "free"
                            ? "bg-purple-50 border-purple-200 text-purple-600 dark:bg-purple-950/20 dark:border-purple-800/40"
                            : "bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:border-amber-800/40"
                        }`}>
                          {a.paymentStatus === "paid"
                            ? `Paid ₹${a.amount || 500}`
                            : a.paymentStatus === "free"
                            ? "Free"
                            : "Pending"}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border capitalize ${
                          a.status === "completed"
                            ? "bg-green-50 border-green-200 text-green-600 dark:bg-green-950/20"
                            : a.status === "cancelled"
                            ? "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/20"
                            : "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/20"
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="p-4 text-right flex justify-end items-center gap-1.5">
                        {a.status === "scheduled" && (
                          <button
                            onClick={() => handleStartCall(a)}
                            className="px-2.5 py-1 text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 transition"
                            title="Start Call Room"
                          >
                            <Video size={12} /> Start Call
                          </button>
                        )}
                        {a.status === "in-progress" && (
                          <button
                            onClick={() => handleStartCall(a)}
                            className="px-2.5 py-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1 transition dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30"
                            title="Rejoin Active Call Room"
                          >
                            <Video size={12} /> Rejoin
                          </button>
                        )}
                        {a.status === "scheduled" && (
                          <button
                            onClick={() => setRescheduleAppt(a)}
                            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-600 rounded-lg dark:bg-amber-950/20"
                            title="Reschedule Session"
                          >
                            <Clock size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => handleUpdateStatus(a._id, "completed")}
                          className="p-1.5 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg dark:bg-green-950/20"
                          title="Complete Session"
                        >
                          <CheckCircle size={14} />
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(a._id, "cancelled")}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg dark:bg-red-950/20"
                          title="Cancel Session"
                        >
                          <XCircle size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500">No scheduled sessions found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* FINANCIALS & EARNINGS LEDGER */}
        <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
            <div>
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                <CreditCard className="text-osc-blue" size={20} /> Doctor Earnings & Ledger Balance
              </h2>
              <p className="text-xs text-gray-400 mt-1">Immutable transaction ledger with automated platform commission & disbursements</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Available Balance</span>
                <span className="text-xl font-black text-green-600 dark:text-green-400">
                  ₹{(ledgerSummary.availableBalance || 0).toLocaleString()}
                </span>
              </div>
              <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Hold Queue</span>
                <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                  ₹{(ledgerSummary.pendingHold || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  <th className="pb-3">Entry / Type</th>
                  <th className="pb-3">Gross Amount</th>
                  <th className="pb-3">Platform Fee</th>
                  <th className="pb-3">Net Credit</th>
                  <th className="pb-3">Balance After</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {ledgerEntries.map((entry: any) => (
                  <tr key={entry._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="py-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                        {entry.type}
                      </p>
                      <p className="text-[10px] text-gray-400 font-mono">{entry.referenceId || "Direct Consultation"}</p>
                    </td>
                    <td className="py-3.5 font-semibold text-gray-600 dark:text-gray-300">
                      ₹{entry.grossAmount?.toLocaleString() || 0}
                    </td>
                    <td className="py-3.5 text-red-500 font-semibold">
                      -₹{entry.platformFee?.toLocaleString() || 0}
                    </td>
                    <td className="py-3.5 font-extrabold text-sm text-green-600 dark:text-green-400">
                      ₹{entry.netAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 font-mono text-gray-600 dark:text-gray-300 font-semibold">
                      ₹{entry.balanceAfter?.toLocaleString()}
                    </td>
                    <td className="py-3.5 text-gray-500 text-[11px]">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        entry.status === "CONFIRMED"
                          ? "bg-green-50 text-green-600 dark:bg-green-950/20"
                          : entry.status === "HOLD"
                          ? "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                          : "bg-blue-50 text-blue-600 dark:bg-blue-950/20"
                      }`}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {ledgerEntries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-400 text-xs font-semibold">
                      No ledger transactions yet. Earnings from completed video consultations will appear here automatically.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>

      {rescheduleAppt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-150 dark:border-gray-700 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-3 border-gray-100 dark:border-gray-700">
              <h3 className="text-lg font-bold font-sora text-gray-900 dark:text-white">Reschedule Appointment</h3>
              <button 
                onClick={() => { setRescheduleAppt(null); setRescheduleDate(""); }}
                className="text-gray-400 hover:text-gray-650 dark:hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Patient Details</span>
                <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">{rescheduleAppt.petName} ({rescheduleAppt.ownerName})</div>
                <div className="text-xs text-gray-500">Current Slot: {new Date(rescheduleAppt.date).toLocaleDateString()} at {rescheduleAppt.time}</div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Select New Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-gray-200/80 dark:border-gray-700 bg-transparent text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Available Slots</label>
                {!rescheduleDate ? (
                  <p className="text-xs text-gray-400 text-center py-4 border border-dashed rounded-xl">Please choose a date first</p>
                ) : hasRescheduleSlots ? (
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {Object.keys(rescheduleSlots).map((time) => (
                      <button
                        key={time}
                        disabled={rescheduleSlots[time] || isRescheduleSlotPassed(time)}
                        onClick={() => handleReschedule(time)}
                        className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                          rescheduleSlots[time] || isRescheduleSlotPassed(time)
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800/40 dark:border-gray-850"
                            : "bg-blue-50 border-blue-200 hover:bg-blue-600 hover:text-white text-blue-600 hover:scale-[1.02] dark:bg-blue-950/20"
                        }`}
                      >
                        {time} {rescheduleSlots[time] ? "(Booked)" : isRescheduleSlotPassed(time) ? "(Passed)" : ""}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 border border-dashed rounded-xl text-center text-gray-400">
                    <p className="text-xs font-bold">No slots opened</p>
                    <p className="text-[10px]">No availability slots opened by you for this date.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default VetDashboard;
