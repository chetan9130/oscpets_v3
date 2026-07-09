
import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Features from '@/components/Features';
import HowItWorks from '@/components/HowItWorks';
import Testimonials from '@/components/Testimonials';
import Countdown from '@/components/Countdown';
import FAQ from '@/components/FAQ';
import Footer from '@/components/Footer';
import ChatButton from '@/components/ChatButton';



const Index = () => {
  // Smooth scroll for anchor links
  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'A' && target.getAttribute('href')?.startsWith('#')) {
        e.preventDefault();
        const hash = target.getAttribute('href');
        if (hash) {
          const element = document.querySelector(hash);
          if (element) {
            window.scrollTo({
              top: element.getBoundingClientRect().top + window.scrollY - 100,
              behavior: 'smooth'
            });
            
            // Update URL without reload
            history.pushState(null, '', hash);
          }
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);
    return () => document.removeEventListener('click', handleAnchorClick);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>OSCPETS - India's First AI-Powered Pet Marketplace</title>
      </Helmet>
      <Header />
      <main className="flex-grow">
        <Hero />
        <Features />
         <Testimonials />
        <HowItWorks />
       
        
        
      </main>
      <Footer />
      <ChatButton />
      
    </div>
  );
};

export default Index;
