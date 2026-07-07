import { useEffect, useState } from "react";
import axios from "axios";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Appointment {
  _id: string;
  petName: string;
  date: string;
  time: string;
  reason: string;
  status: string;
  vetId?: {
    name: string;
  };
  createdAt: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const UserAppointments = () => {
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
    return <p className="p-8">Please login to view appointments</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pt-28 pb-16 px-4 max-w-4xl mx-auto w-full space-y-6">
      <Header />

      <h1 className="text-3xl font-bold">🐶 My Appointments</h1>

      {loading ? (
        <p>Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <p>No appointments found</p>
      ) : (
        appointments.map((a) => (
          <Card key={a._id} className="p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold">
                Appointment #{a._id.slice(-6)}
              </span>
              <Badge className={statusColors[a.status] || ""}>
                {a.status}
              </Badge>
            </div>

            <p><b>Pet Name:</b> {a.petName}</p>
            <p><b>Vet:</b> {a.vetId?.name || "Not Assigned"}</p>
            <p><b>Date:</b> {new Date(a.date).toLocaleDateString()}</p>
            <p><b>Time:</b> {a.time}</p>
            <p><b>Reason:</b> {a.reason}</p>

            <div className="text-sm text-gray-500">
              Booked on: {new Date(a.createdAt).toLocaleString()}
            </div>
          </Card>
        ))
      )}
    </div>
  );
};

export default UserAppointments;
