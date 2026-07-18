import { Instagram, Facebook, Linkedin, Mail, Twitter } from 'lucide-react';
import { Link } from 'react-router-dom';

const WhatsAppIcon = () => (
  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.725 1.45h.007c5.579 0 10.121-4.522 10.124-10.084.002-2.694-1.045-5.228-2.951-7.136C16.637 1.477 14.117.43 11.432.431c-5.584 0-10.125 4.522-10.128 10.086-.001 1.761.465 3.479 1.35 5.017l-.995 3.637 3.738-.981zm12.39-7.182c-.3-.15-1.77-.874-2.045-.975-.276-.1-.476-.15-.676.15-.2.3-.775.975-.95 1.174-.175.2-.35.226-.65.076-.3-.15-1.267-.467-2.413-1.49-1.018-.91-1.58-2.025-1.78-2.375-.2-.35-.02-.54.13-.689.135-.13.3-.35.45-.525.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.525-.075-.15-.675-1.625-.925-2.225-.244-.589-.493-.51-.676-.519-.175-.008-.375-.01-.575-.01-.2 0-.525.075-.8 1.05-.275.975-1.05 3.1-1.15 3.3-.1.2-.2.35-.4.55a6.012 6.012 0 0 0-1.475 3.625c0 1.25.65 2.45 1.05 2.975.4.525 2.037 3.113 4.937 4.363.69.298 1.229.475 1.65.61.692.22 1.322.189 1.821.114.557-.083 1.77-.724 2.02-1.388.25-.663.25-1.23.175-1.38-.075-.15-.275-.225-.575-.375z" />
  </svg>
);

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-[#F8FAFC] border-t border-gray-100 pt-16 pb-8 transition-colors duration-300">
      {/* Decorative Blur Blob */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
        <div className="absolute bottom-0 right-[15%] w-[25rem] h-[25rem] rounded-full bg-blue-100/40 blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-10 lg:gap-16 mb-12">
          
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-6">
            <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
              <svg className="w-8 h-8 text-[#0066FF] fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
                <circle cx="7.5" cy="11.5" r="2" />
                <circle cx="10.5" cy="8.5" r="2" />
                <circle cx="13.5" cy="8.5" r="2" />
                <circle cx="16.5" cy="11.5" r="2" />
              </svg>
              <span className="font-black text-2xl tracking-tight text-[#002244] font-sans">
                OSCPETS
              </span>
            </Link>
            <p className="text-[#475569] text-[15px] leading-relaxed max-w-sm font-medium">
              India's first <span className="text-[#0066FF] font-bold">AI-powered</span> pet ecosystem bringing pets, pet parents, and trusted services all in one platform.
            </p>
            
            {/* Social Links Panel */}
            <div className="flex items-center space-x-3 pt-2">
              <a 
                href="https://twitter.com/oscpets" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white border border-gray-150 flex items-center justify-center text-gray-600 hover:text-[#0066FF] hover:border-[#0066FF] hover:shadow-md transition-all duration-300"
                aria-label="Twitter"
              >
                <Twitter size={18} />
              </a>
              <a 
                href="https://facebook.com/oscpets" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white border border-gray-150 flex items-center justify-center text-gray-600 hover:text-[#0066FF] hover:border-[#0066FF] hover:shadow-md transition-all duration-300"
                aria-label="Facebook"
              >
                <Facebook size={18} />
              </a>
              <a 
                href="https://linkedin.com/company/oscpets" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="w-10 h-10 rounded-full bg-white border border-gray-150 flex items-center justify-center text-gray-600 hover:text-[#0066FF] hover:border-[#0066FF] hover:shadow-md transition-all duration-300"
                aria-label="LinkedIn"
              >
                <Linkedin size={18} />
              </a>
            </div>
          </div>

          {/* Quick Navigation Column */}
          <div className="lg:col-span-3 space-y-5">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#002244]">
              Quick Links
            </h3>
            <ul className="space-y-3 font-semibold text-[#475569] text-sm">
              <li>
                <Link to="/" className="hover:text-[#0066FF] transition-colors flex items-center gap-1.5">
                  <span className="text-[#0066FF]">&gt;</span> About Us
                </Link>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#0066FF] transition-colors flex items-center gap-1.5">
                  <span className="text-[#0066FF]">&gt;</span> How It Works
                </a>
              </li>
              <li>
                <Link to="/store" className="hover:text-[#0066FF] transition-colors flex items-center gap-1.5">
                  <span className="text-[#0066FF]">&gt;</span> Find Your Perfect Pet
                </Link>
              </li>
              <li>
                <Link to="/chat" className="hover:text-[#0066FF] transition-colors flex items-center gap-1.5">
                  <span className="text-[#0066FF]">&gt;</span> AI Assistant Support
                </Link>
              </li>
              <li>
                <a href="#features" className="hover:text-[#0066FF] transition-colors flex items-center gap-1.5">
                  <span className="text-[#0066FF]">&gt;</span> Our Services
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Community Column */}
          <div className="lg:col-span-4 space-y-6">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#002244]">
              Connect & Support
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#0066FF] shrink-0 mt-0.5 shadow-sm">
                  <Mail size={18} />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs text-gray-400 font-bold uppercase tracking-wider">Have Questions?</span>
                  <a href="mailto:hello@oscpets.com" className="text-[15px] text-[#002244] hover:text-[#0066FF] font-bold transition-colors">
                    hello@oscpets.com
                  </a>
                </div>
              </div>
              
              <div className="pt-2">
                <a 
                  href="https://chat.whatsapp.com/invite-link" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-gradient-to-r from-[#00A884] to-[#0066FF] hover:opacity-95 text-white font-bold text-sm px-6 py-3 rounded-full flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all w-full max-w-[280px]"
                >
                  <WhatsAppIcon /> Join WhatsApp Community
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Horizontal Bar */}
        <div className="border-t border-gray-200/80 pt-6 mt-8 flex flex-col md:flex-row items-center justify-between gap-4 font-semibold text-xs text-gray-400">
          <p className="font-medium">
            &copy; {year} OSCPETS. All rights reserved.
          </p>
          
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-[#0066FF] transition-colors font-medium">
              Privacy Policy
            </a>
            <span className="text-gray-300">|</span>
            <a href="#" className="hover:text-[#0066FF] transition-colors font-medium">
              Terms of Service
            </a>
            <span className="text-gray-300">|</span>
            <a href="#" className="hover:text-[#0066FF] transition-colors font-medium">
              Refund & Returns
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
