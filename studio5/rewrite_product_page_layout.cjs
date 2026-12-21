const fs = require('fs');
const content = `import React, { useState } from 'react';
import { ChevronLeft, ShoppingCart, Star, Heart, Check, Tag, Sparkles, ChevronDown, ChevronUp, Share2 } from 'lucide-react';
import { Product } from '../types';
import { TRANSLATIONS } from '../data';

interface ProductPageProps {
  product: Product;
  language: 'en' | 'fr';
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number, color: string, size: string) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  refreshProduct: () => void;
  onCustomize?: (color: string) => void;
}

export default function ProductPage({
  product,
  language,
  onBack,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  refreshProduct,
  onCustomize
}: ProductPageProps) {
  const t = TRANSLATIONS[language];
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Core Black');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'L');
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('details');

  // Review states
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (product.colorImages && product.colorImages[selectedColor] && product.colorImages[selectedColor].length > 0) {
    imagesList = product.colorImages[selectedColor];
  } else if (product.images && product.images.length > 0) {
    imagesList = product.images;
  } else if (product.galleryImages && product.galleryImages.length > 0) {
    imagesList = product.galleryImages;
  }

  const handleAddToCart = () => {
    onAddToCart(product, quantity, selectedColor, selectedSize);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor || !reviewComment) return;

    setIsSubmittingReview(true);
    try {
      // Mock submit
      setTimeout(() => {
        setReviewAuthor('');
        setReviewRating(5);
        setReviewComment('');
        setShowReviewForm(false);
        refreshProduct();
        setIsSubmittingReview(false);
      }, 1000);
    } catch (error) {
      console.error("Error submitting review:", error);
      setIsSubmittingReview(false);
    }
  };

  const toggleAccordion = (section: string) => {
    setOpenAccordion(openAccordion === section ? null : section);
  };

  const avgRating = product.reviews && product.reviews.length > 0
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length
    : 0;

  return (
    <div className="bg-[#0a0a0a] min-h-screen text-[#e5e2e1] pt-[120px] md:pt-[100px] animate-fade-in pb-24">
      {/* Top Bar */}
      <div className="max-w-[1800px] mx-auto px-6 lg:px-12 mb-8 flex justify-between items-center">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-label-caps text-[#8e9192] hover:text-white uppercase tracking-wider transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Catalog
        </button>
        <div className="flex gap-4">
           <button
             onClick={() => onToggleWishlist(product.id)}
             className="flex items-center gap-2 text-xs font-label-caps text-[#8e9192] hover:text-white uppercase tracking-wider transition-colors"
           >
             <Heart className={\`w-4 h-4 \${isWishlisted ? 'fill-white text-white' : ''}\`} />
             {isWishlisted ? 'Saved' : 'Save'}
           </button>
           <button className="flex items-center gap-2 text-xs font-label-caps text-[#8e9192] hover:text-white uppercase tracking-wider transition-colors">
             <Share2 className="w-4 h-4" />
             Share
           </button>
        </div>
      </div>

      <div className="max-w-[1800px] mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        
        {/* Left: Gallery Column (Span 7) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
           {/* Primary big image */}
           <div className="w-full aspect-[4/5] bg-[#131313] relative overflow-hidden group">
              <img 
                src={imagesList[0]} 
                alt={\`\${product.name} primary\`} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 ease-out"
              />
              {product.isCustomizable && (
                <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md border border-white/10 px-3 py-1.5 text-xs text-white font-mono uppercase tracking-widest flex items-center gap-2">
                  <Sparkles className="w-3 h-3 text-yellow-400" />
                  Customizable
                </div>
              )}
           </div>

           {/* Grid for remaining images */}
           {imagesList.length > 1 && (
             <div className="grid grid-cols-2 gap-4">
               {imagesList.slice(1, 3).map((img, idx) => (
                 <div key={idx} className="w-full aspect-square bg-[#131313] overflow-hidden">
                   <img 
                     src={img} 
                     alt={\`\${product.name} view \${idx + 2}\`} 
                     className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out"
                   />
                 </div>
               ))}
               {imagesList.slice(3).map((img, idx) => (
                 <div key={idx} className="w-full aspect-square bg-[#131313] overflow-hidden">
                   <img 
                     src={img} 
                     alt={\`\${product.name} view \${idx + 4}\`} 
                     className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out"
                   />
                 </div>
               ))}
             </div>
           )}
        </div>

        {/* Right: Checkout & Details Column (Span 5) */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="lg:sticky lg:top-[120px] max-h-[calc(100vh-140px)] overflow-y-auto pr-2 custom-scrollbar pb-12">
            
            {/* Product Header */}
            <div className="mb-8 border-b border-[#2a2a2a] pb-6">
              <span className="font-label-caps text-[10px] text-[#8e9192] tracking-widest uppercase block mb-4 border-b border-[#2a2a2a] pb-4">
                Category: {product.category}
              </span>
              <h1 className="font-display-lg text-4xl xl:text-5xl text-white uppercase tracking-tight leading-none mb-6">
                {product.name}
              </h1>
              
              <div className="flex items-center gap-4 mb-4">
                 <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-xs font-mono text-white">IN STOCK</span>
                 </div>
                 <span className="text-[#8e9192] text-xs font-sans">Ships in 24-48 hours.</span>
              </div>
              
              <div className="flex justify-between items-end mt-6">
                <span className="text-3xl lg:text-4xl font-sans font-bold text-white">\\${product.price.toFixed(2)}</span>
                {avgRating > 0 && (
                  <div className="flex items-center gap-1.5 text-[#8e9192]">
                    <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                    <span className="text-xs font-mono mt-0.5">{avgRating.toFixed(1)} ({product.reviews?.length || 0})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-8 bg-[#131313] border border-[#2a2a2a] p-6 lg:p-8 mb-8">
              {/* Color Config */}
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-[10px] font-label-caps text-[#8e9192] uppercase tracking-widest">
                    Color
                  </span>
                  <span className="text-xs text-white font-mono uppercase">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map(color => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={\`text-[10px] font-mono px-3 py-2 border transition-all uppercase tracking-wider \${
                        selectedColor === color 
                          ? 'bg-white text-black border-white' 
                          : 'bg-transparent text-[#8e9192] border-[#2a2a2a] hover:border-[#8e9192] hover:text-white'
                      }\`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Config */}
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-[10px] font-label-caps text-[#8e9192] uppercase tracking-widest">
                    Size
                  </span>
                  <span className="text-xs text-white font-mono uppercase">{selectedSize}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {product.sizes.map(size => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={\`h-10 text-[11px] font-mono flex items-center justify-center border transition-all uppercase tracking-wider \${
                        selectedSize === size 
                          ? 'bg-white text-black border-white' 
                          : 'bg-transparent text-[#8e9192] border-[#2a2a2a] hover:border-[#8e9192] hover:text-white'
                      }\`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 space-y-3">
                <div className="flex border border-[#2a2a2a]">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-12 h-12 flex items-center justify-center text-[#8e9192] hover:text-white hover:bg-[#1c1b1b] transition-colors"
                  >-</button>
                  <div className="flex-1 flex items-center justify-center font-mono text-white text-sm border-x border-[#2a2a2a]">{quantity}</div>
                  <button 
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-12 h-12 flex items-center justify-center text-[#8e9192] hover:text-white hover:bg-[#1c1b1b] transition-colors"
                  >+</button>
                </div>
                
                <button
                  onClick={handleAddToCart}
                  disabled={isAdded}
                  className={\`w-full h-14 font-label-caps text-xs uppercase transition-all flex items-center justify-center gap-3 tracking-widest font-bold \${
                    isAdded 
                      ? 'bg-green-500 text-black border-green-500' 
                      : 'bg-white text-black hover:bg-gray-200 border-white'
                  }\`}
                >
                  {isAdded ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                  <span>{isAdded ? 'Added' : 'Add to Cart'}</span>
                </button>
              </div>

              {product.isCustomizable && onCustomize && (
                 <button
                   onClick={() => onCustomize(selectedColor)}
                   className="w-full h-12 border border-[#2a2a2a] text-[#8e9192] hover:text-white hover:border-white font-label-caps text-[10px] uppercase transition-all flex items-center justify-center gap-2 tracking-widest"
                 >
                   <Sparkles className="w-3 h-3" />
                   <span>Customize Order</span>
                 </button>
              )}
            </div>

            {/* Accordions (Drop-downs) */}
            <div className="border-t border-[#2a2a2a] mt-8 pt-4">
              {/* Product Details Dropdown */}
              <div className="border-b border-[#2a2a2a]">
                <button 
                  onClick={() => toggleAccordion('details')}
                  className="w-full flex justify-between items-center py-6 text-left group"
                >
                  <span className="font-label-caps text-xs text-white uppercase tracking-widest transition-colors group-hover:text-gray-300">
                    Product Details
                  </span>
                  {openAccordion === 'details' ? (
                    <ChevronUp className="w-4 h-4 text-[#8e9192]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8e9192]" />
                  )}
                </button>
                
                <div className={\`overflow-hidden transition-all duration-300 \${openAccordion === 'details' ? 'max-h-[1000px] opacity-100 pb-6' : 'max-h-0 opacity-0'}\`}>
                  <div className="text-[#c4c7c8] text-sm leading-relaxed font-sans whitespace-pre-line space-y-6">
                    <p>{product.description}</p>
                    {product.additionalInfo && (
                      <div>
                        <h4 className="text-white font-label-caps text-[10px] uppercase tracking-widest mb-3">Specifications</h4>
                        <div className="pl-3 border-l border-[#2a2a2a]">
                          {product.additionalInfo}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Reviews Dropdown */}
              <div className="border-b border-[#2a2a2a]">
                <button 
                  onClick={() => toggleAccordion('reviews')}
                  className="w-full flex justify-between items-center py-6 text-left group"
                >
                  <span className="font-label-caps text-xs text-white uppercase tracking-widest transition-colors group-hover:text-gray-300">
                    Customer Logs ({product.reviews?.length || 0})
                  </span>
                  {openAccordion === 'reviews' ? (
                    <ChevronUp className="w-4 h-4 text-[#8e9192]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8e9192]" />
                  )}
                </button>
                
                <div className={\`overflow-hidden transition-all duration-300 \${openAccordion === 'reviews' ? 'max-h-[2000px] opacity-100 pb-6' : 'max-h-0 opacity-0'}\`}>
                  <div className="flex justify-between items-center mb-6">
                     <span className="text-xs font-mono text-[#8e9192] uppercase tracking-widest">Global Feedback</span>
                     <button 
                        onClick={() => setShowReviewForm(!showReviewForm)}
                        className="font-label-caps text-[10px] text-white uppercase tracking-widest border border-[#444748] px-3 py-1.5 hover:border-white transition-all bg-[#1c1b1b]"
                      >
                        {showReviewForm ? 'Cancel' : 'Write Log'}
                      </button>
                  </div>

                  {showReviewForm && (
                    <form onSubmit={handleReviewSubmit} className="bg-[#131313] border border-[#2a2a2a] p-5 mb-8">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase">Operator ID</label>
                          <input
                            required
                            type="text"
                            value={reviewAuthor}
                            onChange={(e) => setReviewAuthor(e.target.value)}
                            className="w-full bg-transparent text-white border-b border-[#2a2a2a] px-0 py-1 text-sm focus:outline-none focus:border-white transition-colors placeholder:text-[#444748]"
                            placeholder="Name"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase block mb-1">Rating</label>
                          <div className="flex gap-1">
                            {[1,2,3,4,5].map(star => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                className="p-1 hover:scale-110 transition-transform"
                              >
                                <Star className={\`w-5 h-5 \${star <= reviewRating ? 'fill-yellow-400 text-yellow-400' : 'fill-[#2a2a2a] text-[#2a2a2a]'}\`} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase">Assessment Log</label>
                          <textarea
                            required
                            rows={3}
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            className="w-full bg-transparent text-white border-b border-[#2a2a2a] px-0 py-1 text-sm focus:outline-none focus:border-white transition-colors placeholder:text-[#444748] resize-none"
                            placeholder="Share your experience..."
                          />
                        </div>
                        <button 
                          type="submit" 
                          disabled={isSubmittingReview}
                          className="w-full bg-white text-black px-4 py-2 mt-4 font-label-caps text-[10px] uppercase tracking-widest font-bold hover:bg-gray-200 transition-colors disabled:opacity-50"
                        >
                          {isSubmittingReview ? 'Transmitting...' : 'Submit Log'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-6">
                    {!product.reviews || product.reviews.length === 0 ? (
                      <p className="text-[#8e9192] text-xs font-mono text-center py-8 border border-[#2a2a2a] border-dashed">No logs recorded.</p>
                    ) : (
                      product.reviews.map((r, i) => (
                        <div key={r.id || i} className="pb-6 border-b border-[#2a2a2a] last:border-0 last:pb-0">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <div className="flex gap-1 mb-1.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star key={i} className={\`w-3 h-3 \${i < r.rating ? 'fill-yellow-400 text-yellow-400' : 'fill-[#2a2a2a] text-[#2a2a2a]'}\`} />
                                ))}
                              </div>
                              <span className="text-white font-mono text-xs">{r.author}</span>
                            </div>
                            <span className="text-[9px] font-mono text-[#646464] uppercase tracking-widest">
                              {new Date(r.date).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-[#c4c7c8] text-sm leading-relaxed">{r.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
      
      {/* Required style for custom scrollbar in this layout */}
      <style>{\`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #0a0a0a;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #2a2a2a;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #444748;
        }
      \`}</style>
    </div>
  );
}
`;
fs.writeFileSync('src/components/ProductPage.tsx', content);
