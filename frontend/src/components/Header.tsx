import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Menu, X, Search, Heart, ShoppingCart, ChevronDown, Activity, ShoppingBag, Stethoscope, Bell } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { NotificationBell } from "./NotificationBell";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<{ _id?: string; firstName: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  // Load user
  useEffect(() => {
    try {
      const stored = localStorage.getItem("osc_user") || localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
    }
  }, []);

  // Sync cart count
  const updateCartCount = () => {
    try {
      const saved = localStorage.getItem("cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const count = parsed.reduce((sum, item) => sum + (item.qty || 1), 0);
          setCartCount(count);
        }
      } else {
        setCartCount(0);
      }
    } catch (e) {
      setCartCount(0);
    }
  };

  useEffect(() => {
    updateCartCount();
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cartUpdated", updateCartCount);
    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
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

  // Close services dropdown on click outside
  useEffect(() => {
    const handleClose = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".services-dropdown-container")) {
        setServicesOpen(false);
      }
    };
    document.addEventListener("click", handleClose);
    return () => document.removeEventListener("click", handleClose);
  }, []);

  // Determine bottom offset based on scroll state
  const underlineClass = isScrolled ? "bottom-[-16px]" : "bottom-[-20px]";

  const isServiceActive = ["/adoption-marketplace", "/breeding-match", "/store", "/product", "/vets", "/vetbooking"].some(path => 
    location.pathname.startsWith(path)
  );

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full bg-white/95 border-b border-gray-100 backdrop-blur-md",
        isScrolled ? "shadow-sm py-2" : "py-4"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 w-full flex items-center justify-between">
        
        {/* Left Side: Brand Logo with Paw Icon */}
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center hover:opacity-90 transition-opacity">
            <img src="/lovable-uploads/oscnew.png" alt="OSCPETS Logo" className="h-10 w-auto object-contain" />
          </Link>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden md:flex items-center space-x-6 lg:space-x-8 text-[15px] font-semibold text-[#334155] relative h-full">
          {/* Services Dropdown */}
          <div 
            className="relative services-dropdown-container h-full flex items-center"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              onClick={() => setServicesOpen(!servicesOpen)}
              className={cn(
                "flex items-center gap-1.5 py-2 hover:text-[#0066FF] transition-colors focus:outline-none relative h-full",
                isServiceActive && "text-[#0066FF] font-bold"
              )}
            >
              Services
              <ChevronDown size={14} className={cn("transition-transform duration-200 ease-in-out", servicesOpen && "rotate-180")} />
              {isServiceActive && (
                <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
              )}
            </button>

            {/* Dropdown Menu */}
            {servicesOpen && (
              <div className="absolute left-0 top-[100%] mt-1 w-64 rounded-2xl bg-white p-2 shadow-xl border border-gray-100 backdrop-blur-md transition-all duration-200 animate-in fade-in-50 slide-in-from-top-3 z-50">
                <Link
                  to="/adoption-marketplace"
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all hover:bg-blue-50/60 hover:text-[#0066FF]",
                    location.pathname === "/adoption-marketplace" ? "bg-blue-50/80 text-[#0066FF] font-bold" : "text-gray-700 font-semibold"
                  )}
                  onClick={() => setServicesOpen(false)}
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Heart size={16} />
                  </div>
                  <div>
                    <span className="block text-sm">Adoption Marketplace</span>
                    <span className="block text-[10px] text-gray-400 font-medium">Find or rehome a pet</span>
                  </div>
                </Link>

                <Link
                  to="/breeding-match"
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all hover:bg-purple-50/60 hover:text-purple-600",
                    (location.pathname === "/breeding-match" || location.pathname === "/createpetprofile") ? "bg-purple-50/80 text-purple-600 font-bold" : "text-gray-700 font-semibold"
                  )}
                  onClick={() => setServicesOpen(false)}
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-650 flex items-center justify-center shrink-0">
                    <Activity size={16} />
                  </div>
                  <div>
                    <span className="block text-sm">Breeding Match</span>
                    <span className="block text-[10px] text-gray-400 font-medium">Find a perfect mate</span>
                  </div>
                </Link>

                <Link
                  to="/store"
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all hover:bg-emerald-50/60 hover:text-emerald-600",
                    location.pathname === "/store" ? "bg-emerald-50/80 text-emerald-600 font-bold" : "text-gray-700 font-semibold"
                  )}
                  onClick={() => setServicesOpen(false)}
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <ShoppingBag size={16} />
                  </div>
                  <div>
                    <span className="block text-sm">Products Store</span>
                    <span className="block text-[10px] text-gray-400 font-medium">Shop quality pet supplies</span>
                  </div>
                </Link>

                <Link
                  to="/vets"
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all hover:bg-rose-50/60 hover:text-rose-600",
                    (location.pathname === "/vets" || location.pathname.startsWith("/vetbooking")) ? "bg-rose-50/80 text-rose-600 font-bold" : "text-gray-700 font-semibold"
                  )}
                  onClick={() => setServicesOpen(false)}
                >
                  <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <Stethoscope size={16} />
                  </div>
                  <div>
                    <span className="block text-sm">Veterinarians</span>
                    <span className="block text-[10px] text-gray-400 font-medium">Book medical consultations</span>
                  </div>
                </Link>
              </div>
            )}
          </div>

          <Link 
            to="/my-appointments" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/my-appointments" && "text-[#0066FF] font-bold")}
          >
            Appointments
            {location.pathname === "/my-appointments" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>

          <Link 
            to="/myorders" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/myorders" && "text-[#0066FF] font-bold")}
          >
            Orders
            {location.pathname === "/myorders" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>

          <Link 
            to="/chat" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/chat" && "text-[#0066FF] font-bold")}
          >
            AI Assistant
            {location.pathname === "/chat" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>

          <Link 
            to="/contact" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/contact" && "text-[#0066FF] font-bold")}
          >
            Contact
            {location.pathname === "/contact" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>
        </nav>

        {/* Right Side: Action Icons + Login Button */}
        <div className="hidden md:flex items-center space-x-5">
          {/* Search Icon */}
          <button className="text-[#334155] hover:text-[#0066FF] transition-colors focus:outline-none">
            <Search size={20} />
          </button>
          
          {/* Wishlist Icon */}
          <Link to="/userprofile" className="text-[#334155] hover:text-[#0066FF] transition-colors">
            <Heart size={20} />
          </Link>

          {/* Realtime Notification Bell */}
          <NotificationBell />

          {/* Cart Icon with Counter */}
          <Link to="/cart" className="text-[#334155] hover:text-[#0066FF] transition-colors relative">
            <ShoppingCart size={20} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#0066FF] text-white text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-white">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Login / Profile Button */}
          {user ? (
            <div className="flex items-center gap-3 pl-2 border-l border-gray-200">
              <Link
                to="/userprofile"
                className="text-sm font-bold text-gray-700 hover:text-[#0066FF] transition-colors"
              >
                Hi, {user.firstName}
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs font-bold text-red-500 hover:text-red-650 transition-colors uppercase"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="bg-[#0066FF] hover:bg-[#0052CC] text-white font-extrabold text-sm px-6 py-3 rounded-[12px] shadow-sm hover:shadow-md transition-all"
            >
              Login / Sign Up
            </Link>
          )}
        </div>

        {/* Mobile Menu Hamburger Button */}
        <button
          className="md:hidden p-2 text-gray-700 hover:text-[#0066FF] transition-colors focus:outline-none"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile menu overlay */}
        {mobileMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-100 shadow-md py-6 px-6 md:hidden flex flex-col space-y-4">
            {/* Services Dropdown in Mobile */}
            <div className="flex flex-col">
              <button
                onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
                className="w-full flex items-center justify-between text-base font-bold text-gray-800 hover:text-[#0066FF] focus:outline-none"
              >
                <span>Services</span>
                <ChevronDown size={18} className={cn("transition-transform duration-200", mobileServicesOpen && "rotate-180")} />
              </button>
              {mobileServicesOpen && (
                <div className="mt-3 pl-4 flex flex-col space-y-3 border-l-2 border-gray-100">
                  <Link
                    to="/adoption-marketplace"
                    className={cn(
                      "text-sm font-bold flex items-center gap-2 hover:text-[#0066FF] transition-colors",
                      location.pathname === "/adoption-marketplace" ? "text-[#0066FF]" : "text-gray-650"
                    )}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    <Heart size={14} /> Adoption Marketplace
                  </Link>
                  <Link
                    to="/breeding-match"
                    className={cn(
                      "text-sm font-bold flex items-center gap-2 hover:text-[#0066FF] transition-colors",
                      (location.pathname === "/breeding-match" || location.pathname === "/createpetprofile") ? "text-[#0066FF]" : "text-gray-655"
                    )}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    <Activity size={14} /> Breeding Match
                  </Link>
                  <Link
                    to="/store"
                    className={cn(
                      "text-sm font-bold flex items-center gap-2 hover:text-[#0066FF] transition-colors",
                      location.pathname === "/store" ? "text-[#0066FF]" : "text-gray-655"
                    )}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    <ShoppingBag size={14} /> Products Store
                  </Link>
                  <Link
                    to="/vets"
                    className={cn(
                      "text-sm font-bold flex items-center gap-2 hover:text-[#0066FF] transition-colors",
                      (location.pathname === "/vets" || location.pathname.startsWith("/vetbooking")) ? "text-[#0066FF]" : "text-gray-655"
                    )}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    <Stethoscope size={14} /> Veterinarians
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/my-appointments"
              className={cn("text-base font-bold hover:text-[#0066FF]", location.pathname === "/my-appointments" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              Appointments
            </Link>

            <Link
              to="/myorders"
              className={cn("text-base font-bold hover:text-[#0066FF]", location.pathname === "/myorders" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              Orders
            </Link>

            <Link
              to="/chat"
              className={cn("text-base font-bold hover:text-[#0066FF]", location.pathname === "/chat" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              AI Assistant
            </Link>

            <Link
              to="/contact"
              className={cn("text-base font-bold hover:text-[#0066FF]", location.pathname === "/contact" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </Link>

            <Link
              to="/notifications"
              className={cn("text-base font-bold hover:text-[#0066FF] flex items-center justify-between", location.pathname === "/notifications" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="flex items-center gap-2">
                <Bell size={18} /> Notifications
              </span>
            </Link>

            <Link
              to="/cart"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF] flex items-center justify-between"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>Shopping Cart</span>
              {cartCount > 0 && (
                <span className="bg-[#0066FF] text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                  {cartCount} Items
                </span>
              )}
            </Link>

            <div className="h-px bg-gray-100 my-2" />

            {user ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/userprofile"
                  className="text-sm font-bold text-gray-700"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My Profile ({user.firstName})
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="text-xs font-bold text-red-500 uppercase"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-[#0066FF] hover:bg-[#0052CC] text-white text-center font-bold text-sm py-3 rounded-[12px] shadow-sm block"
                onClick={() => setMobileMenuOpen(false)}
              >
                Login / Sign Up
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
