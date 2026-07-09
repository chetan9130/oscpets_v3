import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<{ _id?: string; firstName: string } | null>(null);
  const [hasPets, setHasPets] = useState(false);

  // Safely get user from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        const parsedUser = JSON.parse(stored);
        setUser(parsedUser);
        
        // Check if user has registered pets
        if (parsedUser._id) {
          const API = import.meta.env.VITE_API_URL || "http://localhost:3001";
          fetch(`${API}/pets/owner/${parsedUser._id}`)
            .then(res => res.json())
            .then(pets => {
              if (Array.isArray(pets) && pets.length > 0) {
                setHasPets(true);
              }
            })
            .catch(err => console.error("Error fetching user pets in Header:", err));
        }
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  return (
    <header
      className={cn(
        "fixed top-4 left-0 right-0 z-50 transition-all duration-300 max-w-7xl mx-auto px-4 md:px-8 w-full",
        isScrolled ? "translate-y-0" : "translate-y-2"
      )}
    >
      <div
        className={cn(
          "w-full transition-all duration-300 rounded-[24px] px-6 py-3.5 md:px-8 flex items-center justify-between",
          isScrolled
            ? "bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/30 dark:border-gray-700/20 shadow-lg shadow-blue-500/5"
            : "bg-white/40 dark:bg-gray-800/40 backdrop-blur-md border border-white/20 dark:border-gray-700/10 shadow-sm"
        )}
      >
        {/* Logo */}
        <div className="relative z-10">
          <a href="/" className="flex items-center">
            <img
              src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png"
              alt="OSCPETS Logo"
              className="h-10 md:h-12"
            />
          </a>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-8">
          <a
            href="/store"
            className="text-sm font-medium text-gray-700 hover:text-osc-blue transition-colors"
          >
            Products
          </a>
          <a
            href="/vets"
            className="text-sm font-medium text-gray-700 hover:text-osc-blue transition-colors"
          >
            Vets
          </a>
          <a
            href="/chat"
            className="text-sm font-medium text-gray-700 hover:text-osc-blue transition-colors"
          >
            AI Assistant
          </a>

          <a
            href="/myorders"
            className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors"
          >
            My Orders
          </a>
          <a
            href="/my-appointments"
            className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors"
          >
            My Appointments
          </a>
          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLSfvJgfxXnMjH989BrdP_4Hcbn6Af1yO152U5yPQZnFACDc57g/viewform?usp=dialog"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            Join Community
          </a>
          {hasPets ? (
            <button
              className="btn-secondary"
              onClick={() => (window.location.href = "/createpetprofile")}
            >
              My Pets
            </button>
          ) : (
            <button
              className="btn-primary"
              onClick={() => (window.location.href = "/createpetprofile")}
            >
              Create Pet Profile
            </button>
          )}
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-gray-700">
                <a href="/userprofile">
                  Welcome, {user.firstName}!
                </a>
              </span>

            </div>
          ) : (
            <button
              className="btn-primary"
              onClick={() => (window.location.href = "/login")}
            >
              Login
            </button>

          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden relative z-50 p-2 text-gray-750 dark:text-gray-200 hover:text-osc-blue dark:hover:text-osc-blue transition-colors focus:outline-none"
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Menu */}
        <div
          className={cn(
            "fixed inset-0 bg-white dark:bg-gray-900 z-40 flex flex-col items-center justify-start space-y-5 transition-transform duration-300 ease-in-out px-6 overflow-y-auto pt-28 pb-12 md:hidden",
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {user && (
            <div className="text-center mb-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Signed In As</span>
              <a
                href="/userprofile"
                className="text-base font-extrabold text-osc-blue dark:text-blue-400 hover:underline"
                onClick={toggleMobileMenu}
              >
                Welcome, {user.firstName}!
              </a>
            </div>
          )}

          <a
            href="/store"
            className="text-lg font-bold text-gray-800 dark:text-gray-200 hover:text-osc-blue transition-colors"
            onClick={toggleMobileMenu}
          >
            Products
          </a>
          <a
            href="/vets"
            className="text-lg font-bold text-gray-800 dark:text-gray-200 hover:text-osc-blue transition-colors"
            onClick={toggleMobileMenu}
          >
            Vets
          </a>
          <a
            href="/chat"
            className="text-lg font-bold text-gray-800 dark:text-gray-200 hover:text-osc-blue transition-colors"
            onClick={toggleMobileMenu}
          >
            AI Assistant
          </a>
          <a
            href="/myorders"
            className="text-lg font-bold text-gray-800 dark:text-gray-200 hover:text-osc-blue transition-colors"
            onClick={toggleMobileMenu}
          >
            My Orders
          </a>
          <a
            href="/my-appointments"
            className="text-lg font-bold text-gray-800 dark:text-gray-200 hover:text-osc-blue transition-colors"
            onClick={toggleMobileMenu}
          >
            My Appointments
          </a>

          <div className="w-full max-w-[240px] h-px bg-gray-100 dark:bg-gray-800 my-2" />

          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLSfvJgfxXnMjH989BrdP_4Hcbn6Af1yO152U5yPQZnFACDc57g/viewform?usp=dialog"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full max-w-[240px] text-center text-sm"
            onClick={toggleMobileMenu}
          >
            Join Community
          </a>

          {hasPets ? (
            <button
              className="btn-secondary w-full max-w-[240px] text-sm"
              onClick={() => {
                toggleMobileMenu();
                window.location.href = "/createpetprofile";
              }}
            >
              My Pets
            </button>
          ) : (
            <button
              className="btn-primary w-full max-w-[240px] text-sm"
              onClick={() => {
                toggleMobileMenu();
                window.location.href = "/createpetprofile";
              }}
            >
              Create Pet Profile
            </button>
          )}

          {user ? (
            <button
              onClick={() => {
                toggleMobileMenu();
                handleLogout();
              }}
              className="w-full max-w-[240px] py-2.5 rounded-xl border border-red-200 dark:border-red-900/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 text-sm font-bold transition-all mt-4"
            >
              Logout Account
            </button>
          ) : (
            <button
              className="btn-primary w-full max-w-[240px] text-sm"
              onClick={() => {
                toggleMobileMenu();
                window.location.href = "/login";
              }}
            >
              Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
