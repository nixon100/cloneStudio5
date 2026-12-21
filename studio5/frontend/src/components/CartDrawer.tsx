import { X, Trash2, Plus, Minus, FileSpreadsheet } from 'lucide-react';
import PremiumImage from "./PremiumImage";
import { CartItem } from '../types';
import { TRANSLATIONS } from '../data';
import { getOptimizedUrl } from '../utils/imageOptimizer';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'fr';
  cart: CartItem[];
  onUpdateQuantity: (id: string, color: string, size: string, change: number) => void;
  onRemoveItem: (id: string, color: string, size: string) => void;
  onProceedToInquiry: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  language,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToInquiry
}: CartDrawerProps) {
  const t = TRANSLATIONS[language];
  const subtotal = cart.reduce((sum, item) => sum + (item.customDesign?.totalPrice ?? item.product.price) * item.quantity, 0);
  const shippingCost = subtotal > 1500 ? 0 : (subtotal > 0 ? 50 : 0);
  const totalAmount = subtotal + shippingCost;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-[#0e0e0edb] backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#131313] border-l border-[#444748] shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 border-b border-[#444748] flex items-center justify-between">
            <h2 className="text-xl font-display-lg text-white uppercase tracking-wider flex items-center gap-2">
              <span>{t.cartTitle}</span>
              <span className="text-xs font-sans text-[#8e9192] uppercase font-normal">
                ({cart.reduce((sum, item) => sum + item.quantity, 0)} items)
              </span>
            </h2>
            <button 
              onClick={onClose}
              className="p-1 rounded text-[#8e9192] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="p-4 rounded-full bg-[#1c1b1b] border border-[#444748]">
                  <X className="w-8 h-8 text-[#8e9192]" />
                </div>
                <p className="text-[#8e9192] font-sans text-sm">{t.cartEmpty}</p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div 
                  key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}-${idx}`} 
                  className="flex gap-4 border-b border-[#2a2a2a] pb-6"
                >
                  <div className="flex flex-col gap-2 shrink-0">
                    {item.customDesign?.previewImage ? (
                      <div className="relative group">
                        <PremiumImage 
                          src={getOptimizedUrl(item.customDesign.previewImage, 150, 150)} 
                          alt="3D Preview" 
                          className="w-20 h-20 object-cover border border-[#444748] rounded bg-[#0e0e11] transition-all duration-300"
                        />
                        <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                          <span className="text-[8px] font-bold text-white uppercase tracking-wider">3D</span>
                        </div>
                      </div>
                    ) : null}
                    
                    {(item.customDesign?.layout2DPreview || item.customDesign?.dataUrl) ? (
                      <div className="relative group">
                        <PremiumImage 
                          src={getOptimizedUrl(item.customDesign.layout2DPreview || item.customDesign.dataUrl, 150, 150)} 
                          alt="2D Layout" 
                          className="w-20 h-20 object-contain border border-[#444748] rounded bg-[#18181c] transition-all duration-300"
                        />
                        <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                          <span className="text-[8px] font-bold text-white uppercase tracking-wider">2D</span>
                        </div>
                      </div>
                    ) : null}
                    
                    {!item.customDesign && (
                      <PremiumImage 
                        src={getOptimizedUrl(((item.product.galleryImages && item.product.galleryImages.length > 0) ? item.product.galleryImages[0] : ((item.product.colorImages && item.product.colorImages[item.selectedColor] && item.product.colorImages[item.selectedColor][0]) ? item.product.colorImages[item.selectedColor][0] : (item.product.images && item.product.images.length > 0 ? item.product.images[0] : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'))), 150, 150)} 
                        alt={item.product.name} 
                        className="w-20 h-20 object-cover border border-[#444748] transition-all duration-300"
                      />
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="text-white font-bold text-sm leading-tight uppercase font-sans">
                          {item.product.name}
                        </h4>
                        <span className="text-white text-sm font-semibold ml-2">
                          ${(item.customDesign?.totalPrice ?? item.product.price).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[#8e9192] text-xs mt-1">
                        {t.color}: <span className="text-white">{item.selectedColor}</span> | {t.size}: <span className="text-white">{item.selectedSize}</span>
                      </p>

                      {/* Explicitly mapping custom positions/previews */}
                      {item.customDesign && (
                        <div className="mt-2 p-2 border border-blue-500/20 bg-blue-900/10 rounded-md">
                          <p className="text-[10px] text-blue-400 font-mono uppercase tracking-wider mb-1 font-bold">Custom Print Details</p>
                          {item.customDesign.layouts && Object.entries(item.customDesign.layouts).map(([side, stickers]) => {
                             if (!stickers || (stickers as any).length === 0) return null;
                             return (
                               <div key={side} className="text-[9px] text-[#8e9192] mb-1">
                                 <span className="text-white capitalize font-semibold">{side} Face:</span>
                                 <ul className="pl-2 mt-0.5 space-y-0.5 border-l border-white/10 ml-1">
                                   {(stickers as any).map((st: any, i: number) => (
                                      <li key={st.id || i} className="font-mono">
                                        Layer {i + 1}: x:{Math.round(st.x || 0)}, y:{Math.round(st.y || 0)}, w:{Math.round(st.width || 0)}, h:{Math.round(st.height || 0)}
                                      </li>
                                   ))}
                                 </ul>
                               </div>
                             );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center bg-[#1c1b1b] border border-[#444748]">
                        <button 
                          onClick={() => onUpdateQuantity(item.product.id, item.selectedColor, item.selectedSize, -1)}
                          className="p-1 px-2.5 text-[#8e9192] hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm text-white font-semibold">
                          {item.quantity}
                        </span>
                        <button 
                          onClick={() => onUpdateQuantity(item.product.id, item.selectedColor, item.selectedSize, 1)}
                          className="p-1 px-2.5 text-[#8e9192] hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button 
                        onClick={() => onRemoveItem(item.product.id, item.selectedColor, item.selectedSize)}
                        className="p-1.5 text-[#8e9192] hover:text-red-400 transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Footer */}
          {cart.length > 0 && (
            <div className="p-6 bg-[#161616] border-t border-[#444748] space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between text-[#8e9192] text-sm">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-[#8e9192] text-sm pb-2 border-b border-[#444748]">
                  <span>Shipping</span>
                  <span>{shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}</span>
                </div>
                <div className="flex justify-between items-center text-white pt-2">
                  <span className="font-label-caps text-xs text-[#8e9192] tracking-widest uppercase">Est. Order Value</span>
                  <span className="text-2xl font-semibold">₹{totalAmount}</span>
                </div>
              </div>
              <p className="text-xs text-[#8e9192] leading-normal font-sans">
                NIXON STUDIO runs physical screen printing, embroidery, and customization. Proceed to submit your selection as a detailed mockup request.
              </p>
              <button 
                onClick={onProceedToInquiry}
                className="w-full bg-white text-[#131313] hover:bg-[#131313] hover:text-white border-2 border-white font-label-caps text-sm uppercase py-4 tracking-widest transition-all font-bold flex items-center justify-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.checkoutInquire}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
