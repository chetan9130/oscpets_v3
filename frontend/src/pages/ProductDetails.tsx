import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, ArrowLeft, Zap, Package, Star, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { API_URL as API, formatImageUrl } from "@/lib/utils";
interface Review {
  _id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  reviews?: Review[];
}

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  // Review states
  const [user, setUser] = useState<any>(null);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    // Get logged in user details
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse user session", e);
    }
  }, []);

  useEffect(() => {
    axios
      .get(`${API}/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() =>
        toast({
          title: "Product not found",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, [id]);

  const addToCart = () => {
    if (!product) return;

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const exists = cart.find((i: any) => i._id === product._id);

    if (exists) exists.qty += 1;
    else cart.push({ ...product, qty: 1 });

    localStorage.setItem("cart", JSON.stringify(cart));
    toast({ title: "Added to cart 🛒" });
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user?._id) {
      toast({ title: "Please login to write a review", variant: "destructive" });
      return;
    }
    if (!newComment.trim()) {
      toast({ title: "Comment cannot be empty", variant: "destructive" });
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await axios.post(`${API}/products/${product._id}/reviews`, {
        userId: user._id,
        userName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
        rating: newRating,
        comment: newComment,
      });

      setProduct(res.data);
      setNewComment("");
      setNewRating(5);
      toast({ title: "Review submitted successfully! 🎉" });
    } catch (err: any) {
      toast({
        title: "Failed to submit review",
        description: err.response?.data?.error || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <p className="p-8">Loading...</p>;
  if (!product) return null;

  const reviews = product.reviews || [];
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : "0.0";

  const renderStars = (ratingNum: number, size = 14) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            size={size}
            className={s <= ratingNum ? "text-amber-500 fill-amber-500" : "text-gray-300 dark:text-gray-600"}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-955 pt-28 pb-16 px-4 max-w-5xl mx-auto w-full">
      <Header />
      
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Button>

      <div className="grid md:grid-cols-2 gap-8 mt-2">
        {/* IMAGE */}
        <div className="bg-muted rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
          {product.imageUrl ? (
            <img
              src={formatImageUrl(product.imageUrl, API)}
              className="w-full h-96 object-cover"
              alt={product.name}
            />
          ) : (
            <div className="h-96 flex items-center justify-center bg-gray-100 dark:bg-gray-900">
              <Package className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* DETAILS */}
        <div className="space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <h1 className="text-3xl font-bold font-sora">{product.name}</h1>
              <Badge>{product.category}</Badge>
            </div>

            {totalReviews > 0 && (
              <div className="flex items-center gap-2">
                {renderStars(Math.round(Number(avgRating)), 16)}
                <span className="text-sm font-bold">{avgRating}</span>
                <span className="text-xs text-gray-400">({totalReviews} reviews)</span>
              </div>
            )}

            <p className="text-muted-foreground text-sm leading-relaxed">{product.description}</p>

            <p className="text-3xl font-extrabold text-osc-slate dark:text-white">₹{product.price}</p>

            <p className="text-xs text-gray-400 font-semibold">
              Availability: {product.stock > 0 ? (
                <span className="text-green-600 dark:text-green-400 font-bold">In Stock ({product.stock} left)</span>
              ) : (
                <span className="text-red-500 font-bold">Out of Stock</span>
              )}
            </p>
          </div>

          <div className="flex gap-3 pt-6 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" onClick={addToCart} className="flex-1">
              <ShoppingCart className="w-4 h-4 mr-1" />
              Add to Cart
            </Button>

            <Button onClick={() => navigate("/cart")} className="flex-1">
              <Zap className="w-4 h-4 mr-1" />
              Buy Now
            </Button>
          </div>
        </div>
      </div>

      {/* REVIEWS SECTION */}
      <hr className="my-12 border-gray-200 dark:border-gray-800" />

      <div className="space-y-8">
        <h2 className="text-2xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
          <MessageSquare className="text-osc-blue" size={22} /> Customer Reviews ({totalReviews})
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Stats & Review Form */}
          <div className="lg:col-span-4 space-y-6">
            {/* Average Rating Card */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 text-center space-y-3">
              <span className="text-gray-450 dark:text-gray-400 text-xs font-bold uppercase tracking-wider block">Average Rating</span>
              <div className="text-5xl font-extrabold text-osc-slate dark:text-white font-sora">
                {avgRating}
              </div>
              <div className="flex justify-center">
                {renderStars(Math.round(Number(avgRating)), 18)}
              </div>
              <span className="text-xs text-gray-450 dark:text-gray-500 font-semibold block">Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</span>
            </div>

            {/* Write a Review Card */}
            <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
              <h3 className="font-bold text-base text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2">
                Write a Review
              </h3>
              
              {user ? (
                <form onSubmit={handleAddReview} className="space-y-4">
                  {/* Rating Selector */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-gray-450 dark:text-gray-500 uppercase tracking-wider">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setNewRating(s)}
                          className="p-0.5 hover:scale-110 transition-transform focus:outline-none"
                        >
                          <Star
                            size={24}
                            className={s <= newRating ? "text-amber-500 fill-amber-500" : "text-gray-300 dark:text-gray-600"}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Comment Textarea */}
                  <div className="space-y-1.5">
                    <label htmlFor="comment" className="block text-[10px] font-bold text-gray-450 dark:text-gray-500 uppercase tracking-wider">
                      Comments
                    </label>
                    <textarea
                      id="comment"
                      placeholder="What did you think of this product?"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 text-xs font-semibold"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full flex items-center justify-center gap-1.5 text-xs font-bold"
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                </form>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <p className="text-xs text-gray-500">Sign in to share your feedback for this product.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/login")}
                    className="text-xs font-bold"
                  >
                    Login Now
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Reviews list */}
          <div className="lg:col-span-8 space-y-4">
            {reviews.length === 0 ? (
              <div className="glass-card p-12 text-center border border-white/40 dark:border-gray-700/20 text-gray-400 dark:text-gray-500 text-sm">
                <Star size={32} className="mx-auto mb-3 opacity-30" />
                No reviews yet. Be the first to share your thoughts!
              </div>
            ) : (
              <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                {reviews.map((rev) => {
                  const initials = rev.userName
                    ? rev.userName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
                    : "?";
                  return (
                    <div 
                      key={rev._id} 
                      className="glass-card p-5 border border-white/40 dark:border-gray-700/20 flex gap-4 items-start hover:shadow-md transition-shadow"
                    >
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-osc-blue/10 to-osc-cyan/10 border border-osc-blue/10 flex items-center justify-center text-xs font-extrabold text-osc-blue shrink-0">
                        {initials}
                      </div>

                      <div className="space-y-1.5 flex-grow min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span className="font-bold text-sm text-osc-slate dark:text-white truncate">
                            {rev.userName}
                          </span>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">
                            {new Date(rev.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        
                        <div>{renderStars(rev.rating)}</div>
                        
                        <p className="text-xs text-gray-550 dark:text-gray-400 leading-relaxed font-medium mt-1">
                          {rev.comment}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
