const fs = require('fs');
const content = `import React, { useState } from 'react';
import { ChevronLeft, ShoppingCart, Star, Heart, Check, Tag, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { Product } from '../types';
import { TRANSLATIONS } from '../data';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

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
  const [openAccordion, setOpenAccordion] = useState<string | null>('description');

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
      await addDoc(collection(db, 'products', product.id, 'reviews'), {
        author: reviewAuthor,
        rating: reviewRating,
        comment: reviewComment,
        date: serverTimestamp()
      });
      
      setReviewAuthor('');
      setReviewRating(5);
      setReviewComment('');
      setShowReviewForm(false);
      refreshProduct();
    } catch (error) {
      console.error("Error submitting review:", error);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const avgRating = product.reviews && product.reviews.length > 0
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length
    : 0;

  const toggleAccordion = (id: string) => {
    setOpenAccordion(openAccordion === id ? null : id);
  };

  return (
    <div className="bg-[#131313] min-h-screen text-[#e5e2e1] pt-[220px] md:pt-[160px] px-4 md:px-12 lg:px-16 mx-auto max-w-[1600px] animate-fade-in pb-24">
      {/* Back button */}
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-xs font-label-caps text-[#8e9192] hover:text-white uppercase tracking-wider mb-8 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Catalog
      </button>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
        {/* Gallery - Large Size */}
        <div className="w-full lg:w-[60%] flex flex-col gap-4">
          {imagesList.map((img, idx) => (
            <div key={idx} className="bg-[#1c1b1b] relative w-full overflow-hidden border border-white/5">
              <img 
                src={img} 
                alt={\`\${product.name} view \${idx + 1}\`} 
                className="w-full h-auto object-cover max-h-[90vh]"
              />
              {idx === 0 && product.isCustomizable && (
                <span className="absolute top-6 right-6 bg-green-500/10 border border-green-500/40 text-green-400 text-xs font-mono tracking-widest px-3 py-1 rounded uppercase backdrop-blur-sm shadow-xl">
                  Customizable
                </span>
              )}
              {idx === 0 && (
                <button
                  onClick={() => onToggleWishlist(product.id)}
                  className="absolute top-6 left-6 bg-[#131313]/90 p-3 rounded-full border border-[#444748] hover:bg-[#2a2a2a] hover:border-white transition-all backdrop-blur-sm shadow-xl"
                >
                  <Heart className={\`w-6 h-6 \${isWishlisted ? 'fill-white text-white' : 'text-[#8e9192]'}\`} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Details & Actions - Sticky Sidebar */}
        <div className="w-full lg:w-[40%] flex flex-col space-y-8 lg:sticky lg:top-[160px] pb-12 self-start">
          <div className="space-y-4 border-b border-[#2a2a2a] pb-8">
            <div className="flex justify-between items-start">
              <span className="font-label-caps text-xs text-[#8e9192] tracking-widest uppercase block">
                {product.category}
              </span>
              {avgRating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-500" />
                  <span className="text-white text-sm font-mono mt-0.5">{avgRating.toFixed(1)} / 5 ({product.reviews?.length || 0})</span>
                </div>
              )}
            </div>
            <h1 className="font-display-lg text-4xl md:text-5xl lg:text-5xl xl:text-6xl text-white uppercase tracking-tight leading-none">
              {product.name}
            </h1>
            <div className="flex items-center gap-4 pt-4">
              <span className="text-3xl font-sans font-bold text-white">\\${product.price.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-8">
            {/* Color Config */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-label-caps text-[#8e9192] uppercase tracking-wider">
                  Select {t.color}
                </span>
                <span className="text-xs text-white font-mono">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map(color => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={\`text-xs font-sans px-5 py-3 border transition-all uppercase tracking-wider \${
                      selectedColor === color 
                        ? 'bg-white text-[#131313] border-white font-bold' 
                        : 'bg-transparent text-[#8e9192] border-[#444748] hover:text-white hover:border-[#8e9192]'
                    }\`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Config */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-label-caps text-[#8e9192] uppercase tracking-wider">
                  Select {t.size}
                </span>
                <span className="text-xs text-white font-mono">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {product.sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={\`min-w-[56px] h-12 text-sm font-sans flex items-center justify-center border transition-all uppercase tracking-wider \${
                      selectedSize === size 
                        ? 'bg-white text-[#131313] border-white font-bold' 
                        : 'bg-transparent text-[#8e9192] border-[#444748] hover:text-white hover:border-[#8e9192]'
                    }\`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-4">
              <div className="flex items-center border border-[#444748] bg-[#1c1b1b]">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-14 h-14 flex items-center justify-center text-[#8e9192] hover:text-white transition-colors text-xl"
                >-</button>
                <div className="w-12 text-center font-mono text-white text-base">{quantity}</div>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-14 h-14 flex items-center justify-center text-[#8e9192] hover:text-white transition-colors text-xl"
                >+</button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={isAdded}
                className={\`flex-1 font-label-caps text-sm uppercase py-4 border transition-all flex items-center justify-center gap-3 tracking-widest font-bold \${
                  isAdded 
                    ? 'bg-green-600 text-white border-green-600' 
                    : 'bg-white text-[#131313] border-white hover:bg-transparent hover:text-white'
                }\`}
              >
                {isAdded ? <Check className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
                <span>{isAdded ? 'Added to Batch' : 'Add to Batch'}</span>
              </button>
            </div>
            
            {product.isCustomizable && onCustomize && (
               <button
                 onClick={() => onCustomize(selectedColor)}
                 className="w-full mt-2 font-label-caps text-sm uppercase py-4 border border-[#444748] text-[#8e9192] bg-[#131414] hover:border-white hover:text-white transition-all flex items-center justify-center gap-3 tracking-widest font-bold shadow-lg"
               >
                 <Sparkles className="w-4 h-4" />
                 <span>Customize This Design</span>
               </button>
            )}
          </div>

          {/* Accordions */}
          <div className="border-t border-[#2a2a2a] mt-8 pt-2">
            {/* Description Accordion */}
            <div className="border-b border-[#2a2a2a]">
              <button 
                onClick={() => toggleAccordion('description')}
                className="w-full flex items-center justify-between py-6 text-left group"
              >
                <span className="font-label-caps text-sm text-white uppercase tracking-widest font-bold group-hover:text-gray-300 transition-colors">Description & Specs</span>
                {openAccordion === 'description' ? <ChevronUp className="w-5 h-5 text-[#8e9192]" /> : <ChevronDown className="w-5 h-5 text-[#8e9192]" />}
              </button>
              <div className={\`overflow-hidden transition-all duration-300 \${openAccordion === 'description' ? 'max-h-[1000px] opacity-100 mb-6' : 'max-h-0 opacity-0'}\`}>
                <p className="text-[#c4c7c8] text-sm leading-relaxed font-sans font-medium whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Additional Info Accordion */}
            {product.additionalInfo && (
              <div className="border-b border-[#2a2a2a]">
                <button 
                  onClick={() => toggleAccordion('additional')}
                  className="w-full flex items-center justify-between py-6 text-left group"
                >
                  <span className="font-label-caps text-sm text-white uppercase tracking-widest font-bold group-hover:text-gray-300 transition-colors">Additional Details</span>
                  {openAccordion === 'additional' ? <ChevronUp className="w-5 h-5 text-[#8e9192]" /> : <ChevronDown className="w-5 h-5 text-[#8e9192]" />}
                </button>
                <div className={\`overflow-hidden transition-all duration-300 \${openAccordion === 'additional' ? 'max-h-[1000px] opacity-100 mb-6' : 'max-h-0 opacity-0'}\`}>
                  <div className="text-[#c4c7c8] text-sm leading-relaxed font-sans whitespace-pre-line">
                    {product.additionalInfo}
                  </div>
                </div>
              </div>
            )}

            {/* Reviews Accordion */}
            <div className="border-b border-[#2a2a2a]">
              <button 
                onClick={() => toggleAccordion('reviews')}
                className="w-full flex items-center justify-between py-6 text-left group"
              >
                <span className="font-label-caps text-sm text-white uppercase tracking-widest font-bold group-hover:text-gray-300 transition-colors">Customer Reviews ({product.reviews?.length || 0})</span>
                {openAccordion === 'reviews' ? <ChevronUp className="w-5 h-5 text-[#8e9192]" /> : <ChevronDown className="w-5 h-5 text-[#8e9192]" />}
              </button>
              <div className={\`overflow-hidden transition-all duration-300 \${openAccordion === 'reviews' ? 'max-h-[2000px] opacity-100 mb-6' : 'max-h-0 opacity-0'}\`}>
                
                <div className="flex justify-between items-center mb-6">
                  <span className="text-xs text-[#8e9192] uppercase tracking-widest font-mono">Global Field Reviews</span>
                  <button 
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="font-label-caps text-[10px] text-white uppercase tracking-widest border border-[#444748] px-4 py-2 hover:border-white transition-all bg-[#1c1b1b]"
                  >
                    {showReviewForm ? 'Cancel Form' : 'Add Review'}
                  </button>
                </div>

                {showReviewForm && (
                  <form onSubmit={handleReviewSubmit} className="bg-[#1c1b1b] border border-[#444748] p-5 mb-8 space-y-4">
                    <h4 className="text-white font-bold uppercase tracking-widest text-xs">Review Entry</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase block">Name</label>
                        <input
                          required
                          type="text"
                          value={reviewAuthor}
                          onChange={(e) => setReviewAuthor(e.target.value)}
                          className="w-full bg-[#131313] text-white border border-[#444748] rounded-none px-3 py-2 text-xs focus:outline-none focus:border-white transition-colors"
                          placeholder="Your name"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase block">Rating</label>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="w-full bg-[#131313] text-white border border-[#444748] rounded-none px-3 py-2 text-xs focus:outline-none focus:border-white transition-colors"
                        >
                          <option value={5}>5 Stars - Elite</option>
                          <option value={4}>4 Stars - High Quality</option>
                          <option value={3}>3 Stars - Acceptable</option>
                          <option value={2}>2 Stars - Suboptimal</option>
                          <option value={1}>1 Star - Defective</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] text-[#8e9192] font-mono tracking-wider uppercase block">Comment</label>
                        <textarea
                          required
                          rows={3}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          className="w-full bg-[#131313] text-white border border-[#444748] rounded-none px-3 py-2 text-xs focus:outline-none focus:border-white transition-colors"
                          placeholder="Your review..."
                        />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isSubmittingReview}
                        className="w-full bg-white text-[#131313] px-4 py-2 font-label-caps text-[10px] uppercase tracking-widest font-bold hover:bg-[#1c1b1b] hover:text-white border border-transparent hover:border-white transition-all disabled:opacity-50 mt-2"
                      >
                        {isSubmittingReview ? 'Submitting...' : 'Submit'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-4">
                  {!product.reviews || product.reviews.length === 0 ? (
                    <div className="border border-dashed border-[#444748] py-8 text-center">
                      <p className="text-[#8e9192] italic font-serif text-xs">No reviews yet.</p>
                    </div>
                  ) : (
                    product.reviews.map((r, i) => (
                      <div key={r.id || i} className="bg-[#1c1b1b] border border-[#2a2a2a] p-4 space-y-3 hover:border-[#444748] transition-colors">
                        <div className="flex justify-between items-start">
                          <span className="text-white font-mono text-xs tracking-tight">{r.author}</span>
                          <div className="flex gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={\`w-2.5 h-2.5 \${i < r.rating ? 'fill-white text-white' : 'fill-transparent text-[#444748]'}\`} />
                            ))}
                          </div>
                        </div>
                        <p className="text-[#c4c7c8] text-xs leading-relaxed">{r.comment}</p>
                        <div className="pt-3 border-t border-[#2a2a2a]/50">
                          <span className="text-[9px] uppercase font-mono text-[#646464] tracking-widest">
                            {new Date(r.date).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        </div>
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
  );
}
`
fs.writeFileSync('src/components/ProductPage.tsx', content);
