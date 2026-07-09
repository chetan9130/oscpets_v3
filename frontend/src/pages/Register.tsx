import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import { motion } from "framer-motion";

const Register: React.FC = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (email: string) =>
    /\S+@\S+\.\S+/.test(email);

  const validatePhone = (phone: string) =>
    /^[6-9]\d{9}$/.test(phone); // Indian mobile validation

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!firstName || !lastName || !email || !phone || !password) {
      setError("All fields are required.");
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!validatePhone(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post("/register", {
        firstName,
        lastName,
        email,
        phone,
        password,
      });

      if (res.data?.success) {
        setSuccess("Registration successful! Redirecting to login...");
        setFirstName("");
        setLastName("");
        setEmail("");
        setPhone("");
        setPassword("");

        setTimeout(() => {
          window.location.href = "/login";
        }, 1000);
      } else {
        setError(res.data?.error || "Registration failed.");
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-white via-blue-50/30 to-sky-100/20 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 px-4 font-sans">
      <Helmet>
        <title>Create Account | Register | OSCPETS</title>
      </Helmet>
      <motion.div
        className="w-full max-w-lg"
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <motion.div
          className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-[24px] shadow-[0_12px_40px_0_rgba(59,130,246,0.04)] border border-white/40 dark:border-gray-700/30 px-8 py-10"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          {/* Logo */}
          <div className="flex justify-center mb-4">
            <img
              src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png"
              alt="OSCPETS Logo"
              className="h-10 md:h-12"
            />
          </div>

          <h2 className="text-3xl font-bold font-sora text-center text-osc-slate dark:text-white mb-2">
            Create an Account
          </h2>

          <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6 font-medium">
            Start your journey with OSCPETS today 🐶🐱
          </p>

          {error && (
            <div className="mb-4 text-center text-sm text-red-600 font-bold p-3 bg-red-50 dark:bg-red-950/20 rounded-[12px] border border-red-100 dark:border-red-900/10">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 text-center text-sm text-green-600 font-bold p-3 bg-green-50 dark:bg-green-950/20 rounded-[12px] border border-green-100 dark:border-green-900/10">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-4">
              <input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                required
              />
              <input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                required
              />
            </div>

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
              required
            />

            <input
              type="tel"
              placeholder="Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              maxLength={10}
              className="w-full px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
              required
            />

            <motion.button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-[16px] bg-gradient-to-r from-osc-blue to-osc-cyan hover:opacity-95 text-white font-bold disabled:opacity-50 shadow-md shadow-blue-500/10 hover:shadow-lg hover:shadow-blue-500/15 transition-all duration-300"
              whileTap={{ scale: 0.97 }}
              whileHover={{ scale: 1.01 }}
            >
              {loading ? "Registering..." : "Sign Up"}
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
            Already have an account?{" "}
            <a
              href="/login"
              className="text-osc-blue dark:text-blue-400 font-bold hover:underline"
            >
              Login here
            </a>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Register;
