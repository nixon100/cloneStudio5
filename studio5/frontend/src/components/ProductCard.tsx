import React, { useState } from 'react';
import PremiumImage from "./PremiumImage";
import { ShoppingCart, Check, Tag, ChevronLeft, ChevronRight, Heart, Star } from 'lucide-react';
import { Product, CartItem } from '../types';
import { TRANSLATIONS } from '../data';
import { getOptimizedUrl } from '../utils/imageOptimizer';
import { findStandardCartItem } from '../utils/cartState';

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  language: 'en' | 'fr';
  onAddToCart: (product: Product, quantity: number, color: string, size: string) => void;
  onProductClick?: (product: Product, selectedColor?: string) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
  cart?: CartItem[];
  onOpenCart?: () => void;
}


export default function ProductCard({

  product,
  language,
  onAddToCart,
  onProductClick,
  isWishlisted = false,
  onToggleWishlist,
  cart = [],
  onOpenCart
}: ProductCardProps) {
  const t = TRANSLATIONS[language];
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Core Black');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'L');
  const existingCartItem = findStandardCartItem(cart, product.id, selectedColor, selectedSize);
  const isInCart = Boolean(existingCartItem);

  // Multiple Images Carousel state
  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (product.galleryImages && product.galleryImages.length > 0) {
    imagesList = product.galleryImages;
  } else if (product.isCustomizable) {
    const frontImg = product.colorImages?.[selectedColor]?.[0];
    if (frontImg && frontImg.trim() !== '') {
      imagesList = [frontImg];
    } else {
      const allVals = Object.values(product.colorImages || {}).flat().filter(u => u && u.trim() !== '');
      if (allVals.length > 0) imagesList = [allVals[0]];
      else if (product.images && product.images.length > 0) imagesList = [product.images[0]];
    }
  } else {
    // Not customizable
    const colorImgs = product.colorImages?.[selectedColor]?.filter(u => u && u.trim() !== '');
    if (colorImgs && colorImgs.length > 0) {
      imagesList = colorImgs;
    } else if (Array.isArray(product.images) && product.images.filter(u => u && u.trim() !== '').length > 0) {
      imagesList = product.images.filter(u => u && u.trim() !== '');
    } else {
      const allVals = Object.values(product.colorImages || {}).flat().filter(u => u && u.trim() !== '');
      if (allVals.length > 0) imagesList = [allVals[0]];
    }
  }
  
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  // Reset active image index when color changes
  React.useEffect(() => {
    setActiveImgIdx(0);
  }, [selectedColor]);

  const nextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev + 1) % imagesList.length);
  };

  const prevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInCart) {
      onOpenCart?.();
      return;
    }
    onAddToCart(product, 1, selectedColor, selectedSize);
  };
  
  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleWishlist) onToggleWishlist(product.id);
  };

  const avgRating = product.reviews && product.reviews.length > 0
    ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
    : 0;

  const productQuantity = product.colorQuantity && product.colorQuantity[selectedColor] !== undefined 
    ? product.colorQuantity[selectedColor] 
    : (product.quantity !== undefined ? product.quantity : 50);

  const isOutOfStock = productQuantity === 0;
  const isLowStock = productQuantity > 0 && productQuantity <= 10;

  return (
    <div 
      className="group flex flex-col cursor-pointer"
      onClick={() => onProductClick && onProductClick(product, selectedColor)}
    >
      {/* High-End Image Canvas */}
      <div className="relative aspect-[3/5] lg:aspect-[7/10] bg-[#0a0a0a] overflow-hidden border border-white/10 transition-colors duration-500">
        <PremiumImage 
          src={getOptimizedUrl(imagesList[activeImgIdx], 2400, 3600)} 
          alt={product.name} 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-105 pointer-events-none"
        />
        {/* Subtle Vignette/Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-700 pointer-events-none" />
        
        {/* Top Gradient for better text contrast on light images */}
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-black/50 to-transparent opacity-80 pointer-events-none z-10" />

        {/* Elegant Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2 z-20">
          {product.isCustomizable && (
            <span className="text-[9px] font-mono tracking-[0.2em] text-white uppercase bg-black/20 backdrop-blur-md border border-white/10 px-2.5 py-1 drop-shadow-sm">
              Customizable
            </span>
          )}
          {isOutOfStock && (
            <span className="text-[9px] font-mono tracking-[0.2em] text-red-400 uppercase bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1">
              Archived
            </span>
          )}
        </div>

        {/* Minimal Wishlist Icon */}
        <button
          onClick={handleWishlist}
          className="absolute top-4 right-4 z-20 p-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-500 hover:scale-110 drop-shadow-md"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white text-white' : 'text-white'}`} strokeWidth={isWishlisted ? 0 : 1} style={{ filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.5))' }} />
        </button>

        {/* Interactive Image Slider Dots (Hover to switch) */}
        {imagesList.length > 1 && (
          <div className="absolute bottom-5 left-0 w-full flex justify-center gap-1.5 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 hidden lg:flex">
            {imagesList.map((_, dotIdx) => (
              <div
                key={dotIdx}
                onMouseEnter={() => setActiveImgIdx(dotIdx)}
                className={`h-[2px] transition-all duration-300 ${dotIdx === activeImgIdx ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'}`}
              />
            ))}
          </div>
        )}
        
        {/* Desktop Quick Add Bar */}
        <div className="absolute bottom-0 left-0 w-full translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] z-30 hidden lg:block">
          <div className="bg-[#111]/80 backdrop-blur-xl border-t border-white/10 p-4 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-mono tracking-[0.2em] text-white/50 uppercase">Size</span>
              <div className="flex gap-2.5">
                {product.sizes.map(size => (
                  <button
                    key={size}
                    onClick={(e) => { e.stopPropagation(); setSelectedSize(size); }}
                    className={`text-[10px] font-mono transition-colors ${selectedSize === size ? 'text-white border-b border-white' : 'text-white/40 hover:text-white'}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`w-full py-3 text-[9px] font-mono tracking-[0.2em] uppercase transition-colors border flex items-center justify-center gap-1.5 ${
                isInCart ? 'bg-green-500 text-black border-green-500 hover:bg-green-400 font-bold' : isOutOfStock ? 'bg-transparent text-white/30 border-white/10 cursor-not-allowed' : 'bg-transparent text-white border-white/20 hover:bg-white hover:text-black hover:border-white'
              }`}
            >
              {isInCart && <Check className="w-3 h-3" />}
              {isInCart ? 'In Bag · View Cart' : isOutOfStock ? 'Unavailable' : 'Quick Add'}
            </button>
          </div>
        </div>
      </div>

      {/* Typography-led Details Section */}
      <div className="pt-4 pb-2 flex flex-col gap-2 px-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[9px] font-mono tracking-[0.3em] text-white/40 uppercase">
              {product.category}
            </span>
            <h3 className="font-sans text-[13px] text-white/90 group-hover:text-white transition-colors leading-snug tracking-wide">
              {product.name}
            </h3>
          </div>
          <span className="font-mono text-[12px] tracking-widest text-white whitespace-nowrap pt-0.5">
            ₹{product.price}
          </span>
        </div>

        {/* Actions & Sub-info */}
        <div className="flex items-center justify-between mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-1.5">
            {product.colors.map(color => (
              <div
                key={color}
                onClick={(e) => { e.stopPropagation(); setSelectedColor(color); }}
                className={`w-2 h-2 rounded-full transition-all ${
                  selectedColor === color ? 'ring-1 ring-offset-2 ring-offset-[#131313] ring-white/80 scale-100' : 'hover:scale-110 opacity-70 hover:opacity-100'
                }`}
                style={{ 
                  backgroundColor: product.patternUrl ? 'transparent' : ((product.colorHexes && product.colorHexes[color]) || '#ffffff'),
                  backgroundImage: product.patternUrl ? `url(${product.patternUrl})` : 'none',
                  backgroundSize: 'cover',
                  backgroundBlendMode: 'normal'
                }}
                title={color}
              />
            ))}
          </div>
          <span className="text-[9px] font-mono tracking-widest text-white/40 hidden lg:block">
            {product.sizes.length} SIZES
          </span>
        </div>
        
        {/* Mobile Quick Add (Only visible on mobile) */}
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className={`w-full mt-3 py-3 text-[9px] font-mono tracking-[0.2em] uppercase transition-all lg:hidden border flex items-center justify-center gap-1.5 ${
            isInCart ? 'bg-green-500 text-black border-green-500 font-bold' : isOutOfStock ? 'bg-transparent text-white/30 border-white/10 cursor-not-allowed' : 'bg-transparent text-white/70 border-white/20 active:bg-white active:text-black'
          }`}
        >
          {isInCart && <Check className="w-3 h-3" />}
          {isInCart ? 'In Bag · View Cart' : isOutOfStock ? 'Unavailable' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
}
