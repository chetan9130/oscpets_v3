import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Header = () => {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<{ _id?: string; firstName: string } | null>(null);

  // Safely get user from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(JSON.parse(stored));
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
        isScrolled ? "translate-y-0" : "translate-y-1"
      )}
    >
      <div
        className={cn(
          "w-full transition-all duration-300 rounded-[8px] px-6 py-3 flex items-center justify-between border shadow-sm backdrop-blur-md",
          "bg-white/90 border-gray-150 text-gray-800",
          "dark:bg-gray-900/90 dark:border-gray-800 dark:text-gray-100"
        )}
      >
        {/* Left Side: Brand Logo Image */}
        <div className="relative z-10">
          <a href="/" className="flex items-center hover:opacity-90 transition-opacity">
            <img
              src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png"
              alt="OSCPETS Logo"
              className="h-10 md:h-12 object-contain dark:brightness-110"
            />
          </a>
        </div>

        {/* Right Side: Clean Nav Links Group (replicates layout of image but matches theme) */}
        <nav className="hidden md:flex items-center space-x-6 lg:space-x-8 font-sans">
          <a
            href="/store"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            Products
          </a>
          <a
            href="/breeding-match"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            Breeding
          </a>
          <a
            href="/vets"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            Vets
          </a>
          <a
            href="/chat"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            AI Assistant
          </a>
          <a
            href="/myorders"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            Orders
          </a>
          <a
            href="/my-appointments"
            className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
          >
            Appointments
          </a>

          {user ? (
            <div className="flex items-center gap-4 border-l border-gray-200 dark:border-gray-800 pl-4">
              <a
                href="/userprofile"
                className="text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
              >
                Profile ({user.firstName})
              </a>
              <button
                onClick={handleLogout}
                className="text-xs font-bold text-red-650 hover:text-red-500 transition-colors tracking-wide uppercase"
              >
                Logout
              </button>
            </div>
          ) : (
            <a
              href="/login"
              className="text-xs font-bold text-gray-750 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 transition-colors tracking-wide uppercase"
            >
              Contact
            </a>
          )}
        </nav>

        {/* Mobile Menu Hamburger Button */}
        <button
          className="md:hidden relative z-50 p-2 text-gray-700 dark:text-gray-200 hover:text-osc-blue transition-colors focus:outline-none"
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Mobile menu overlay */}
        <div
          className={cn(
            "fixed inset-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl z-40 flex flex-col items-center justify-start space-y-6 transition-transform duration-300 ease-in-out px-6 overflow-y-auto pt-28 pb-12 md:hidden",
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {user && (
            <div className="text-center mb-2">
              <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1">Signed In</span>
              <a
                href="/userprofile"
                className="text-base font-extrabold text-gray-900 dark:text-white hover:underline"
                onClick={toggleMobileMenu}
              >
                {user.firstName}
              </a>
            </div>
          )}

          <a
            href="/store"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            Work (Store)
          </a>
          <a
            href="/breeding-match"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            Breeding
          </a>
          <a
            href="/vets"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            Vets
          </a>
          <a
            href="/chat"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            AI Assistant
          </a>
          <a
            href="/myorders"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            Orders
          </a>
          <a
            href="/my-appointments"
            className="text-lg font-bold tracking-tight text-gray-800 dark:text-gray-200 hover:text-osc-blue"
            onClick={toggleMobileMenu}
          >
            Appointments
          </a>

          <div className="w-full max-w-[200px] h-px bg-gray-200 dark:bg-gray-800 my-2" />

          {user ? (
            <button
              onClick={() => {
                toggleMobileMenu();
                handleLogout();
              }}
              className="w-full max-w-[200px] py-2.5 rounded border border-red-500/25 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 text-xs font-bold transition-all"
            >
              Logout Account
            </button>
          ) : (
            <a
              href="/login"
              className="w-full max-w-[200px] py-2.5 rounded bg-gray-900 text-white dark:bg-white dark:text-gray-950 text-center text-xs font-bold transition-all"
              onClick={toggleMobileMenu}
            >
              Contact (Login)
            </a>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
