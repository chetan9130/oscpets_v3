import { useEffect, useRef, useState } from "react";
import { Smartphone, Instagram } from "lucide-react";

const Hero = () => {
  const heroRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  // Text animation keywords
  const keywords = ["Buy 🛍️", "Sell 📦", "Adopt 🐶"];
  const finalName = "OSCPETS";

  const [index, setIndex] = useState(0);
  const [showFinal, setShowFinal] = useState(false);

  // Hero images (fade slider)
  const images = [
    "/lovable-uploads/dog2.png",
    "/lovable-uploads/vets.jpg",
    "/lovable-uploads/vendors.jpg",
  ];
  const [imageIndex, setImageIndex] = useState(0);

  /* ---------------- HERO TEXT + PARALLAX ---------------- */
  useEffect(() => {
    const animateHero = () => {
      if (textRef.current) {
        textRef.current.classList.add("animate-fade-in");
        textRef.current.style.animationDelay = "0.2s";
      }

      if (imageRef.current) {
        imageRef.current.classList.add("animate-fade-in-right");
        imageRef.current.style.animationDelay = "0.4s";
      }

      if (ctaRef.current) {
        ctaRef.current.classList.add("animate-fade-in");
        ctaRef.current.style.animationDelay = "0.6s";
      }

      const timer = setInterval(() => {
        setIndex((prev) => {
          if (prev < keywords.length - 1) return prev + 1;
          setShowFinal(true);
          clearInterval(timer);
          return prev;
        });
      }, 1500);

      return () => clearInterval(timer);
    };

    const handleScroll = () => {
      const scrollY = window.scrollY;
      if (textRef.current) {
        textRef.current.style.transform = `translateY(${scrollY * 0.1}px)`;
      }
      if (imageRef.current) {
        imageRef.current.style.transform = `translateY(${scrollY * 0.05}px)`;
      }
    };

    animateHero();
    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ---------------- IMAGE FADE SLIDER ---------------- */
  useEffect(() => {
    const imageTimer = setInterval(() => {
      setImageIndex((prev) => (prev + 1) % images.length);
    }, 3000);

    return () => clearInterval(imageTimer);
  }, []);

  return (
    <div
      ref={heroRef}
      className="relative min-h-screen flex items-center pt-24 md:pt-32 pb-16 overflow-hidden"
    >
      {/* SaaS Background Gradients & Decorative Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10">
        <div className="absolute top-[10%] right-[10%] w-[35rem] h-[35rem] rounded-full bg-blue-100/50 dark:bg-blue-900/10 blur-3xl opacity-60" />
        <div className="absolute bottom-[10%] left-[5%] w-[40rem] h-[40rem] rounded-full bg-cyan-50/40 dark:bg-cyan-950/10 blur-3xl opacity-50" />
      </div>

      <div className="container-custom grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
        {/* ---------------- TEXT ---------------- */}
        <div ref={textRef} className="animated-element order-2 md:order-1 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50/80 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-xs font-bold text-blue-600 dark:text-blue-400">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            Pet Care Simplified
          </div>

          <h1 className="heading-xl leading-tight">
            Your One-Stop Tech-Enabled Pet Marketplace in India – Shop, Care &
            Connect! 🐾
          </h1>

          <p className="text-lg md:text-xl text-gray-500 dark:text-gray-400 leading-relaxed font-medium">
            Find the best pet products, get expert pet care advice, and connect
            with trusted vendors – all in one tech-driven platform!
          </p>

          {/* CTA Buttons */}
          <div
            ref={ctaRef}
            className="animated-element flex flex-col sm:flex-row gap-4 pt-2"
          >
            <a
              href="https://chat.whatsapp.com/invite-link"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform"
            >
              <Smartphone size={18} />
              Join Our Pet Parent Community
            </a>

            <a
              href="https://instagram.com/oscpets"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform"
            >
              <Instagram size={18} />
              Follow Us on Instagram
            </a>
          </div>
        </div>

        {/* ---------------- IMAGE SLIDER (Frosted Frame) ---------------- */}
        <div
          ref={imageRef}
          className="animated-element order-1 md:order-2 flex justify-center"
        >
          <div className="relative p-4 md:p-6 bg-white/40 dark:bg-gray-800/40 backdrop-blur-xl border border-white/40 dark:border-gray-700/20 rounded-[32px] shadow-2xl shadow-blue-500/5">
            {/* Absolute decorative circle behind */}
            <div className="w-72 h-72 md:w-80 md:h-80 bg-gradient-to-tr from-blue-300/30 to-cyan-300/20 rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 blur-xl" />

            {/* Fade Images Container */}
            <div className="relative w-72 h-72 sm:w-80 sm:h-80 md:w-96 md:h-96 overflow-hidden rounded-[24px]">
              {images.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt="OSCPETS Pets"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out
                    ${i === imageIndex ? "opacity-100 scale-100" : "opacity-0 scale-95"}
                  `}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
