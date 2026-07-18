import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Menu, X, Search, Heart, ShoppingCart } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<{ _id?: string; firstName: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);

  // Load user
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

  // Determine bottom offset based on scroll state
  const underlineClass = isScrolled ? "bottom-[-16px]" : "bottom-[-20px]";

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
          <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
            <svg className="w-8 h-8 text-[#0066FF] fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              {/* Main pad */}
              <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
              {/* Four toes */}
              <circle cx="7.5" cy="11.5" r="2" />
              <circle cx="10.5" cy="8.5" r="2" />
              <circle cx="13.5" cy="8.5" r="2" />
              <circle cx="16.5" cy="11.5" r="2" />
            </svg>
            <span className="font-black text-2xl tracking-tight text-[#002244] font-sans">
              OSCPETS
            </span>
          </Link>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden md:flex items-center space-x-6 lg:space-x-8 text-[15px] font-semibold text-[#334155] relative h-full">
          <Link 
            to="/store" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/store" && "text-[#0066FF] font-bold")}
          >
            Products
            {location.pathname === "/store" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>
          <Link 
            to="/adoption-marketplace" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/adoption-marketplace" && "text-[#0066FF] font-bold")}
          >
            Adoption & Sale
            {location.pathname === "/adoption-marketplace" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>
          <Link 
            to="/breeding-match" 
            className={cn(
              "relative py-2 hover:text-[#0066FF] transition-colors", 
              (location.pathname === "/breeding-match" || location.pathname === "/createpetprofile") && "text-[#0066FF] font-bold"
            )}
          >
            Breeding
            {(location.pathname === "/breeding-match" || location.pathname === "/createpetprofile") && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>
          <Link 
            to="/vets" 
            className={cn(
              "relative py-2 hover:text-[#0066FF] transition-colors", 
              (location.pathname === "/vets" || location.pathname.startsWith("/vetbooking")) && "text-[#0066FF] font-bold"
            )}
          >
            Vets
            {(location.pathname === "/vets" || location.pathname.startsWith("/vetbooking")) && (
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
            to="/myorders" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors", location.pathname === "/myorders" && "text-[#0066FF] font-bold")}
          >
            Orders
            {location.pathname === "/myorders" && (
              <span className={cn("absolute left-0 right-0 h-[3px] bg-[#0066FF] rounded-full transition-all duration-300", underlineClass)} />
            )}
          </Link>
          <Link 
            to="/my-appointments" 
            className={cn("relative py-2 hover:text-[#0066FF] transition-colors text-nowrap", location.pathname === "/my-appointments" && "text-[#0066FF] font-bold")}
          >
            Appointments
            {location.pathname === "/my-appointments" && (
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
            <Link
              to="/store"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Products
            </Link>
            <Link
              to="/adoption-marketplace"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Adoption & Sale
            </Link>
            <Link
              to="/breeding-match"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Breeding
            </Link>
            <Link
              to="/vets"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Vets
            </Link>
            <Link
              to="/chat"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              AI Assistant
            </Link>
            <Link
              to="/myorders"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Orders
            </Link>
            <Link
              to="/my-appointments"
              className="text-base font-bold text-gray-800 hover:text-[#0066FF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Appointments
            </Link>
            <Link
              to="/contact"
              className={cn("text-base font-bold hover:text-[#0066FF]", location.pathname === "/contact" ? "text-[#0066FF]" : "text-gray-800")}
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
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
