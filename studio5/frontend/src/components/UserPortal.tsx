import React, { useState, useEffect } from 'react';
import PremiumImage from "./PremiumImage";
import { Link } from 'react-router-dom';
import { Package, Heart, User as UserIcon, MapPin, LogOut, Loader2, Plus, Trash2 } from 'lucide-react';
import { Product, Inquiry, Order } from '../types';
import { fetchUserData, updateUserData, Address as AddressType } from '../userDatastore';
import { apiUrl, resolveMediaUrl } from '../config/api';

interface UserPortalProps {
  user: { uid: string; name: string; email: string | null; photoURL: string | null } | null;
  onLogout: () => void;
  allProducts: Product[];
  orders: Inquiry[];
  wishlistIds: string[];
}

export default function UserPortal({ user, onLogout, allProducts, orders, wishlistIds }: UserPortalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'account' | 'address'>('orders');
  
  const [addresses, setAddresses] = useState<AddressType[]>([]);
  const [newAddress, setNewAddress] = useState<AddressType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accountName, setAccountName] = useState(user?.name || '');
  const [showSavedMsg, setShowSavedMsg] = useState(false);
  const [cartOrders, setCartOrders] = useState<Order[]>([]);

  useEffect(() => {
    const handleTabChange = (e: CustomEvent) => {
      if (['orders', 'wishlist', 'account', 'address'].includes(e.detail)) {
        setActiveTab(e.detail as any);
      }
    };
    window.addEventListener('change-user-tab', handleTabChange as EventListener);
    return () => window.removeEventListener('change-user-tab', handleTabChange as EventListener);
  }, []);

  useEffect(() => {
    if (user?.email) {
       fetch(apiUrl(`/api/orders/user/${user.email}`))
         .then(res => res.json())
         .then(data => {
            if (Array.isArray(data)) setCartOrders(data);
         })
         .catch(err => console.error(err));
    }

    if (user?.uid) {
      fetchUserData(user.uid).then((data) => {
        let loadedAddresses: AddressType[] = [];
        if (data && data.addresses) {
          loadedAddresses = data.addresses;
        } else if (data && data.address && data.address.street) {
          loadedAddresses = [{ ...data.address, id: 'legacy' } as AddressType];
        }
        setAddresses(loadedAddresses);
        if (data.name) {
          setAccountName(data.name);
        }
        setLoading(false);
      });
    }
  }, [user]);

  const handleSaveAccountDetails = async () => {
    if (!user) return;
    setSaving(true);
    await updateUserData(user.uid, { name: accountName });
    setSaving(false);
    setShowSavedMsg(true);
    setTimeout(() => setShowSavedMsg(false), 3000);
  };

  const handleSaveAddress = async () => {
    if (!user || !newAddress) return;
    setSaving(true);
    
    const addressToSave = { ...newAddress, id: Date.now().toString() };
    const updatedAddresses = [...addresses, addressToSave];
    
    await updateUserData(user.uid, { addresses: updatedAddresses });
    setAddresses(updatedAddresses);
    setNewAddress(null);
    setSaving(false);
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    setSaving(true);
    const updatedAddresses = addresses.filter(a => a.id !== id);
    await updateUserData(user.uid, { addresses: updatedAddresses });
    setAddresses(updatedAddresses);
    setSaving(false);
  };


  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Cancelled' })
      });
      if (res.ok) {
        setCartOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Cancelled' } : o));
      } else {
        alert("Failed to cancel order");
      }
    } catch (e) {
      console.error(e);
      alert("Error canceling order");
    }
  };

  if (!user) return null;


  const TABS = [
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'account', label: 'Account Details', icon: UserIcon },
    { id: 'address', label: 'Address', icon: MapPin },
  ] as const;

  const wishlistProducts = allProducts.filter(p => wishlistIds.includes(p.id));

  return (
    <div id="user-portal" className="py-12 border-t border-[#444748] mt-12 bg-[#131414] relative z-20">
      <div className="max-w-7xl mx-auto px-6 md:px-16">
        <h2 className="text-3xl font-medium tracking-tighter mb-8 font-sans text-white">Personal Atelier</h2>
        
        <div className="flex flex-col md:flex-row gap-8">
          {/* SidebarNavigation */}
          <div className="w-full md:w-64 shrink-0 space-y-2">
            <div className="p-4 bg-[#18181c] border border-[#444748] mb-4">
              <p className="text-xs text-[#8e9192] uppercase tracking-widest font-mono mb-1">Authenticated</p>
              <p className="text-sm text-white font-bold truncate">{user.name}</p>
              <p className="text-[#8e9192] text-xs truncate">{user.email}</p>
            </div>

            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors border-l-2 ${
                    activeTab === tab.id
                      ? 'border-white bg-[#1a1b1b] text-white'
                      : 'border-transparent text-[#8e9192] hover:bg-[#1a1b1b]/50 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors border-l-2 border-transparent text-red-500 hover:bg-red-500/10 mt-4"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 bg-[#18181c] border border-[#444748] min-h-[400px] p-6 lg:p-10">
            {activeTab === 'orders' && (
              <div className="animate-fade-in space-y-6">
                <h3 className="text-xl font-medium text-white mb-6 font-mono tracking-wider uppercase">Order History</h3>
                
                {orders.length === 0 && cartOrders.length === 0 ? (
                  <div className="border border-dashed border-[#444748] p-12 text-center flex flex-col items-center justify-center text-[#8e9192]">
                    <Package className="w-8 h-8 mb-4 opacity-50" />
                    <p className="text-sm">No recent orders found.</p>
                    <button onClick={() => {document.getElementById('shop')?.scrollIntoView({behavior: 'smooth'})}} className="mt-4 px-6 py-2 bg-white text-black text-xs font-bold tracking-widest uppercase transition-colors hover:bg-gray-200">
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {cartOrders.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="text-xs text-[#8e9192] uppercase tracking-widest font-mono">Cart Orders</h4>
                        {cartOrders.map((co) => (
                           <div key={co.id} className="bg-[#131414] border border-[#444748] p-4 flex flex-col sm:flex-row gap-4 items-start justify-between">
                             <div className="flex-1 space-y-2">
                               <p className="text-[#8e9192] text-[10px] font-mono leading-none tracking-widest uppercase border-b border-white/5 pb-2 mb-2">ID: {co.id} | Date: {co.date}</p>
                               {co.items.map((item, idx) => (
                               <div key={idx} className="flex gap-3 mt-2">
                                   <div className="flex flex-col gap-2 shrink-0">
                                     {(item.customDesign?.layout2DPreview || item.customDesign?.dataUrl) ? (
                                       <a href={resolveMediaUrl(item.customDesign.layout2DPreview || item.customDesign.dataUrl)} target="_blank" rel="noopener noreferrer" className="relative group block cursor-zoom-in">
                                         <PremiumImage 
                                           src={item.customDesign.layout2DPreview || item.customDesign.dataUrl} 
                                           alt="2D Layout" 
                                           className="w-16 h-16 object-contain border border-[#444748] rounded bg-[#18181c] hover:opacity-80 transition-opacity"
                                         />
                                         <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                                           <span className="text-[7px] font-bold text-white uppercase tracking-wider">2D</span>
                                          </div>
                                        </a>
                                      ) : (
                                       <Link to={`/product/${item.product.id}`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor, orderProduct: item.product }} className="block group">
                                         <PremiumImage 
                                           src={item.customDesign?.previewImage || item.product.colorImages?.[item.selectedColor]?.[0] || item.product.galleryImages?.[0] || item.product.images?.[0] || (item.product as any).image || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'} 
                                           className="w-16 h-16 object-cover border border-[#444748] rounded bg-[#0e0e11] group-hover:opacity-80 transition-opacity" 
                                           alt="Item" 
                                         />
                                       </Link>
                                     )}
                                   </div>
                                   <div>
                                      <Link to={`/product/${item.product.id}`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor, orderProduct: item.product }} className="text-white font-bold text-xs uppercase tracking-wider hover:underline block">{item.product.name} (x{item.quantity})</Link>
                                      <p className="text-[#8e9192] text-[10px]">Color: {item.selectedColor} | Size: {item.selectedSize}</p>
                                      
                                      {item.customDesign && item.customDesign.layouts && (
                                        <div className="mt-2 p-1.5 border border-white/10 bg-black/50 rounded">
                                          <p className="text-[9px] text-[#8e9192] font-mono uppercase font-bold mb-1 border-b border-[#2a2a2a] pb-1">Custom Coordinates</p>
                                          {Object.entries(item.customDesign.layouts).map(([side, stickers]) => {
                                            if (!stickers || (stickers as any).length === 0) return null;
                                            return (
                                               <div key={side} className="text-[8px] text-[#8e9192]">
                                                 <span className="text-white capitalize leading-none block mt-1">{side} Layer:</span>
                                                 <ul className="pl-2 space-y-0.5 border-l border-[#2a2a2a]">
                                                   {(stickers as any).map((st: any, i: number) => (
                                                      <li key={i} className="font-mono">
                                                        L{i+1}: X:{Math.round(st.x||0)} Y:{Math.round(st.y||0)} W:{Math.round(st.width||0)} H:{Math.round(st.height||0)}
                                                      </li>
                                                   ))}
                                                 </ul>
                                               </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                   </div>
                                 </div>
                               ))}
                               <div className="text-[10px] font-mono mt-2 pt-2 border-t border-white/5 text-[#8e9192]">
                                 <p>Total: <strong className="text-white">₹{co.items.reduce((sum, item) => sum + ((item.customDesign?.totalPrice ?? item.product.price) * item.quantity), 0)}</strong> | Method: {co.paymentMethod}</p>
                                 {co.trackingNumber && <p className="text-green-400 mt-1">Tracking: {co.trackingNumber}</p>}
                               </div>
                             </div>
                             <div className="shrink-0 space-y-2 mt-2 sm:mt-0 flex flex-col items-end">
                               <div className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest ${
                                 co.status === 'Cancelled' ? 'bg-red-950/50 text-red-400 border border-red-800' :
                                 co.status === 'Shipped' ? 'bg-blue-950/50 text-blue-400 border border-blue-800' :
                                 co.status === 'Approved' || co.status === 'Printing' || co.status === 'Processing' ? 'bg-green-950/50 text-green-400 border border-green-800' :
                                 'bg-yellow-950/50 text-yellow-400 border border-yellow-800'
                               }`}>
                                 {co.status}
                               </div>
                               {!co.paymentVerified && co.status !== 'Cancelled' && (
                                 <div className="text-[10px] text-yellow-500 font-bold tracking-tight">Verifying Payment</div>
                               )}
                               {co.status !== 'Cancelled' && co.status !== 'Shipped' && co.status !== 'Delivered' && co.status !== 'Printing' && co.status !== 'Processing' && (
                                 <button 
                                   onClick={() => handleCancelOrder(co.id)}
                                   className="text-[10px] text-red-400 hover:text-red-300 underline uppercase tracking-widest mt-2"
                                 >
                                   Cancel Order
                                 </button>
                               )}
                             </div>
                           </div>
                        ))}
                      </div>
                    )}
                    
                    {orders.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="text-xs text-[#8e9192] uppercase tracking-widest font-mono">Custom Design Inquiries</h4>
                        {orders.map((o) => (
                           <div key={o.id} className="bg-[#131414] border border-[#444748] p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                             <div>
                               <p className="text-white font-bold uppercase tracking-widest text-sm mb-1">{o.apparelType} ({o.quantity} units)</p>
                               <p className="text-[#8e9192] text-xs font-mono">ID: {o.id} | Date: {o.date}</p>
                               <p className="text-[#8e9192] text-xs mt-1">Color: {o.colorPreference}</p>
                             </div>
                             <div className="shrink-0 bg-yellow-950/50 text-yellow-400 border border-yellow-800 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest">
                               Processing
                             </div>
                           </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            
            {activeTab === 'wishlist' && (
              <div className="animate-fade-in space-y-6">
                <h3 className="text-xl font-medium text-white mb-6 font-mono tracking-wider uppercase">Your Wishlist</h3>
                {wishlistProducts.length === 0 ? (
                  <div className="border border-dashed border-[#444748] p-12 text-center flex flex-col items-center justify-center text-[#8e9192]">
                    <Heart className="w-8 h-8 mb-4 opacity-50" />
                    <p className="text-sm">Your wishlist is currently empty.</p>
                    <p className="text-xs mt-2 opacity-60">Heart items to save them.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {wishlistProducts.map(p => (
                       <div key={p.id} className="bg-[#131414] border border-[#444748] p-4 flex items-center gap-4">
                         <PremiumImage src={p.galleryImages?.[0] || p.images?.[0] || (p as any).image || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'} alt={p.name} className="w-16 h-16 object-cover bg-[#000]" />
                         <div>
                           <p className="text-sm font-bold text-white uppercase">{p.name}</p>
                           <p className="text-xs text-[#8e9192] mb-2">{p.category}</p>
                           <p className="text-sm text-white font-mono">₹{p.price}</p>
                         </div>
                       </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="animate-fade-in space-y-6 max-w-xl">
                <h3 className="text-xl font-medium text-white mb-6 font-mono tracking-wider uppercase">Account Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">Full Name</label>
                    <input 
                      type="text" 
                      value={accountName} 
                      onChange={(e) => setAccountName(e.target.value)} 
                      className="w-full bg-[#131414] border border-[#444748] rounded p-3 text-sm text-white focus:outline-none focus:border-white transition-colors" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">Email Address</label>
                    <input type="email" value={user.email || ''} readOnly className="w-full bg-[#131414]/50 border border-[#444748]/50 rounded p-3 text-sm text-[#8e9192] cursor-not-allowed" />
                  </div>
                  <div className="pt-4 flex items-center gap-4">
                    <button 
                      onClick={handleSaveAccountDetails}
                      disabled={saving}
                      className="px-6 py-3 bg-white text-black text-xs font-bold tracking-widest uppercase transition-colors hover:bg-gray-200 disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : showSavedMsg ? 'Saved!' : 'Save Changes'}
                    </button>
                    {showSavedMsg && <span className="text-sm text-green-400 font-mono tracking-widest animate-fade-in">Profile Updated</span>}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'address' && (
              <div className="animate-fade-in space-y-6 max-w-xl">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-medium text-white font-mono tracking-wider uppercase">Shipping Addresses</h3>
                  {!newAddress && (
                    <button 
                      onClick={() => setNewAddress({ id: '', street: '', city: '', zip: '', country: '' })} 
                      className="text-xs flex items-center gap-1 uppercase tracking-widest text-white border border-white/20 px-3 py-1.5 hover:bg-white/10"
                    >
                      <Plus className="w-3 h-3" /> Add New
                    </button>
                  )}
                </div>

                {loading ? (
                   <div className="flex items-center gap-3 text-[#8e9192]"><Loader2 className="animate-spin w-5 h-5"/> Fetching...</div>
                ) : (
                  <div className="space-y-6">
                    {addresses.length === 0 && !newAddress && (
                      <div className="border border-dashed border-[#444748] p-12 text-center flex flex-col items-center justify-center text-[#8e9192]">
                        <MapPin className="w-8 h-8 mb-4 opacity-50" />
                        <p className="text-sm">No addresses saved.</p>
                      </div>
                    )}

                    {addresses.map((addr) => (
                      <div key={addr.id} className="bg-[#131414] border border-[#444748] p-4 flex justify-between items-start">
                        <div>
                          <p className="text-white text-sm font-medium">{addr.street}</p>
                          <p className="text-[#8e9192] text-xs mt-1">{addr.city}, {addr.zip}</p>
                          <p className="text-[#8e9192] text-xs">{addr.country}</p>
                        </div>
                        <button 
                          onClick={() => handleDeleteAddress(addr.id)} 
                          className="text-red-500 hover:text-red-400 p-2 opacity-50 hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    {newAddress && (
                      <div className="bg-[#18181c] border border-white/10 p-5 space-y-4">
                        <h4 className="text-sm text-white uppercase tracking-widest font-bold">New Address</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="md:col-span-2">
                            <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">Street Address</label>
                            <input type="text" value={newAddress.street} onChange={(e) => setNewAddress({...newAddress, street: e.target.value})} placeholder="123 Main St" className="w-full bg-[#131414] border border-[#444748] rounded p-3 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                          </div>
                          <div>
                            <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">City</label>
                            <input type="text" value={newAddress.city} onChange={(e) => setNewAddress({...newAddress, city: e.target.value})} placeholder="New York" className="w-full bg-[#131414] border border-[#444748] rounded p-3 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                          </div>
                          <div>
                            <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">Postal Code</label>
                            <input type="text" value={newAddress.zip} onChange={(e) => setNewAddress({...newAddress, zip: e.target.value})} placeholder="10001" className="w-full bg-[#131414] border border-[#444748] rounded p-3 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs uppercase tracking-widest font-mono text-[#8e9192] mb-1">Country</label>
                            <input type="text" value={newAddress.country} onChange={(e) => setNewAddress({...newAddress, country: e.target.value})} placeholder="United States" className="w-full bg-[#131414] border border-[#444748] rounded p-3 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button onClick={() => setNewAddress(null)} className="px-6 py-2 border border-white/20 text-white text-xs font-bold tracking-widest uppercase transition-colors hover:bg-white/10">
                            Cancel
                          </button>
                          <button onClick={handleSaveAddress} disabled={saving} className="px-6 py-2 bg-white text-black text-xs font-bold tracking-widest uppercase transition-colors hover:bg-gray-200 flex items-center justify-center min-w-[140px]">
                            {saving ? <Loader2 className="animate-spin w-4 h-4"/> : 'Save Address'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
