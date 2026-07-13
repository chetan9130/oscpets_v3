import { useRef, useEffect } from 'react';
import { Bot, BookAudio, HeartHandshake, PawPrint, ShoppingCart, Stethoscope } from 'lucide-react';
import { Button } from './ui/button';
import { Link } from 'react-router-dom';

const Features = () => {

  const sectionRef = useRef<HTMLDivElement>(null);
  const featureRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.1,
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-fade-in');
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    featureRefs.current.forEach((ref) => {
      if (ref) {
        observer.observe(ref);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const features = [
    {
      icon: <Bot className="w-8 h-8" />,
      title: "AI Pet Assistant",
      description: "Get instant answers to your pet care questions.",
      number: "1️⃣",
      link: "/chat"
    },
   
    {
      icon: <ShoppingCart className="w-8 h-8" />,
      title: "Pet Products",
      description: "A diverse range of accessories for online purchase.",
      number: "2️⃣",
      link: "/store"
    },
    {
      icon: <HeartHandshake className="w-8 h-8" />,
      title: "Pet Adoption & Marketplace",
      description: "Adopt, buy, or sell pets responsibly and easily.",
      number: "3️⃣",
      link: "/adoption-marketplace"
    },
    {
      icon: <PawPrint className="w-8 h-8" />,
      title: "Breeding Matchmaking",
      description: "Tinder for pets! Find breeding matches easily.",
      number: "4️⃣",
      link: "/breeding-match"
    },
    {
      icon: <Stethoscope className="w-8 h-8" />,
      title: "Vets",
      description: "Book appointments with professional veterinarians.",
      number: "5️⃣",
      link: "/vets"
    }
  ];

  return (
    <section id="features" className="section-padding bg-transparent">
      <div className="container-custom">
        {/* Section Header */}
        <div ref={sectionRef} className="text-center mb-16 animated-element space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50/80 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-xs font-bold text-blue-600 dark:text-blue-400 mb-2">
            Features
          </div>
          <h2 className="heading-lg">Why OSCPETS?</h2>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto font-medium">
            We're building the ultimate tech-powered platform for pet parents in India, simplifying pet care 
            by combining innovative technology with trusted products and services.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-12">
          {features.map((feature, index) => (
            <Link
              key={index}
              to={feature.link}
              ref={(el) => (featureRefs.current[index] = el)}
              className="feature-card animated-element border border-white/40 dark:border-gray-700/20 hover:scale-[1.03] transition-all duration-300"
              style={{ animationDelay: `${0.2 + index * 0.1}s` }}
            >
              <div className="absolute top-4 right-4 text-xs font-bold opacity-40">{feature.number}</div>
              <div className="feature-icon-container bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 text-blue-600 dark:text-blue-400">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold font-sora mb-2">{feature.title}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{feature.description}</p>
            </Link>
          ))}
        </div>

        {/* Follow OSCPETS Button */}
        <div
          className="text-center mt-8 mb-6 animated-element"
          ref={(el) => (featureRefs.current[features.length] = el)}
          style={{ animationDelay: `${0.2 + features.length * 0.1}s` }}
        >
          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLSfvJgfxXnMjH989BrdP_4Hcbn6Af1yO152U5yPQZnFACDc57g/viewform?usp=dialog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block"
          >
            <button className="btn-primary flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform shadow-lg shadow-blue-500/10 text-base py-4 px-8">
              <BookAudio className="w-5 h-5" /> Follow OSCPETS Now - Get Free Pet Care Ebooks
            </button>
          </a>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-4 font-medium">
            Fill the form to receive updates when we launch and get free pet care ebooks!
          </p>
        </div>
      </div>
    </section>
  );
};

export default Features;
