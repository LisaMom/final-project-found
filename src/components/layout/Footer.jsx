import React from 'react';
import { Link } from 'react-router';
import { ShieldCheck, MapPin, Mail, Phone } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Col 1: Institute Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white text-sm font-black">
                I
              </div>
              <span>ISTAD Lost & Found</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Official institute item retrieval platform engineered to safely return lost belongings to students, faculty, and campus visitors.
            </p>
            <div className="flex items-center gap-2 text-teal-400 text-[11px] font-semibold bg-slate-800/60 w-fit px-3 py-1 rounded-full border border-slate-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ISTAD Verified System</span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/" className="hover:text-teal-400 transition-colors">Home Portal</Link></li>
              <li><Link to="/search" className="hover:text-teal-400 transition-colors">Browse Lost & Found Items</Link></li>
              <li><Link to="/report" className="hover:text-teal-400 transition-colors">Report Lost Item</Link></li>
              <li><Link to="/report" className="hover:text-teal-400 transition-colors">Report Found Item</Link></li>
            </ul>
          </div>

          {/* Col 3: Guidelines & Verification */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Safety & Rules</h4>
            <ul className="space-y-2">
              <li><span className="text-slate-400">Hidden Identification System</span></li>
              <li><span className="text-slate-400">@istad.co Automatic Verification</span></li>
              <li><span className="text-slate-400">Institute Office Handover</span></li>
              <li><span className="text-slate-400">PII Data Protection Policy</span></li>
            </ul>
          </div>

          {/* Col 4: Campus Location & Support */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Institute Contact</h4>
            <ul className="space-y-2.5">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>No. 24, St. 562, Sangkat Boeung Kak 1, Khan Toul Kork, Phnom Penh</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>info@istad.co</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span>+855 12 999 888 / +855 23 888 999</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} Institute of Science and Technology Advanced Development (ISTAD). All rights reserved.</p>
          <p>Academic Capstone Project — Production Lost & Found Web System</p>
        </div>
      </div>
    </footer>
  );
};
