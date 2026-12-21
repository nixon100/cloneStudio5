import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import PremiumImage from "./components/PremiumImage";
import { Routes, Route, useNavigate, useParams, useLocation, ScrollRestoration } from 'react-router-dom';
import { TRANSLATIONS, PRODUCTS } from './data';
import { DEMO_STICKERS } from './stickers';
import { Product, CartItem, Inquiry } from './types';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductPage from './components/ProductPage';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';
import InquiryForm from './components/InquiryForm';
import ApparelCustomizer from './components/ApparelCustomizer';
import AdminPortal from './components/AdminPortal';
import UserPortal from './components/UserPortal';
import CheckoutModal from './components/CheckoutModal';
import LoginModal from './components/LoginModal';
import ResetPasswordPage from './components/ResetPasswordPage';
import { FileText, Hammer, Sparkles, Shirt, ChevronRight, Package, Printer, Star, ShieldAlert, Key, Heart, ImagePlus, ArrowRight, Upload } from 'lucide-react';
import { auth, logOut } from './firebase';
import { User, onAuthStateChanged } from 'firebase/auth';
import { fetchUserData, updateUserData, UserData } from './userDatastore';
import { apiUrl } from './config/api';

function ProductRoute({ allProducts, language, handleAddToCart, wishlist, toggleWishlist, loadDynamicProducts, handleCustomizeProduct, cart, onOpenCart, onSetCartQuantity }: any) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const product = allProducts.find((p: any) => p.id === id) || location.state?.orderProduct;

  if (!product) {
    return <div className="min-h-screen flex items-center justify-center text-white pt-20">Product not found. <button onClick={() => navigate('/')} className="ml-4 underline">Go home</button></div>;
  }

  return (
    <ProductPage
      product={product}
      language={language}
      onBack={() => {
        if (window.history.state && window.history.state.idx > 0) {
          navigate(-1);
        } else {
          navigate('/');
        }
      }}
      onAddToCart={handleAddToCart}
      isWishlisted={wishlist.includes(product.id)}
      onToggleWishlist={toggleWishlist}
      refreshProduct={loadDynamicProducts}
      onCustomize={(color) => handleCustomizeProduct(product.id, color)}
      cart={cart}
      onOpenCart={onOpenCart}
      onSetCartQuantity={onSetCartQuantity}
    />
  );
}

