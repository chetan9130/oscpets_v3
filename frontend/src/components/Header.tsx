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
            className="text-sm font-medium text-gray-700 hover:text-osc-blue transition-colors"
          >
            My Orders
          </a>
           {/* <a
            href="/my-appointments"
            className="text-sm font-medium text-gray-700 hover:text-osc-blue transition-colors"
          >
            My Appointments
          </a> */}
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
          className="md:hidden relative z-10 p-2"
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Menu */}
        <div
          className={cn(
            "fixed inset-0 bg-white z-40 flex flex-col items-center justify-center space-y-8 transition-transform duration-300 ease-in-out",
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <a
            href="#features"
            className="text-xl font-medium"
            onClick={toggleMobileMenu}
          >
            Why OSCPETS?
          </a>
          <a
            href="#how-it-works"
            className="text-xl font-medium"
            onClick={toggleMobileMenu}
          >
            How It Works
          </a>
          <a
            href="#testimonials"
            className="text-xl font-medium"
            onClick={toggleMobileMenu}
          >
            Testimonials
          </a>
          <a
            href="#faq"
            className="text-xl font-medium"
            onClick={toggleMobileMenu}
          >
            FAQ
          </a>
          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLSfvJgfxXnMjH989BrdP_4Hcbn6Af1yO152U5yPQZnFACDc57g/viewform?usp=dialog"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary mt-6"
            onClick={toggleMobileMenu}
          >
            Join Community
          </a>
        </div>
      </div>
    </header>
  );
};

export default Header;
