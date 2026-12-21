import React, { useState, useEffect } from 'react';
import PremiumImage from "./PremiumImage";
import { CartItem, Coupon } from '../types';
import { X, Check, CreditCard, Tag, Landmark, ShieldAlert, Sparkles, Send, MapPin, Loader2 } from 'lucide-react';
import { fetchUserData, updateUserData, Address as AddressType } from '../userDatastore';
import { getOptimizedUrl } from '../utils/imageOptimizer';
import { apiUrl } from '../config/api';

interface CheckoutModalProps {
  language: 'en' | 'fr';
  cartItems: CartItem[];
  user?: { uid: string; name: string; email: string | null; photoURL: string | null } | null;
  onClose: () => void;
  onOrderPlaced: () => void;
}

export default function CheckoutModal({ language, cartItems, user, onClose, onOrderPlaced }: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('+91 ');
  const [notes, setNotes] = useState('');
  
  // Transaction ID required as requested
  const [transactionId, setTransactionId] = useState('');
  const [upiReceipt, setUpiReceipt] = useState(''); // Store base64 string
  
  // Address state
  const [addresses, setAddresses] = useState<AddressType[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [newAddress, setNewAddress] = useState({ street: '', city: '', zip: '', country: '' });
  const [addressLoading, setAddressLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name || '');
      setCustomerEmail(user.email || '');
      setAddressLoading(true);
      fetchUserData(user.uid).then(data => {
        if (data.phone) {
          setPhoneNumber(data.phone);
        }
        let loadedAddresses: AddressType[] = [];
        if (data.addresses) {
          loadedAddresses = data.addresses;
        } else if (data.address && data.address.street) {
          loadedAddresses = [{ ...data.address, id: 'legacy' } as AddressType];
        }
        setAddresses(loadedAddresses);
        if (loadedAddresses.length > 0) {
          setSelectedAddressId(loadedAddresses[0].id);
        } else {
          setSelectedAddressId('new');
        }
        setAddressLoading(false);
      });
    } else {
      setSelectedAddressId('new');
    }
  }, [user]);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // S3 states for custom uploads inside the cart items
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [orderComplete, setOrderComplete] = useState(false);

  // Math totals calculation
  const subtotal = cartItems.reduce((sum, item) => sum + ((item.customDesign?.totalPrice ?? item.product.price) * item.quantity), 0);
  
  let discountApplied = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'Percentage') {
      discountApplied = Math.round(subtotal * (appliedCoupon.value / 100));
    } else {
      discountApplied = appliedCoupon.value;
    }
  }

  const subtotalAfterDiscount = subtotal - discountApplied;
  const shippingCost = subtotalAfterDiscount > 1500 ? 0 : 50;
  const finalTotal = Math.max(0, subtotalAfterDiscount + shippingCost);

  // Validate coupon with server at GET /api/coupons
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    
    if (!couponInput.trim()) {
       setCouponError("Please specify a coupon.");
       return;
    }

    try {
      const res = await fetch(apiUrl('/api/coupons'));
      if (res.ok) {
        const coupons: Coupon[] = await res.json();
        const found = coupons.find(c => c.code === couponInput.trim().toUpperCase() && c.isActive);
        
        if (found) {
          setAppliedCoupon(found);
          setCouponSuccess(`Coupon "${found.code}" applied!`);
        } else {
          setCouponError("Invalid or expired coupon code.");
        }
      }
    } catch (err) {
      setCouponError("Error validating coupon code with bank.");
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError('');

    if (!customerName.trim() || !customerEmail.trim() || !phoneNumber.trim() || phoneNumber.trim() === '+91' || !transactionId) {
      setSubmissionError("Please fill out your Name, Email, Phone, and input UPI Transaction ID.");
      return;
    }
    
    if (!/^\d{12}$/.test(transactionId)) {
      setSubmissionError("UPI Transaction ID must be exactly 12 digits (numbers only).");
      return;
    }

    let finalAddress;
    if (selectedAddressId === 'new') {
      if (!newAddress.street.trim() || !newAddress.city.trim() || !newAddress.zip.trim() || !newAddress.country.trim()) {
        setSubmissionError("Please fill out your complete shipping address.");
        return;
      }
      finalAddress = newAddress;
    } else {
      const selected = addresses.find(a => a.id === selectedAddressId);
      if (!selected) {
        setSubmissionError("Please select a valid shipping address.");
        return;
      }
      finalAddress = selected;
    }

    if (cartItems.length === 0) {
      setSubmissionError("No print garments found in checkout basket.");
      return;
    }

    setIsSubmitting(true);

    try {
      const uploadBase64 = async (base64Str: string) => {
        try {
          const res = await fetch(apiUrl('/api/upload'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ base64: base64Str, fileName: `asset-${Date.now()}.png` })
          });
          if (res.ok) {
             const data = await res.json();
             return data.imageUrl;
          }
        } catch (e) {
           console.error('Upload failed', e);
        }
        return base64Str;
      };

      // Create Order items payload mapping exact customizable specifications
      const itemsPayload = await Promise.all(cartItems.map(async item => {
        let customDesignPayload = item.customDesign ? { ...item.customDesign } : undefined;
        
        // Detect if item is customized by reading descriptions or parameters (fallback for older mock carts)
        if (!customDesignPayload && (item.product.category === 'Custom' || item.product.id.startsWith('custom-proj-'))) {
          customDesignPayload = {
            graphicUrl: item.product.images ? item.product.images[0] : (item.product as any).image || '', // Reference simulated AWS S3 address
            scale: 60,
            positionY: 30,
            positionX: 0,
            opacity: 100,
            printStyle: item.product.description.includes('Embroidery') ? 'Embroidery' : 'Puff Ink Screenprint'
          };
        }

        if (customDesignPayload) {
          if (customDesignPayload.previewImage && customDesignPayload.previewImage.startsWith('data:image')) {
            customDesignPayload.previewImage = await uploadBase64(customDesignPayload.previewImage);
          }
          
          if (customDesignPayload.layout2DPreview && customDesignPayload.layout2DPreview.startsWith('data:image')) {
            customDesignPayload.layout2DPreview = await uploadBase64(customDesignPayload.layout2DPreview);
          }
          
          if (customDesignPayload.dataUrl && customDesignPayload.dataUrl.startsWith('data:image')) {
            customDesignPayload.dataUrl = await uploadBase64(customDesignPayload.dataUrl);
          }
          
          if (customDesignPayload.previewImages) {
            customDesignPayload.previewImages = { ...customDesignPayload.previewImages };
            const sideKeys = Object.keys(customDesignPayload.previewImages);
            for (const side of sideKeys) {
               const b64 = (customDesignPayload.previewImages as any)[side];
               if (b64 && b64.startsWith('data:image')) {
                 (customDesignPayload.previewImages as any)[side] = await uploadBase64(b64);
               }
            }
          }

          if (customDesignPayload.stickerOnlyImages) {
            customDesignPayload.stickerOnlyImages = { ...customDesignPayload.stickerOnlyImages };
            const sideKeys = Object.keys(customDesignPayload.stickerOnlyImages);
            for (const side of sideKeys) {
               const b64 = (customDesignPayload.stickerOnlyImages as any)[side];
               if (b64 && b64.startsWith('data:image')) {
                 (customDesignPayload.stickerOnlyImages as any)[side] = await uploadBase64(b64);
               }
            }
          }
        }

        return {
          product: item.product,
          quantity: item.quantity,
          selectedColor: item.selectedColor,
          selectedSize: item.selectedSize,
          customDesign: customDesignPayload
        };
      }));

      let finalUpiReceipt = upiReceipt;
      if (upiReceipt.startsWith('data:image')) {
        finalUpiReceipt = await uploadBase64(upiReceipt);
      }

      const orderPayload = {
        customerName,
        customerEmail,
        phoneNumber,
        shippingAddress: typeof finalAddress === 'string' ? finalAddress : `${finalAddress.street}, ${finalAddress.city}, ${finalAddress.zip}, ${finalAddress.country}`,
        items: itemsPayload,
        subtotal,
        discountApplied,
        shippingCost,
        total: finalTotal,
        couponCode: appliedCoupon?.code,
        transactionId: transactionId.trim().toUpperCase(),
        upiReceipt: finalUpiReceipt,
        notes: notes || "Standard print checkout execution."
      };

      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      if (res.ok) {
        if (user && selectedAddressId === 'new') {
          const addressToSave = { ...newAddress, id: Date.now().toString() };
          await updateUserData(user.uid, { addresses: [...addresses, addressToSave] });
        }
        setOrderComplete(true);
        setTimeout(() => {
          onOrderPlaced();
          onClose();
        }, 3000);
      } else {
        const errVal = await res.json();
        setSubmissionError(errVal.error || "Order validation rejected by system.");
      }
    } catch (err: any) {
      setSubmissionError(err.message || "Error submitting order payload.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-[#18181c] border border-white/10 rounded-lg max-w-lg w-full p-6 md:p-8 space-y-6 relative max-h-[90vh] overflow-y-auto shadow-2xl">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-white/5 pb-4">
          <div>
            <span className="font-mono text-xs text-green-400 block uppercase">Nixon Workshop Checkout</span>
            <h3 className="text-xl font-display-lg text-white uppercase tracking-tight mt-0.5">UPI Payment settlements</h3>
          </div>
          <button onClick={onClose} className="text-[#8e9192] hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {orderComplete ? (
          <div className="text-center py-10 space-y-4">
            <div className="w-16 h-16 bg-green-500/10 border-2 border-green-500 text-green-500 flex items-center justify-center rounded-full mx-auto animate-bounce">
              <Check className="w-8 h-8" />
            </div>
            <h4 className="text-xl font-bold text-white uppercase">ORDER PLACED SUCCESSFULLY!</h4>
            <div className="text-xs text-[#8e9192] max-w-xs mx-auto leading-relaxed">
              <p>Your transaction ID has been securely logged.</p>
              <p className="mt-2 text-green-400">An email confirmation has been sent to your email address: {customerEmail}.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Basket summary */}
            <div className="bg-[#0e0e11] border border-white/5 p-4 rounded text-xs space-y-2">
              <span className="text-[10px] font-mono text-[#8e9192] block uppercase tracking-wider">Checkout Order Basket:</span>
              <div className="max-h-48 overflow-y-auto space-y-3 pr-2">
                {cartItems.map((item, id) => (
                  <div key={id} className="flex flex-col gap-2 text-[#c4c7c8] bg-black/40 p-2 rounded border border-white/5">
                    <div className="flex gap-3 justify-between items-center">
                      <div className="flex gap-2 items-center">
                        <PremiumImage 
                          src={getOptimizedUrl((item.customDesign?.layout2DPreview || item.customDesign?.dataUrl || item.customDesign?.previewImage || ((item.product.galleryImages && item.product.galleryImages.length > 0) ? item.product.galleryImages[0] : ((item.product.colorImages && item.product.colorImages[item.selectedColor] && item.product.colorImages[item.selectedColor][0]) ? item.product.colorImages[item.selectedColor][0] : (item.product.images && item.product.images.length > 0 ? item.product.images[0] : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop')))) as string, 100, 100)} 
                          alt={item.product.name} 
                          className="w-10 h-10 object-contain bg-[#18181c] border border-[#444748] rounded-sm shrink-0"
                        />
                        <div className="flex flex-col">
                          <span className="max-w-[180px] text-xs font-bold text-white">{item.product.name} (×{item.quantity})</span>
                          <span className="text-[10px] text-[#8e9192]">Color: {item.selectedColor} | Size: {item.selectedSize}</span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">₹{((item.customDesign?.totalPrice ?? item.product.price) * item.quantity).toFixed(2)}</span>
                    </div>
                    {item.customDesign?.layouts && Object.entries(item.customDesign.layouts).some(([_, st]) => (st as any)?.length > 0) && (
                      <div className="pl-14">
                        <div className="p-1.5 border border-white/10 bg-[#0a0a0c] rounded">
                          <p className="text-[9px] text-[#8e9192] font-mono uppercase font-bold mb-1 border-b border-[#2a2a2a] pb-1">Position Coordinates</p>
                          {Object.entries(item.customDesign.layouts).filter(([_, stickers]) => (stickers as any)?.length > 0).map(([side, stickers]) => (
                             <div key={side} className="text-[8px] text-[#8e9192] mb-1">
                               <span className="text-white capitalize block">{side} Surface:</span>
                               <ul className="pl-2 space-y-[1px] border-l border-[#2a2a2a]">
                                 {(stickers as any).map((st: any, i: number) => (
                                    <li key={i} className="font-mono">
                                      Layer {i+1}: X:{Math.round(st.x||0)} Y:{Math.round(st.y||0)} W:{Math.round(st.width||0)} H:{Math.round(st.height||0)}
                                    </li>
                                 ))}
                               </ul>
                             </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="border-t border-white/5 pt-2 flex flex-col font-bold text-white mt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-sm text-[#8e9192]">
                  <span>Shipping Cost:</span>
                  <span className="font-mono">{shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}</span>
                </div>
              </div>
            </div>

            {/* UPI QR Code section */}
            <div className="bg-[#141418] border border-white/10 rounded-lg p-4 space-y-4 text-center">
              <div>
                <span className="text-[10px] text-green-400 font-mono uppercase tracking-widest block">SECURE UPI RESOLVER GATEWAY</span>
                <span className="text-xs text-[#8e9192] block mt-1">Scan QR code using GPay, PhonePe, Paytm or UPI applications</span>
              </div>

              {/* Actual QR code image */}
              <div className="w-40 h-40 bg-white p-1 mx-auto relative flex flex-col justify-center border-4 border-black/80 rounded shadow-md group overflow-hidden">
                <PremiumImage src="/payments/IMG_1276 3.jpg" alt="UPI QR Code" className="w-full h-full object-cover" />
              </div>

              <div className="text-xs text-[#e5e2e1] space-y-1">
                <p>Merchant UPI Address: <strong className="text-white select-all">6381513860@kotakbank</strong></p>
                <p className="text-[10px] text-[#8e9192]">Store operator: NIXON APPAREL STUDIO®</p>
              </div>
            </div>

            {/* Coupon Code Panel */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Insert promotion coupon (e.g. STUDIO30)..."
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="bg-[#0e0e11] text-xs text-white border border-white/10 rounded px-3 py-2 flex-1 focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                className="bg-[#2a2a2e] text-xs font-bold text-white py-2 px-4 border border-white/10 rounded hover:bg-white hover:text-black transition-colors uppercase tracking-wider font-label-caps shrink-0"
              >
                Apply
              </button>
            </form>

            {couponError && <p className="text-[11px] text-red-500 font-sans">⚠ {couponError}</p>}
            {couponSuccess && <p className="text-[11px] text-green-500 font-sans">✓ {couponSuccess}</p>}

            {/* Price overview */}
            <div className="bg-black/20 p-2.5 rounded text-xs space-y-1 font-mono text-[#8e9192]">
              {appliedCoupon && (
                <p className="flex justify-between">
                  <span>Coupon Deduction applied:</span>
                  <span className="text-green-400">-₹{discountApplied}</span>
                </p>
              )}
              {shippingCost > 0 && (
                <p className="flex justify-between">
                  <span>Shipping:</span>
                  <span className="text-[#8e9192]">+₹{shippingCost}</span>
                </p>
              )}
              <p className="flex justify-between border-t border-white/5 pt-1.5 font-bold text-white">
                <span>Settlement Total Amount:</span>
                <span className="text-white font-bold text-[14px]">₹{finalTotal}</span>
              </p>
            </div>

            {/* Client Info & transaction input form */}
            <form onSubmit={handleSubmitOrder} className="space-y-4 border-t border-white/5 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] font-bold uppercase block">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-[#8e9192] font-bold uppercase block">Your Email</label>
                  <input
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-[10px] text-[#8e9192] font-bold uppercase block">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 "
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                />
              </div>

              {/* Shipping Address */}
              <div className="space-y-3 pt-2">
                <label className="text-[10px] text-[#8e9192] font-bold uppercase block flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Shipping Address
                  {addressLoading && <Loader2 className="w-3 h-3 animate-spin ml-2" />}
                </label>
                
                {addresses.length > 0 && (
                  <div className="space-y-2 mb-4">
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                    >
                      {addresses.map(a => (
                        <option key={a.id} value={a.id}>{a.street}, {a.city}, {a.zip}</option>
                      ))}
                      <option value="new">+ Add New Address</option>
                    </select>
                  </div>
                )}

                {selectedAddressId === 'new' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1">
                      <input
                        type="text"
                        required
                        placeholder="Street Address"
                        value={newAddress.street}
                        onChange={(e) => setNewAddress({...newAddress, street: e.target.value})}
                        className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <input
                        type="text"
                        required
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                        className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <input
                        type="text"
                        required
                        placeholder="Postal Code"
                        value={newAddress.zip}
                        onChange={(e) => setNewAddress({...newAddress, zip: e.target.value})}
                        className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <input
                        type="text"
                        required
                        placeholder="Country"
                        value={newAddress.country}
                        onChange={(e) => setNewAddress({...newAddress, country: e.target.value})}
                        className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none focus:border-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Transaction lock input */}
              <div className="space-y-1">
                <label className="text-[10px] text-green-400 font-bold uppercase block flex items-center gap-1">
                  <span>12-Digit UPI Transaction ID</span>
                  <span className="text-[#8e9192] text-[9px] lowercase font-normal">(Required to verify payment)</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  minLength={12}
                  placeholder="e.g. 987654321012"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  className="w-full bg-[#0e0e11] text-xs text-white border border-green-500/30 rounded p-2.5 font-mono focus:outline-none focus:border-green-500 placeholder-green-900"
                />
              </div>

              {/* UPI Receipt Upload */}
              <div className="space-y-1 pt-1">
                <label className="text-[10px] text-green-400 font-bold uppercase block flex items-center gap-1">
                  <span>Upload UPI Payment Screenshot</span>
                  <span className="text-[#8e9192] text-[9px] lowercase font-normal">(Optional but recommended)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setUpiReceipt(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full bg-[#0e0e11] text-xs text-white border border-white/10 rounded p-2 focus:outline-none file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-white file:text-black file:font-bold file:cursor-pointer"
                />
                {upiReceipt && (
                  <div className="mt-2 text-xs text-green-400 font-mono">Screenshot attached successfully.</div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-[#8e9192] font-semibold uppercase block">Custom Workshop Notes</label>
                <input
                  type="text"
                  placeholder="e.g., custom modifications, embroidery thread options..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-[#0e0e11] text-xs text-[#e5e2e1] border border-white/10 rounded p-2 focus:outline-none"
                />
              </div>

              {submissionError && <p className="text-xs text-red-500 font-sans">⚠ {submissionError}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-white text-black py-3 font-bold uppercase text-xs font-label-caps tracking-widest hover:bg-black hover:text-white hover:border hover:border-white transition-all transition-colors mt-2"
              >
                {isSubmitting ? 'PROCESSING...' : `PLACE ORDER // ₹${finalTotal}`}
              </button>

              <div className="text-[9px] text-[#8e9192] font-mono text-center flex items-center justify-center gap-1.5 mt-2">
                <Landmark className="w-3 h-3 text-white" />
                <span>Payments are securely verified.</span>
              </div>
            </form>

          </div>
        )}

      </div>
    </div>
  );
}
