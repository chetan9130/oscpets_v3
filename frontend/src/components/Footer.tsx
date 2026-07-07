import { Instagram, Facebook, Linkedin, Mail, MessageSquare } from 'lucide-react';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-gray-50 dark:bg-gray-950/80 border-t border-gray-100 dark:border-gray-800/60 pt-20 pb-10 transition-colors duration-300">
      {/* Decorative Light Blob */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-50 dark:opacity-30">
        <div className="absolute bottom-0 right-[10%] w-[25rem] h-[25rem] rounded-full bg-blue-100/30 dark:bg-blue-900/10 blur-3xl" />
      </div>

      <div className="container-custom relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-10 lg:gap-16 mb-16">
          {/* Brand/About Column */}
          <div className="lg:col-span-5 space-y-6">
            <a href="/" className="inline-block transition-transform duration-200 hover:scale-[1.02]">
              <img 
                src="/lovable-uploads/3927147b-bff0-46d6-b1bb-8df967d67e53.png" 
                alt="OSCPETS Logo" 
                className="h-12 w-auto object-contain dark:brightness-110"
              />
            </a>
            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-sm">
              Your Tech-Driven Pet Marketplace. Bringing cutting-edge technology and heartfelt care together to offer the ultimate experience for modern pet parents.
            </p>
            
            {/* Social Links Panel */}
            <div className="flex items-center space-x-3 pt-2">
              <a 
                href="https://www.instagram.com/oscpets/?utm_source=qr#" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 border border-gray-150 dark:border-gray-700 flex items-center justify-center text-gray-550 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 hover:border-osc-blue dark:hover:border-blue-500/50 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-300"
                aria-label="Instagram"
              >
                <Instagram size={18} />
              </a>
              <a 
                href="https://www.facebook.com/share/1HXDZESENU/?" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 border border-gray-150 dark:border-gray-700 flex items-center justify-center text-gray-550 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 hover:border-osc-blue dark:hover:border-blue-500/50 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-300"
                aria-label="Facebook"
              >
                <Facebook size={18} />
              </a>
              <a 
                href="https://www.linkedin.com/in/oscpets-com-945290358?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=ios_app" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 border border-gray-150 dark:border-gray-700 flex items-center justify-center text-gray-550 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 hover:border-osc-blue dark:hover:border-blue-500/50 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-300"
                aria-label="LinkedIn"
              >
                <Linkedin size={18} />
              </a>
            </div>
          </div>

          {/* Quick Navigation Column */}
          <div className="lg:col-span-3 space-y-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-osc-slate dark:text-white">
                Platform
              </h3>
              <div className="h-0.5 w-8 bg-osc-blue mt-1.5 rounded-full" />
            </div>
            <ul className="space-y-3.5">
              <li>
                <a href="/store" className="text-sm text-gray-500 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 font-medium transition-colors">
                  Shop Products
                </a>
              </li>
              <li>
                <a href="/vets" className="text-sm text-gray-500 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 font-medium transition-colors">
                  Find Veterinarians
                </a>
              </li>
              <li>
                <a href="/chat" className="text-sm text-gray-500 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 font-medium transition-colors">
                  AI Consultation Assistant
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="text-sm text-gray-500 dark:text-gray-400 hover:text-osc-blue dark:hover:text-blue-400 font-medium transition-colors">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Community Column */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-osc-slate dark:text-white">
                Contact & Support
              </h3>
              <div className="h-0.5 w-8 bg-osc-blue mt-1.5 rounded-full" />
            </div>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center text-osc-blue shrink-0 mt-0.5">
                  <Mail size={15} />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs text-gray-400 font-semibold uppercase tracking-wider">Email Inquiry</span>
                  <a href="mailto:info@oscpets.com" className="text-sm text-gray-600 dark:text-gray-300 hover:text-osc-blue dark:hover:text-blue-400 font-bold transition-colors">
                    info@oscpets.com
                  </a>
                </div>
              </li>
              
              <li className="pt-2">
                <a 
                  href="https://chat.whatsapp.com/invite-link" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex items-center justify-center gap-2 text-sm px-6 py-3 w-full shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all"
                >
                  <MessageSquare size={16} /> Join WhatsApp Community
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Horizontal Bar */}
        <div className="border-t border-gray-150/60 dark:border-gray-800/50 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
            &copy; {year} OSCPETS. All rights reserved.
          </p>
          
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="#" className="text-xs text-gray-400 dark:text-gray-500 hover:text-osc-blue dark:hover:text-blue-450 transition-colors font-medium">
              Privacy Policy
            </a>
            <a href="#" className="text-xs text-gray-400 dark:text-gray-500 hover:text-osc-blue dark:hover:text-blue-450 transition-colors font-medium">
              Terms of Service
            </a>
            <a href="#" className="text-xs text-gray-400 dark:text-gray-500 hover:text-osc-blue dark:hover:text-blue-450 transition-colors font-medium">
              Shipping & Delivery
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
