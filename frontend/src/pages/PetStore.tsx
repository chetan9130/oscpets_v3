import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "axios";
import { ShoppingCart, Package, Zap, Search, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL as API, formatImageUrl } from "@/lib/utils";

interface Product {
  _id: string;
  vendorId: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  qty?: number;
}

const PetStore = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter and Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const categories = ["All", "Food", "Toys", "Accessories", "Health", "Grooming"];

  /* ================= CART STORAGE ================= */
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  /* ================= FETCH PRODUCTS ================= */
  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API}/products`)
      .then((res) => setProducts(res.data))
      .catch(() =>
        toast({
          title: "Failed to load products",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, []);

  /* ================= ADD TO CART ================= */
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }

    const exists = cart.find((item) => item._id === product._id);

    if (exists) {
      setCart(
        cart.map((item) =>
          item._id === product._id
            ? { ...item, qty: (item.qty || 1) + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }

    toast({ title: "Added to cart 🛒" });
  };

  /* ================= BUY NOW ================= */
  const buyNow = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }

    localStorage.setItem("cart", JSON.stringify([{ ...product, qty: 1 }]));
    navigate("/cart");
  };

  /* ================= FILTER LOGIC ================= */
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        selectedCategory === "All" ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      return 0; // default
    });

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>Pet Store | Buy Premium Food & Accessories | OSCPETS</title>
      </Helmet>
      <Header />

      {/* Decorative Blur Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[10%] left-[5%] w-[25rem] h-[25rem] rounded-full bg-blue-100/30 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute top-[30%] right-[10%] w-[30rem] h-[30rem] rounded-full bg-cyan-50/20 dark:bg-cyan-955/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full space-y-8">
        
        {/* HERO SECTION */}
        {/* <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/80 dark:bg-blue-950/30 border border-blue-150/40 dark:border-blue-900/30 text-xs font-bold text-osc-blue">
            🐾 Premium Marketplace
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold font-sora text-osc-slate dark:text-white leading-tight">
            Premium Pet Provisions
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm md:text-base font-medium">
            Explore nutritionist-approved food, interactive play-toys, dynamic accessories, and essential wellness care for your beloved companions.
          </p>
        </div> */}

        {/* SEARCH AND FILTER BAR */}
        <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search */}
          <div className="relative flex-grow max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search products by title, keyword, or benefits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 text-sm font-semibold"
            />
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-9 pr-4 py-3 rounded-2xl border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-osc-blue/20 outline-none text-xs font-bold cursor-pointer"
              >
                <option value="default">Sort by: Default</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <Button
              variant="outline"
              onClick={() => navigate("/cart")}
              className="py-6 px-5 border border-gray-200/80 dark:border-gray-750 bg-white dark:bg-gray-905 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-2xl text-xs font-bold flex items-center gap-2"
            >
              <ShoppingCart className="w-4 h-4 text-osc-blue" />
              Cart ({cart.reduce((sum, i) => sum + (i.qty || 1), 0)})
            </Button>
          </div>
        </div>

        {/* CATEGORY SWITCHER PILLS */}
        <div className="flex flex-wrap gap-2 justify-center md:justify-start overflow-x-auto pb-1">
          {categories.map((cat) => {
            const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-300 hover:scale-[1.03] ${
                  isActive
                    ? "bg-gradient-to-tr from-osc-blue to-osc-cyan text-white shadow-lg shadow-blue-500/10"
                    : "bg-white/50 dark:bg-gray-850 text-gray-500 hover:text-osc-blue border border-gray-100/50 dark:border-gray-800"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* PRODUCTS CATALOG GRID */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-gray-850 rounded-[28px] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col justify-between p-5 space-y-4 animate-pulse"
              >
                <div className="h-48 bg-gray-100 dark:bg-gray-900 rounded-2xl w-full" />
                <div className="space-y-2">
                  <div className="h-4 bg-gray-250 dark:bg-gray-800 rounded w-2/3" />
                  <div className="h-3 bg-gray-250 dark:bg-gray-800 rounded w-full" />
                  <div className="h-3 bg-gray-250 dark:bg-gray-800 rounded w-5/6" />
                </div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-6 bg-gray-250 dark:bg-gray-800 rounded w-1/3" />
                  <div className="h-3 bg-gray-250 dark:bg-gray-800 rounded w-1/4" />
                </div>
                <div className="flex gap-2 pt-2">
                  <div className="h-9 bg-gray-250 dark:bg-gray-800 rounded-xl flex-1" />
                  <div className="h-9 bg-gray-250 dark:bg-gray-800 rounded-xl flex-1" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="glass-card p-16 text-center border border-white/40 dark:border-gray-700/20 max-w-lg mx-auto space-y-4">
            <Package className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-osc-slate dark:text-white">No Products Found</h3>
              <p className="text-sm text-gray-500">We couldn't find any products matching your current query. Try adjusting your search query or filters.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product._id}
                onClick={() => navigate(`/product/${product._id}`)}
                className="group bg-white dark:bg-gray-850 rounded-[28px] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer relative"
              >
                <div>
                  {/* Category Badge on top of image */}
                  <span className="absolute top-4 left-4 z-10 px-2.5 py-1 text-[9px] font-bold bg-white/90 dark:bg-gray-900/90 text-osc-blue border border-gray-100 dark:border-gray-800 rounded-full uppercase tracking-wider">
                    {product.category}
                  </span>

                  {/* Product Image */}
                  <div className="h-48 bg-gray-50 dark:bg-gray-900 flex items-center justify-center overflow-hidden border-b border-gray-50 dark:border-gray-800/50">
                    {product.imageUrl ? (
                      <img
                        src={formatImageUrl(product.imageUrl, API)}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-550 ease-out"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-gray-300 dark:text-gray-700" />
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-2">
                    <h3 className="font-extrabold text-gray-900 dark:text-white text-base font-sora line-clamp-1 group-hover:text-osc-blue transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 text-xs line-clamp-2 leading-relaxed font-medium">
                      {product.description || "No description provided."}
                    </p>
                  </div>
                </div>

                {/* Footer Content */}
                <div className="p-5 pt-0 space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xl font-black text-osc-slate dark:text-white font-sora">
                      ₹{product.price.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-gray-400 font-bold">
                      {product.stock > 0 ? (
                        <span className="text-green-600 dark:text-green-400">In Stock ({product.stock})</span>
                      ) : (
                        <span className="text-red-500 font-bold">Out of Stock</span>
                      )}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      disabled={product.stock <= 0}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200/80 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <ShoppingCart size={13} className="text-osc-blue" /> Add
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        buyNow(product);
                      }}
                      disabled={product.stock <= 0}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-tr from-osc-blue to-osc-cyan text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md shadow-blue-500/10"
                    >
                      <Zap size={13} /> Buy
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default PetStore;