if (typeof window !== 'undefined') {
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [localAdminMode, setLocalAdminMode] = useState<boolean>(() => {
    return localStorage.getItem('localAdminMode') === 'true';
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [language, setLanguage] = useState<'en' | 'fr'>('en');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedColorFilter, setSelectedColorFilter] = useState('All');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  const navigate = useNavigate();

  const location = useLocation();
  const [allProducts, setAllProducts] = useState<Product[]>(PRODUCTS);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [isScrollRestored, setIsScrollRestored] = useState(false);
  const isRestoringRef = useRef(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const isAdmin = user?.email === 'a@gmail.com' || localAdminMode;
  const [wishlist, setWishlist] = useState<string[]>([]);
  
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    if (location.pathname === '/') {
      setIsScrollRestored(false);
      isRestoringRef.current = true;
    }
  }

  // 1. Live scroll saving
  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    let isUserInitiatedScroll = false;

    const handleUserInteraction = () => {
      isUserInitiatedScroll = true;
    };
    
    const saveScroll = () => {
      if (window.location.pathname === '/' && !isRestoringRef.current && isUserInitiatedScroll) {
        sessionStorage.setItem('refreshScrollPosition', window.scrollY.toString());
      }
      isUserInitiatedScroll = false; // Reset after check
    };

    const handleScroll = () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(saveScroll, 150);
    };

    const forceSaveScroll = () => {
      if (window.location.pathname === '/' && !isRestoringRef.current) {
        sessionStorage.setItem('refreshScrollPosition', window.scrollY.toString());
      }
    };

    const handleVis = () => {
      if (document.visibilityState === 'hidden') forceSaveScroll();
    };

    // Track real interactions
    window.addEventListener('wheel', handleUserInteraction, { passive: true });
    window.addEventListener('touchmove', handleUserInteraction, { passive: true });
    window.addEventListener('keydown', handleUserInteraction, { passive: true });

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('beforeunload', forceSaveScroll);
    window.addEventListener('pagehide', forceSaveScroll);
    window.addEventListener('visibilitychange', handleVis);
    
    return () => {
      window.removeEventListener('wheel', handleUserInteraction);
      window.removeEventListener('touchmove', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeunload', forceSaveScroll);
      window.removeEventListener('pagehide', forceSaveScroll);
      window.removeEventListener('visibilitychange', handleVis);
      if (scrollTimeout) clearTimeout(scrollTimeout);
    };
  }, []);

  // 2. Restore scroll reliably once data is loaded
  useLayoutEffect(() => {
    if (!isCatalogLoading && location.pathname === '/') {
      const savedScroll = sessionStorage.getItem('refreshScrollPosition');
      
      if (savedScroll) {
        isRestoringRef.current = true;
        const targetScroll = parseInt(savedScroll, 10);
        
        // Use requestAnimationFrame to ensure the DOM has painted the grid elements
        // Since we use aspect-ratio on images, the height is already reserved.
        requestAnimationFrame(() => {
          window.scrollTo({ top: targetScroll, behavior: 'instant' });
          
          setTimeout(() => {
            window.scrollTo({ top: targetScroll, behavior: 'instant' });
            isRestoringRef.current = false;
            setIsScrollRestored(true);
          }, 100);
        });
        
      } else {
        isRestoringRef.current = false;
        setIsScrollRestored(true);
      }
    } else if (location.pathname !== '/') {
      // If we navigate to a product, start from the top
      isRestoringRef.current = true;
      window.scrollTo({ top: 0, behavior: 'instant' });
      isRestoringRef.current = false;
      setIsScrollRestored(true);
    }
  }, [isCatalogLoading, location.pathname]);
  
  const handleProductClick = (product: Product, selectedColor?: string) => { 
    const url = `/product/${product.id}${selectedColor ? `?color=${encodeURIComponent(selectedColor)}` : ''}`;
    window.open(url, '_blank');
  };
  
  // Custom logout
  const handleLogout = () => {
    logOut();
    setLocalAdminMode(false);
    localStorage.removeItem('localAdminMode');
  };
  
  // Active Checkout state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Normal user definition
  const isNormalUser = (user !== null && user.email !== 'a@gmail.com') && !localAdminMode;
  const normalUserDetails = isNormalUser ? {
    uid: user?.uid || '',
    name: user?.displayName || '',
    email: user?.email || '',
    photoURL: user?.photoURL || ''
  } : null;

  // Customizer target product
  const [customizerProductId, setCustomizerProductId] = useState<string | null>(null);
  const [customizerColor, setCustomizerColor] = useState<string | null>(null);

  // Authentication Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      // Create a shallow copy to ensure React detects the change if properties like displayName are updated later
      setUser(currentUser ? Object.assign({}, currentUser) : null);
      if (currentUser) {
        // Sync basic info down to mongodb
        updateUserData(currentUser.uid, {
          name: currentUser.displayName || '',
          email: currentUser.email || '',
          photoURL: currentUser.photoURL || ''
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Mousemove Parallax hook for slanted center branding
  const slantedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (slantedRef.current) {
        const moveX = (e.clientX - window.innerWidth / 2) / 45;
        const moveY = (e.clientY - window.innerHeight / 2) / 45;
        slantedRef.current.style.transform = `rotate(349deg) translate(${moveX}px, ${moveY}px)`;
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Sync state with local database and caches
  const loadDynamicProducts = async () => {
    setIsCatalogLoading(true);
    try {
      const res = await fetch(apiUrl('/api/products'));
      if (res.ok) {
        const prodData = await res.json();
        // Allow setting an empty array to show no products
        if (Array.isArray(prodData)) {
          prodData.sort((a, b) => (a.position || 0) - (b.position || 0));
          setAllProducts(prodData);
        }
      }
    } catch (err) {
      console.warn("Dynamic product payload loading offline, using data seed fallback.");
    } finally {
      setIsCatalogLoading(false);
    }
  };

  useEffect(() => {
    loadDynamicProducts();
  }, []);

  useEffect(() => {
    // Reset client states on auth change
    setCart([]);
    setWishlist([]);
    setInquiries([]);
    
    if (user && isNormalUser) {
      fetchUserData(user.uid).then(data => {
        if (data.wishlist) setWishlist(data.wishlist);
        if (data.orders) setInquiries(data.orders);
      });
      
      const cachedCart = localStorage.getItem(`nixon_apparel_cart_${user.uid}`);
      if (cachedCart) setCart(JSON.parse(cachedCart));
    } else if (!isAdmin) {
      const cachedCart = localStorage.getItem('nixon_apparel_cart');
      if (cachedCart) setCart(JSON.parse(cachedCart));
      
      const cachedInquiries = localStorage.getItem('nixon_apparel_inquiries');
      if (cachedInquiries) setInquiries(JSON.parse(cachedInquiries));
      
      const cachedWishlist = localStorage.getItem('nixon_apparel_wishlist');
      if (cachedWishlist) setWishlist(JSON.parse(cachedWishlist));
    } else {
      // Admin sees common inquiries for showcase
      const cachedInquiries = localStorage.getItem('nixon_apparel_inquiries');
      if (cachedInquiries) setInquiries(JSON.parse(cachedInquiries));
    }
  }, [user, isNormalUser, isAdmin]);

  // Keep cart synced across tabs (e.g. when ProductPage is opened in a new tab)
  useEffect(() => {
    const storageKey = user && isNormalUser ? `nixon_apparel_cart_${user.uid}` : 'nixon_apparel_cart';
    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          setCart(JSON.parse(e.newValue));
        } catch {
          // ignore malformed storage value
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [user, isNormalUser]);

  const toggleWishlist = (id: string) => {
    const updated = wishlist.includes(id) 
      ? wishlist.filter(item => item !== id) 
      : [...wishlist, id];
      
    setWishlist(updated);
    
    if (user && isNormalUser) {
      updateUserData(user.uid, { wishlist: updated });
    } else {
      localStorage.setItem('nixon_apparel_wishlist', JSON.stringify(updated));
    }
  };

  const saveCartToStorage = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    if (user && isNormalUser) {
      localStorage.setItem(`nixon_apparel_cart_${user.uid}`, JSON.stringify(updatedCart));
      
      // Sync to backend for Abandoned Cart automation
      fetch(apiUrl('/api/cart/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: user.email,
          customerName: normalUserDetails?.name || 'Customer',
          cartItems: updatedCart
        })
      }).catch(err => console.error("Failed to sync cart", err));
      
    } else {
      localStorage.setItem('nixon_apparel_cart', JSON.stringify(updatedCart));
    }
  };

  // Cart operations
  const handleAddToCart = (product: Product, quantity: number, color: string, size: string, customDesign?: any) => {
    // If it's a custom design, we don't try to lump it with existing non-custom items
    // (or we could, if we deep equal the custom design, but usually custom logic adds new rows or we can generate a unique ID based on customDesign)
    
    // For simplicity, let's say custom items are uniquely added or matched exactly.
    // Given the structure, just adding a new item for custom items is safest,
    // or we can match if customDesign exists and is the same. Let's just stringify for match if custom:
    const stringifiedCustom = customDesign ? JSON.stringify(customDesign) : '';
    
    const existingIndex = cart.findIndex(
      item => 
        item.product.id === product.id && 
        item.selectedColor === color && 
        item.selectedSize === size &&
        (item.customDesign ? JSON.stringify(item.customDesign) : '') === stringifiedCustom
    );

    if (existingIndex !== -1) {
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += quantity;
      saveCartToStorage(updatedCart);
    } else {
      saveCartToStorage([...cart, { product, quantity, selectedColor: color, selectedSize: size, customDesign }]);
    }
  };

  const handleUpdateQuantity = (id: string, color: string, size: string, change: number) => {
    const updatedCart = cart.map(item => {
      if (item.product.id === id && item.selectedColor === color && item.selectedSize === size) {
        const newQty = item.quantity + change;
        return { ...item, quantity: newQty < 1 ? 1 : newQty };
      }
      return item;
    });
    saveCartToStorage(updatedCart);
  };

  const handleSetStandardCartQuantity = (id: string, color: string, size: string, quantity: number) => {
    const safeQty = Math.max(1, quantity);
    const updatedCart = cart.map(item => {
      if (!item.customDesign && item.product.id === id && item.selectedColor === color && item.selectedSize === size) {
        return { ...item, quantity: safeQty };
      }
      return item;
    });
    saveCartToStorage(updatedCart);
  };

  const handleRemoveItem = async (id: string, color: string, size: string) => {
    // Find the item to check for custom designs
    const itemToRemove = cart.find(
      item => item.product.id === id && item.selectedColor === color && item.selectedSize === size
    );
    
    if (itemToRemove && itemToRemove.customDesign) {
      // Collect all image URLs
      const urls: string[] = [];
      if (itemToRemove.customDesign.dataUrl) urls.push(itemToRemove.customDesign.dataUrl);
      if (itemToRemove.customDesign.previewImage) urls.push(itemToRemove.customDesign.previewImage);
      if (itemToRemove.customDesign.layout2DPreview) urls.push(itemToRemove.customDesign.layout2DPreview);
      if (itemToRemove.customDesign.previewImages) urls.push(...(Object.values(itemToRemove.customDesign.previewImages) as string[]));
      if (itemToRemove.customDesign.stickerOnlyImages) urls.push(...(Object.values(itemToRemove.customDesign.stickerOnlyImages) as string[]));
      
      const uniqueUrls = Array.from(new Set(urls)).filter(url => typeof url === 'string' && (url.startsWith('/uploads/') || url.includes('/uploads/') || url.includes('amazonaws.com')));
      
      for (const fileUrl of uniqueUrls) {
        try {
          await fetch(apiUrl('/api/upload'), {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileUrl })
          });
        } catch (e) {
          console.error("Failed to delete image:", fileUrl, e);
        }
      }
    }

    const updatedCart = cart.filter(
      item => !(item.product.id === id && item.selectedColor === color && item.selectedSize === size)
    );
    saveCartToStorage(updatedCart);
  };

  const handleInquirySubmit = (newInquiry: Omit<Inquiry, 'id' | 'date'>) => {
    const inquiry: Inquiry = {
      ...newInquiry,
      id: `inq-${Date.now()}`,
      date: new Date().toLocaleDateString()
    };
    const updatedInquiries = [...inquiries, inquiry];
    setInquiries(updatedInquiries);
    
    if (user && isNormalUser) {
      updateUserData(user.uid, { orders: updatedInquiries });
    } else {
      localStorage.setItem('nixon_apparel_inquiries', JSON.stringify(updatedInquiries));
    }
    
    // Clear cart if they submitted their cart summary as part of inquiry
    saveCartToStorage([]);
  };

  // Generate cart text summary for the custom notes field automatically
  const getCartSummary = () => {
    if (cart.length === 0) return '';
    return `Inquiry compiled from cart selections:\n` + cart.map(
      item => `- ${item.product.name} (QTY: ${item.quantity}, Color: ${item.selectedColor}, Size: ${item.selectedSize})`
    ).join('\n') + `\n\nPlease supply vectorized previews.`;
  };

  // Categories list
  const categories = ['All', 'Hoodies', 'T-Shirts', 'Caps', 'Outerwear', 'Bottoms'];

  // Extract unique colors and sizes for the filters
  const allAvailableColors = ['All', ...Array.from(new Set(allProducts.flatMap(p => p.colors || []))).filter(Boolean)];
  const allAvailableSizes = ['All', ...Array.from(new Set(allProducts.flatMap(p => p.sizes || []))).filter(Boolean)];

  // Filter products based on search & category select using dynamic database entries
  const filteredProducts = allProducts.filter(product => {
    if (product.available === false) return false;
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchesColor = selectedColorFilter === 'All' || (product.colors && product.colors.includes(selectedColorFilter));
    const matchesSize = selectedSizeFilter === 'All' || (product.sizes && product.sizes.includes(selectedSizeFilter));
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (product.colors && product.colors.some(c => c.toLowerCase().includes(searchQuery.toLowerCase())));
    return matchesCategory && matchesColor && matchesSize && matchesSearch;
  });

  const t = TRANSLATIONS[language];

  const handleCustomizeProduct = (id: string, color?: string) => {
    setCustomizerProductId(id);
    if (color) setCustomizerColor(color);
    navigate('/', { state: { scrollToCustomizer: true } });
  };

  useEffect(() => {
    if (location.pathname === '/' && location.state?.scrollToCustomizer) {
      // Small delay to ensure the DOM is fully rendered after route change
      setTimeout(() => {
        const el = document.getElementById('customizer-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          // Clear state so it doesn't run again on refresh
          window.history.replaceState({}, document.title);
        }
      }, 300);
    }
  }, [location.pathname, location.state]);

  return (
    <div className="bg-[#131313] text-[#e5e2e1] min-h-screen selection:bg-white selection:text-[#131313] font-sans">
      {(isCatalogLoading || !isScrollRestored) && (
        <div className="fixed inset-0 bg-[#0a0a0a] flex flex-col items-center justify-center z-[999999]">
          <div className="absolute inset-0 hero-grain pointer-events-none opacity-20"></div>
          
          <div className="flex flex-col items-center justify-center relative z-10 w-full px-6 animate-fade-in">
            <h1 className="font-display-lg text-4xl md:text-5xl lg:text-6xl text-white tracking-tighter uppercase mb-2 drop-shadow-2xl">
              {t.brandName}
            </h1>
            
            <p className="font-label-caps text-[8px] md:text-[10px] text-[#8e9192] tracking-[0.4em] uppercase mb-12 text-center leading-relaxed">
              {t.tagline1} <span className="hidden md:inline">•</span> <br className="md:hidden" />{t.tagline2}
            </p>

            {/* Premium Loader Line */}
            <div className="w-48 md:w-64 h-[1px] bg-white/10 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-full bg-white w-1/2 origin-left animate-[indeterminate_1.5s_infinite_ease-in-out]"></div>
            </div>
            
            <span className="mt-8 font-label-caps text-[9px] text-[#444748] tracking-[0.4em] uppercase animate-pulse">
              Initializing Studio
            </span>
          </div>
        </div>
      )}

      {/* Background elements */}
      <div className="fixed inset-0 hero-grain pointer-events-none z-0" />

      {/* FIXED NAV */}
      <Navbar
        user={user}
        isLocalAdmin={localAdminMode}
        onLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
        language={language}
        setLanguage={setLanguage}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenInquiry={() => setIsInquiryOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {isLoginModalOpen && (
        <LoginModal 
          onClose={() => setIsLoginModalOpen(false)} 
          onAdminLogin={() => {
            setLocalAdminMode(true);
            localStorage.setItem('localAdminMode', 'true');
          }}
        />
      )}

      {/* MAIN ROUTING */}
      <ScrollRestoration />
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/product/:id" element={
          <ProductRoute
            allProducts={allProducts}
            language={language}
            handleAddToCart={handleAddToCart}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            loadDynamicProducts={loadDynamicProducts}
            handleCustomizeProduct={handleCustomizeProduct}
            cart={cart}
            onOpenCart={() => setIsCartOpen(true)}
            onSetCartQuantity={handleSetStandardCartQuantity}
          />
        } />
        <Route path="/" element={
          <main className="relative min-h-screen pt-0 z-10">

        
        {/* HERO SECTION with huge interactive branding slanted name */}
        <section className="relative min-h-[100vh] flex flex-col justify-between overflow-hidden px-6 md:px-16 pb-12 pt-8 md:pt-0">
          {/* Huge Slanted Background Text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden -mt-20 md:-mt-24 pb-16 md:pb-0 opacity-100 z-0 mix-blend-screen">
            <div 
              ref={slantedRef} 
              className="slanted-mark font-display-xl text-[221px] sm:text-[180px] md:text-[650px] leading-[0.85] tracking-tighter uppercase text-center transition-transform duration-75 select-none scale-110 sm:scale-100"
              style={{ 
                filter: 'drop-shadow(0 25px 35px rgba(0,0,0,0.8))',
                transform: 'rotate(349deg)',
                textShadow: '20px 20px 0px rgba(0, 0, 0, 0.5)'
              }}
            >
              <span className="text-white opacity-90">NIXON</span><br />
              <span className="text-transparent stroke-text" style={{ WebkitTextStroke: "1px rgba(255, 255, 255, 0.4)", textShadow: "0 0 40px rgba(255,255,255,0.1)" }}>
                STUDIO
              </span>
            </div>
          </div>

          <div className="h-full flex flex-col justify-end relative z-10 w-full mt-auto">
            {/* Action rows in prompt style */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end w-full gap-8">
              <div className="max-w-md bg-[#131313]/90 p-4 border border-[#444748] backdrop-blur-sm shadow-xl">
                <span className="font-label-caps text-xs text-[#8e9192] uppercase block tracking-widest mb-1">
                  {t.efficiencyProtocol}
                </span>
                <p className="text-sm text-[#c4c7c8] leading-relaxed">
                  We supply custom premium hoodies, high-density puff t-shirts, caps, and outerwear. Manufactured with high-fidelity embroidery machines and premium eco-friendly screen print techniques.
                </p>
              </div>

              {/* Navigation Anchors representing hero links */}
              <nav className="flex flex-wrap gap-4 md:gap-8 items-start justify-start md:items-end md:justify-end pointer-events-auto w-full md:w-auto">
                <button 
                  onClick={(e) => { e.preventDefault(); document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="font-display-lg text-3xl sm:text-4xl hover:text-white transition-all text-[#c4c7c8] border-b-2 border-transparent hover:border-white pb-1 text-left"
                >
                  {t.services}
                </button>
                <button 
                  onClick={(e) => { e.preventDefault(); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="font-display-lg text-3xl sm:text-4xl hover:text-white transition-all text-[#c4c7c8] border-b-2 border-transparent hover:border-white pb-1 text-left"
                >
                  {t.shop}
                </button>
                <button 
                  onClick={(e) => { e.preventDefault(); document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="font-display-lg text-3xl sm:text-4xl hover:text-white transition-all text-[#c4c7c8] border-b-2 border-transparent hover:border-white pb-1 text-left"
                >
                  {t.culture}
                </button>
              </nav>
            </div>
          </div>
        </section>

        {/* INTERACTIVE GRAPHIC CUSTOMIZER STUDIO */}
        <div id="customizer-section">
          <ApparelCustomizer 
            language={language}
            onAddToCart={handleAddToCart}
            onOpenCart={() => setIsCartOpen(true)}
            initialProductId={customizerProductId}
            initialColor={customizerColor}
            allProducts={allProducts}
            cart={cart}
          />
        </div>

        {/* SERVICES / BENTO SECTION */}
        <section id="services" className="bg-[#0e0e0e] border-t border-b border-[#444748] py-20 relative">
          <div className="px-6 md:px-16 mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Box 1: Large Showcase */}
              <div className="md:col-span-8 group relative aspect-video md:aspect-[21/9] bg-[#1c1b1b] overflow-hidden border border-[#444748]">
                <div className="absolute inset-0 bg-[#131313] pointer-events-none filter brightness-50" />
                <PremiumImage 
                  alt="Streetwear production" 
                  className="absolute inset-0 w-full h-full object-cover grayscale opacity-40 group-hover:scale-105 group-hover:grayscale-0 group-hover:opacity-75 transition-all duration-700" 
                  src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop"
                />
                <div className="absolute bottom-0 left-0 p-6 bg-gradient-to-t from-[#131313] to-transparent w-full">
                  <span className="font-label-caps text-xs bg-white text-[#131313] px-2 py-1 mb-2.5 inline-block uppercase font-bold">
                    {t.globalReachTitle}
                  </span>
                  <h3 className="font-display-lg text-3xl md:text-4xl text-white uppercase leading-none">
                    {t.eliteTouringTitle}
                  </h3>
                </div>
              </div>

              {/* Box 2: Stats Container */}
              <div className="md:col-span-4 flex flex-col justify-between p-6 border border-[#444748] bg-[#1c1b1b] relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 opacity-5 pointer-events-none">
                  <Printer className="w-48 h-48 text-white" />
                </div>
                <div className="space-y-4">
                  <span className="font-label-caps text-xs text-[#8e9192] uppercase tracking-[0.2em] block">
                    QUALITY CONTROL CERTIFIED
                  </span>
                  <p className="text-sm text-[#c4c7c8] leading-relaxed">
                    {t.uptimeStats}
                  </p>
                </div>
                <div className="pt-8">
                  <div className="text-7xl font-display-lg text-white leading-none">99.9%</div>
                  <div className="font-label-caps text-xs text-[#8e9192] uppercase tracking-widest mt-1">
                    Print Accuracy Rating
                  </div>
                </div>
              </div>

              {/* Box 3: Technical Detail (Terminal) */}
              <div className="md:col-span-4 aspect-square border border-[#444748] bg-[#1c1b1b] group flex flex-col justify-between p-6 hover:border-white transition-all">
                <div className="flex justify-between items-start">
                  <div className="bg-[#131313] p-3 border border-[#444748] text-white">
                    <Shirt className="w-6 h-6 stroke-1" />
                  </div>
                  <span className="text-[10px] text-[#8e9192] font-label-caps uppercase border border-[#444748]/50 px-2 py-0.5">
                    Spec 133
                  </span>
                </div>
                <div className="space-y-2">
                  <h4 className="font-display-lg text-2xl text-white uppercase">
                    3D Satin Embroidery
                  </h4>
                  <p className="text-xs text-[#8e9192] leading-relaxed">
                    Elevated thick stitch techniques producing heavy solid reliefs ideal for hats, jacket backs, and thick fleece fabrics.
                  </p>
                </div>
              </div>

              {/* Box 4: Craft legacy */}
              <div className="md:col-span-8 border border-[#444748] bg-[#1c1b1b] overflow-hidden relative group p-6 flex flex-col justify-between min-h-[250px]">
                <div className="max-w-xl">
                  <h2 className="font-display-lg text-4xl md:text-5xl text-white uppercase leading-none mb-3">
                    {t.runningSince}
                  </h2>
                  <p className="text-sm text-[#8e9192] leading-relaxed">
                    {t.industrialLegacy}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 pt-4 border-t border-[#2a2a2a]/50">
                  <div className="flex items-center gap-1 text-xs text-white uppercase font-label-caps">
                    <Star className="w-3.5 h-3.5 fill-white" />
                    <span>Premium Blanks</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-white uppercase font-label-caps">
                    <Star className="w-3.5 h-3.5 fill-white" />
                    <span>Vibrant Pigments</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-white uppercase font-label-caps">
                    <Star className="w-3.5 h-3.5 fill-white" />
                    <span>Eco-friendly Plastisol</span>
                  </div>
                </div>
              </div>

              {/* Box 5: Custom Graphics */}
              <div className="md:col-span-8 border border-[#444748] bg-gradient-to-br from-[#1c1b1b] to-[#111111] overflow-hidden relative group p-6 flex flex-col justify-between min-h-[250px] hover:border-white transition-all cursor-pointer" onClick={() => {
                document.getElementById('customizer-section')?.scrollIntoView({ behavior: 'smooth' });
              }}>
                <div className="absolute top-0 right-0 p-6 pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity">
                  <ImagePlus className="w-32 h-32 text-white" />
                </div>
                <div className="max-w-xl z-10">
                  <div className="inline-flex items-center gap-2 bg-white text-black px-2 py-1 mb-4">
                    <Sparkles className="w-3 h-3 fill-black" />
                    <span className="font-mono text-[9px] font-bold tracking-widest uppercase">Premium Feature</span>
                  </div>
                  <h2 className="font-display-lg text-4xl md:text-5xl text-white uppercase leading-none mb-3">
                    Your Own Graphics
                  </h2>
                  <p className="text-sm text-[#8e9192] leading-relaxed max-w-md">
                    Upload your custom vectors, PNGs, and artwork directly into our 3D studio. Preview premium placements in real-time before initiating production.
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 pt-4 border-t border-[#2a2a2a]/50 z-10">
                   <button className="flex items-center gap-2 text-xs text-white uppercase font-label-caps bg-white/10 px-4 py-2 hover:bg-white hover:text-black transition-colors" onClick={(e) => {
                       e.stopPropagation();
                       document.getElementById('customizer-section')?.scrollIntoView({ behavior: 'smooth' });
                   }}>
                     Try in 3D Studio <ArrowRight className="w-4 h-4" />
                   </button>
                </div>
              </div>

              {/* Box 6: File Formats */}
              <div className="md:col-span-4 aspect-square border border-[#444748] bg-[#1c1b1b] group flex flex-col justify-between p-6">
                <div className="flex justify-between items-start">
                  <div className="bg-[#131313] p-3 border border-[#444748] text-white">
                    <Upload className="w-6 h-6 stroke-1" />
                  </div>
                  <span className="text-[10px] text-[#8e9192] font-label-caps uppercase border border-[#444748]/50 px-2 py-0.5">
                    Specs
                  </span>
                </div>
                <div className="space-y-2">
                  <h4 className="font-display-lg text-2xl text-white uppercase">
                    Supported Formats
                  </h4>
                  <ul className="text-xs text-[#8e9192] leading-relaxed space-y-2 font-mono mt-4">
                    <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-green-500 rounded-full"/> .PNG (Transparent)</li>
                    <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-green-500 rounded-full"/> .SVG (Vectors)</li>
                    <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-green-500 rounded-full"/> High-Res .JPG</li>
                  </ul>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* OPERATOR CONSOLE PORTAL */}
        {isAdmin && (
          <div className="px-6 md:px-16 mx-auto max-w-7xl relative z-20">
            <AdminPortal 
              onProductCreated={loadDynamicProducts} 
              allProducts={allProducts}
            />
          </div>
        )}

        {/* CLIENT DASHBOARD PORTAL */}
        {isNormalUser && normalUserDetails && (
          <UserPortal 
            user={normalUserDetails} 
            onLogout={handleLogout} 
            allProducts={allProducts}
            orders={inquiries}
            wishlistIds={wishlist}
          />
        )}

        {/* SHOP / PRODUCT SECTION */}
        <section id="shop" className="py-24 bg-[#131313]">
          <div className="px-6 md:px-16 mx-auto">
            {/* Header with Title & Filter Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 border-b border-[#2a2a2a] pb-8">
              <div>
                <span className="font-label-caps text-xs text-[#8e9192] tracking-wider uppercase block mb-1">
                  ESTABLISHED COLLECTION
                </span>
                <h2 className="text-4xl md:text-5xl font-display-lg text-white uppercase tracking-tight">
                  Studio Catalog
                </h2>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full lg:w-auto">
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`font-label-caps text-xs uppercase px-4 py-2 border transition-all ${
                        selectedCategory === cat
                          ? 'bg-white text-[#131313] border-white font-bold'
                          : 'bg-[#1c1b1b] text-[#c4c7c8] border-[#444748] hover:text-white hover:border-[#8e9192]'
                      }`}
                    >
                      {cat === 'All' ? t.all : cat}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedColorFilter}
                    onChange={(e) => setSelectedColorFilter(e.target.value)}
                    className="font-label-caps text-xs uppercase px-4 py-2 border border-[#444748] bg-[#1c1b1b] text-[#c4c7c8] hover:text-white hover:border-[#8e9192] transition-all focus:outline-none focus:border-white"
                  >
                    {allAvailableColors.map(c => (
                       <option key={`c-${c}`} value={c}>{c === 'All' ? 'All Colors' : c}</option>
                    ))}
                  </select>
                  <select
                    value={selectedSizeFilter}
                    onChange={(e) => setSelectedSizeFilter(e.target.value)}
                    className="font-label-caps text-xs uppercase px-4 py-2 border border-[#444748] bg-[#1c1b1b] text-[#c4c7c8] hover:text-white hover:border-[#8e9192] transition-all focus:outline-none focus:border-white"
                  >
                    {allAvailableSizes.map(s => (
                       <option key={`s-${s}`} value={s}>{s === 'All' ? 'All Sizes' : s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Product Card Grid */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-24 border border-dashed border-[#444748] max-w-md mx-auto">
                <p className="text-[#8e9192] italic">No items found matching the current selections.</p>
                <button 
                  onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setSelectedColorFilter('All'); setSelectedSizeFilter('All'); }}
                  className="mt-4 text-xs font-label-caps text-white underline hover:no-underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    language={language}
                    onAddToCart={handleAddToCart}
                    onProductClick={handleProductClick}
                    isWishlisted={wishlist.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    cart={cart}
                    onOpenCart={() => setIsCartOpen(true)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* NXP STOCK ARTWORK GALLERY */}
        <section className="bg-[#131313] border-t border-[#444748] py-16">
          <div className="px-6 md:px-16 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div className="space-y-4 max-w-2xl">
                <span className="font-label-caps text-xs text-[#8e9192] tracking-widest uppercase">
                  Asset Library
                </span>
                <h2 className="font-display-lg text-4xl text-white uppercase leading-tight">
                  Premium Customization Artwork
                </h2>
                <p className="text-[#8e9192] text-sm max-w-xl">
                  Select from our exclusive inventory of vector graphics, badges, and brand marks. Jump straight into the customizer and test these premium presets on any blank canvas.
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-4">
              {DEMO_STICKERS.map(sticker => (
                <div key={sticker.id} className="group relative bg-[#1c1b1b] border border-[#2a2a2a] p-4 flex flex-col items-center justify-center gap-3 aspect-square hover:border-white transition-all cursor-pointer overflow-hidden">
                  <div className="w-full h-full flex items-center justify-center p-2 relative z-10 transition-transform group-hover:scale-110">
                    <PremiumImage src={sticker.url} alt={sticker.label} className="w-full object-contain pointer-events-none" style={{ filter: 'drop-shadow(0px 4px 12px rgba(0,0,0,0.5))' }} />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-[#131313] to-transparent pointer-events-none opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="block text-[8px] sm:text-[9px] text-white font-mono text-center uppercase truncate leading-tight mt-1">
                      {sticker.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* INQUIRY SUBMISSIONS HISTORY (IF ANY EXIST) */}
        {inquiries.length > 0 && (
          <section className="bg-[#0e0e0e] border-t border-[#444748] py-12">
            <div className="px-6 md:px-16 mx-auto">
              <h4 className="font-display-lg text-xl text-white uppercase tracking-wider mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#8e9192]" />
                <span>Submitted Design Requests ({inquiries.length})</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="bg-[#1c1b1b] border border-[#444748] p-4 text-xs space-y-2 relative">
                    <span className="absolute top-3 right-3 bg-green-950 text-green-400 border border-green-800 px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-widest">
                      Processing
                    </span>
                    <p className="text-[#8e9192] font-mono">ID: {inq.id}</p>
                    <p className="text-white font-bold uppercase">{inq.name} ({inq.email})</p>
                    <div className="bg-[#131313] p-2 border border-[#2a2a2a] space-y-1">
                      <p><span className="text-[#8e9192]">Apparel:</span> <span className="text-white font-semibold">{inq.apparelType}</span></p>
                      <p><span className="text-[#8e9192]">Qty Run:</span> <span className="text-white font-semibold">{inq.quantity} items</span></p>
                      <p><span className="text-[#8e9192]">Color:</span> <span className="text-white font-semibold">{inq.colorPreference}</span></p>
                    </div>
                    {inq.notes && (
                      <p className="text-[#8e9192] line-clamp-2 bg-[#1c1b1b] py-1 italic">
                        "{inq.notes}"
                      </p>
                    )}
                    <p className="text-[10px] text-[#646464]">{inq.date}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* BRUTALIST CALL TO ACTION SECTION */}
        <section id="about" className="py-24 bg-[#0e0e0e] border-t border-[#444748] relative overflow-hidden">
          <div className="absolute inset-0 bg-radial-gradient from-white/5 to-transparent pointer-events-none opacity-20" />
          <div className="px-6 md:px-16 text-center max-w-4xl mx-auto space-y-8 relative z-10">
            <span className="font-label-caps text-xs text-[#8e9192] tracking-widest uppercase block">
              {t.readyForDeparture}
            </span>
            <h2 className="font-display-xl text-5xl sm:text-7xl md:text-8xl text-white uppercase leading-[0.85] tracking-tighter">
              {t.launchProject}
            </h2>
            <p className="text-sm md:text-base text-[#c4c7c8] leading-relaxed max-w-2xl mx-auto">
              {t.ctaInquiry}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <button
                onClick={() => setIsInquiryOpen(true)}
                className="bg-white text-[#131313] px-10 py-5 font-label-caps text-sm uppercase hover:bg-transparent hover:text-white border-2 border-white transition-all duration-300 w-full sm:w-auto font-bold tracking-widest"
              >
                {t.inquiryBtn}
              </button>
              <button
                onClick={() => {
                  const shop = document.getElementById('shop');
                  if (shop) shop.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-transparent text-white px-10 py-5 font-label-caps text-sm uppercase border-2 border-white hover:bg-white hover:text-[#131313] transition-all duration-300 w-full sm:w-auto font-bold tracking-widest"
              >
                {t.viewNetwork}
              </button>
            </div>
          </div>
        </section>

      </main>
      } />
      </Routes>

      {/* COMPONENT FOOTER */}
      <footer className="bg-[#0e0e0e] border-t border-[#444748]">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 md:px-16 py-12 gap-8 mx-auto relative z-10">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <div className="font-display-lg text-2xl text-white uppercase tracking-wider mb-2">
              {t.brandName}
            </div>
            <p className="text-xs text-[#c4c7c8] max-w-xs leading-relaxed">
              © {new Date().getFullYear()} Nixon Studio® Custom Apparel. All Rights Reserved. Heavyweight print production and threadworks.
            </p>
          </div>
          <nav className="flex flex-wrap justify-center gap-6">
            <button onClick={(e) => e.preventDefault()} className="font-label-caps text-xs text-[#c4c7c8] hover:text-white underline transition-colors uppercase">
              Privacy Policy
            </button>
            <button onClick={(e) => e.preventDefault()} className="font-label-caps text-xs text-[#c4c7c8] hover:text-white underline transition-colors uppercase">
              Terms of Service
            </button>
            <span className="font-label-caps text-xs text-white font-bold hover:underline cursor-pointer uppercase">
              Designer Portal
            </span>
          </nav>
        </div>
      </footer>

      {/* DRAWERS & MODALS OVERLAYS */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        language={language}
        wishlistStrList={wishlist}
        allProducts={allProducts}
        onRemoveItem={toggleWishlist}
        onProductClick={handleProductClick}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        language={language}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToInquiry={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true); // Open premium UPI QR Transaction panel
        }}
      />

      <InquiryForm
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        language={language}
        onSubmit={handleInquirySubmit}
        cartSummary={getCartSummary()}
        user={isNormalUser ? normalUserDetails : null}
      />

      {/* UPI QR TRANSACTION CHECKOUT MODAL OVERLAY */}
      {isCheckoutOpen && (
        <CheckoutModal
          user={isNormalUser ? normalUserDetails : null}
          language={language}
          cartItems={cart}
          onClose={() => setIsCheckoutOpen(false)}
          onOrderPlaced={() => {
            saveCartToStorage([]); // Securely clear client cart on placement
            loadDynamicProducts(); // Refresh dynamic products database instantly
          }}
        />
      )}

    </div>
  );
}
