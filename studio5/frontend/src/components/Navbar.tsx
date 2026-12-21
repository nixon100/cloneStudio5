import React, { useState, useRef, useEffect } from 'react';
import PremiumImage from "./PremiumImage";
import { Search, ShoppingBag, Terminal, User as UserIcon, LogIn, LogOut, Package, MapPin, Heart, ShieldAlert, Menu, X } from 'lucide-react';
import { TRANSLATIONS } from '../data';
import { User } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

interface NavbarProps {
  user?: User | null;
  isLocalAdmin?: boolean;
  onLogin?: () => void;
  onLogout?: () => void;
  language: 'en' | 'fr';
  setLanguage: (lang: 'en' | 'fr') => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenInquiry: () => void;
  onOpenWishlist: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export default function Navbar({
  user,
  isLocalAdmin,
  onLogin,
  onLogout,
  language,
  setLanguage,
  cartCount,
  onOpenCart,
  onOpenInquiry,
  onOpenWishlist,
  searchQuery,
  setSearchQuery
}: NavbarProps) {
  const t = TRANSLATIONS[language];
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const handleLogoClick = () => {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navigateToPortalTab = (tab: string) => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    document.getElementById('user-portal')?.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('admin-dashboard')?.scrollIntoView({ behavior: 'smooth' }); // For admin
    window.dispatchEvent(new CustomEvent('change-user-tab', { detail: tab }));
  };

  const displayUser = user ? {
    name: user.displayName || 'User',
    email: user.email,
    photoURL: user.photoURL
  } : isLocalAdmin ? {
    name: 'Administrator',
    email: 'a@gmail.com',
    photoURL: null
  } : null;

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-[#131313]/90 backdrop-blur-md border-b border-[#444748]/55">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center w-full px-6 md:px-16 py-5 mx-auto relative">
        <div className="flex justify-between items-center w-full md:w-auto">
          <div className="flex flex-col cursor-pointer group" onClick={handleLogoClick}>
            <h1 className="font-display-lg text-3xl sm:text-4xl md:text-5xl leading-none tracking-tighter text-white uppercase select-none group-hover:opacity-80 transition-opacity">
              {t.brandName}
            </h1>
            <span className="opacity-80 text-[10px] sm:text-sm font-label-caps tracking-widest uppercase block mt-1 text-[#e5e2e1] group-hover:opacity-60 transition-opacity">
              {t.tagline1}
            </span>
            <span className="opacity-55 text-[8px] sm:text-[10px] font-mono tracking-wider text-[#8e9192] uppercase mt-0.5 block group-hover:opacity-40 transition-opacity">
              {t.tagline2}
            </span>
          </div>
          
          {/* Mobile Right Controls: Cart & Hamburger */}
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={onOpenCart}
              className="relative flex items-center justify-center p-2 border border-[#444748] hover:border-white text-white transition-colors bg-[#1c1b1b]"
              aria-label="Toggle Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-white text-[#131414] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border border-[#131313]">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="relative flex items-center justify-center p-2 border border-[#444748] hover:border-white text-white transition-colors bg-[#1c1b1b]"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Search & Actions Bar */}
        <div className={`mt-4 md:mt-0 flex flex-col md:flex-row flex-wrap items-start md:items-center gap-4 w-full md:w-auto justify-between md:justify-end ${isMobileMenuOpen ? 'flex' : 'hidden md:flex'}`}>
          
          {/* Brutalist Quick Search */}
          <div className="relative w-full md:w-48 lg:w-64">
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded px-3 py-2 pl-9 text-xs focus:outline-none focus:border-white transition-colors placeholder-[#8e9192]"
            />
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#8e9192]" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-[#8e9192] hover:text-white font-mono"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Custom Inquiry Launch Button */}
            <button
              onClick={() => {
                onOpenInquiry();
                setIsMobileMenuOpen(false);
              }}
              className="flex-1 md:flex-none justify-center flex items-center gap-1.5 font-label-caps text-xs text-white hover:bg-white hover:text-[#131313] transition-all bg-[#2a2a2a] border border-[#444748] py-2 px-3 uppercase pointer-events-auto whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Mockups Creator</span>
            </button>

            {/* Auth / Account Trigger */}
            {displayUser ? (
              <div className="relative flex-none" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="relative flex items-center justify-center p-2 border border-[#444748] hover:border-white text-white transition-colors bg-[#1c1b1b]"
                  aria-label="User Account"
                >
                  {displayUser.photoURL ? (
                    <PremiumImage src={displayUser.photoURL} alt="Profile" className="w-5 h-5 rounded-full object-cover" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display='none'; }}/>
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-[#e5e2e1] text-[#131313] flex items-center justify-center text-[10px] font-bold uppercase">
                      {displayUser.name ? displayUser.name.charAt(0) : (displayUser.email ? displayUser.email.charAt(0) : 'U')}
                    </div>
                  )}
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-[#18181c] border border-[#444748] shadow-2xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#444748] mb-2">
                      <p className="text-xs text-white font-bold">{displayUser.name}</p>
                      <p className="text-[10px] text-[#8e9192] truncate">{displayUser.email}</p>
                    </div>
                    
                    <button onClick={() => navigateToPortalTab('orders')} className="w-full text-left px-4 py-2 text-xs text-[#c4c7c8] hover:text-white hover:bg-[#2a2a2a] flex items-center gap-2 transition-colors">
                      <Package className="w-4 h-4" /> Orders
                    </button>
                    <button 
                      onClick={() => { setIsUserMenuOpen(false); setIsMobileMenuOpen(false); onOpenWishlist(); }}
                      className="w-full text-left px-4 py-2 text-xs text-[#c4c7c8] hover:text-white hover:bg-[#2a2a2a] flex items-center gap-2 transition-colors"
                    >
                      <Heart className="w-4 h-4" /> Wishlist
                    </button>
                    <button onClick={() => navigateToPortalTab('account')} className="w-full text-left px-4 py-2 text-xs text-[#c4c7c8] hover:text-white hover:bg-[#2a2a2a] flex items-center gap-2 transition-colors">
                      <UserIcon className="w-4 h-4" /> Account Details
                    </button>
                    <button onClick={() => navigateToPortalTab('address')} className="w-full text-left px-4 py-2 text-xs text-[#c4c7c8] hover:text-white hover:bg-[#2a2a2a] flex items-center gap-2 transition-colors">
                      <MapPin className="w-4 h-4" /> Address
                    </button>
                    <div className="border-t border-[#444748] mt-2 pt-2">
                      <button 
                        onClick={() => { setIsUserMenuOpen(false); setIsMobileMenuOpen(false); if(onLogout) onLogout(); }}
                        className="w-full text-left px-4 py-2 text-xs text-red-500 hover:bg-[#2a2a2a] flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  onLogin?.();
                  setIsMobileMenuOpen(false);
                }}
                className="relative flex items-center justify-center p-2 border border-[#444748] hover:border-white text-white transition-colors bg-[#1c1b1b] flex-none"
                aria-label="Login"
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}

            {/* Shopping Cart Trigger (Desktop only, mobile has it top right) */}
            <button
              onClick={() => {
                onOpenCart();
                setIsMobileMenuOpen(false);
              }}
              className="relative hidden md:flex items-center justify-center p-2 border border-[#444748] hover:border-white text-white transition-colors bg-[#1c1b1b] flex-none"
              aria-label="Toggle Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-white text-[#131414] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border border-[#131313]">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Language Switcher Removed */}
          </div>
        </div>
      </div>
    </header>
  );
}
