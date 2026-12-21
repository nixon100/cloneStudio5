import React from 'react';
import PremiumImage from "./PremiumImage";
import { X, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { TRANSLATIONS } from '../data';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'fr';
  wishlistStrList: string[];
  allProducts: Product[];
  onRemoveItem: (id: string) => void;
  onProductClick: (product: Product) => void;
}

export default function WishlistDrawer({
  isOpen,
  onClose,
  language,
  wishlistStrList,
  allProducts,
  onRemoveItem,
  onProductClick
}: WishlistDrawerProps) {
  const t = TRANSLATIONS[language];

  if (!isOpen) return null;

  const getWishlistItems = () => {
    return wishlistStrList.map(id => allProducts.find(p => p.id === id)).filter(Boolean) as Product[];
  };

  const items = getWishlistItems();

  return (
    <>
      <div 
        className="fixed inset-0 bg-[#000] bg-opacity-70 z-[60] backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className={`fixed top-0 right-0 h-full w-full sm:w-[450px] bg-[#131313] shadow-2xl z-[70] transform transition-transform duration-300 ease-in-out border-l border-[#2a2a2a] flex flex-col font-sans ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        <div className="flex justify-between items-center px-6 py-5 border-b border-[#2a2a2a] bg-[#0e0e11]">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-mono text-[#8e9192] block mb-1">
              Personal Archive
            </span>
            <h2 className="font-display-lg text-2xl uppercase tracking-wider text-white">
              Wishlist
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-[#1c1b1b] rounded-full transition-colors border border-[#444748] text-[#8e9192] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#8e9192] space-y-4">
              <Heart className="w-12 h-12 opacity-50" />
              <p className="font-mono text-xs text-center">Your archive holds zero records.</p>
              <button 
                onClick={onClose}
                className="mt-4 text-[10px] uppercase tracking-widest border border-[#444748] px-4 py-2 hover:text-white hover:border-white transition-colors"
              >
                Scan Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div 
                  key={item.id} 
                  className="flex gap-4 border border-[#444748] bg-[#1c1b1b] hover:border-white transition-colors cursor-pointer"
                  onClick={() => {
                    onProductClick(item);
                    onClose();
                  }}
                >
                  <PremiumImage 
                    src={((item.galleryImages && item.galleryImages.length > 0) ? item.galleryImages[0] : ((item.colorImages && item.colors && item.colors.length > 0 && item.colorImages[item.colors[0]] && item.colorImages[item.colors[0]][0]) ? item.colorImages[item.colors[0]][0] : (item.images && item.images.length > 0 ? item.images[0] : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop')))} 
                    alt={item.name} 
                    className="w-24 h-24 object-cover border-r border-[#444748]"
                  />
                  <div className="flex-1 flex flex-col justify-between py-2 pr-3">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="font-label-caps text-[10px] text-[#8e9192] tracking-widest uppercase">
                          {item.category}
                        </span>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveItem(item.id);
                          }}
                          className="text-[#8e9192] hover:text-white p-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <h4 className="text-white text-xs font-bold uppercase mt-1">{item.name}</h4>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="font-mono text-xs text-white">₹{item.price}</span>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onProductClick(item);
                          onClose();
                        }}
                        className="text-[10px] flex items-center gap-1 uppercase tracking-widest text-[#8e9192] hover:text-white"
                      >
                        <ShoppingBag className="w-3 h-3" /> View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
