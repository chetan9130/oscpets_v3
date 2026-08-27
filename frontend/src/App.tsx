import { useState, useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ChatbotPage from "./pages/ChatbotPage";
import GroomingVet from "./pages/vet/GroomingVet";
import PetStore from "./pages/PetStore";
import AdoptionMarketplace from "./pages/AdoptionMarketplace";
import BreedingMatch from './pages/BreedingMatch';
import Vets from "./pages/vet/Vets";
import Login from './pages/Login';
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyResetOTP from "./pages/VerifyResetOTP";
import ResetPassword from "./pages/ResetPassword";
import Unauthorized from "./pages/Unauthorized";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAddVet from "./pages/vet/AdminAddVet";
import AddSeller from "./pages/vendor/AddSeller";
import AddAgent from "./pages/agent/AddAgent";
import AddDelivery from "./pages/delivery/AddDelivery";
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import ProductDetails from './pages/ProductDetails';
import UserProfile from './pages/UserProfile';
import CreatePetProfile from './pages/CreatePetProfile';
import MyAppointments from "@/pages/MyAppointments";
import AgentDashboard from "./pages/agent/AgentDashboard";
import DeliveryDashboard from "./pages/delivery/DeliveryDashboard";
import VendorDashboard from "./pages/vendor/VendorDashboard";
import VetDashboard from "./pages/vet/VetDashboard";
import VetBooking from "./pages/vet/VetBooking";
import VideoConsultation from "./pages/vet/VideoConsultation";
import Contact from "./pages/Contact";
import NotificationsPage from "./pages/NotificationsPage";

const App = () => {
  const [queryClient] = useState(() => new QueryClient());
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <div className="flex flex-col min-h-screen w-full overflow-x-hidden bg-white dark:bg-gray-900 text-black dark:text-white">
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                {/* Public & Customer Routes */}
                <Route path="/" element={<Index />} />
                <Route path="/chat" element={<ChatbotPage />} />
                <Route path="/grooming-vet" element={<GroomingVet />} />
                <Route path="/store" element={<PetStore />} />
                <Route path="/adoption-marketplace" element={<AdoptionMarketplace />} />
                <Route path="/breeding-match" element={<BreedingMatch />} />
                <Route path="/vets" element={<Vets />} />
                <Route path="/book/:vetId" element={<Vets />} />
                <Route path="/vetbooking/:vetId" element={<VetBooking />} />
                <Route path="/product/:id" element={<ProductDetails />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/myorders" element={<MyOrders />} />
                <Route path="/my-appointments" element={<MyAppointments />} />
                <Route path="/createpetprofile" element={<CreatePetProfile />} />
                <Route path="/userprofile" element={<UserProfile />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/video-consultation/:appointmentId" element={<VideoConsultation />} />

                {/* Auth & Verification Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/verify-reset-otp" element={<VerifyResetOTP />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                {/* Portals & Dashboards */}
                <Route path="/adminlogin" element={<AdminLogin />} />
                <Route path="/admindashboard" element={<AdminDashboard />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/agent/dashboard" element={<AgentDashboard />} />
                <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
                <Route path="/vendor/dashboard" element={<VendorDashboard />} />
                <Route path="/vet/dashboard" element={<VetDashboard />} />

                {/* Administrative Onboarding Tools */}
                <Route path="/addagent" element={<AddAgent />} />
                <Route path="/adddelivery" element={<AddDelivery />} />
                <Route path="/addvet" element={<AdminAddVet />} />
                <Route path="/admin/add-vet" element={<AdminAddVet />} />
                <Route path="/addseller" element={<AddSeller />} />
                <Route path="/addvendor" element={<AddSeller />} />
                <Route path="/admin/add-vendor" element={<AddSeller />} />

                {/* 404 Catch-All */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </div>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
