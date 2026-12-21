import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, ShieldCheck, MapPin, Loader2 } from 'lucide-react';
import { TRANSLATIONS } from '../data';
import { Inquiry } from '../types';
import { fetchUserData, updateUserData, Address as AddressType } from '../userDatastore';

interface InquiryFormProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'fr';
  onSubmit: (inquiry: Omit<Inquiry, 'id' | 'date'>) => void;
  cartSummary?: string;
  user?: { uid: string; name: string; email: string | null; photoURL: string | null } | null;
}

export default function InquiryForm({
  isOpen,
  onClose,
  language,
  onSubmit,
  cartSummary = '',
  user
}: InquiryFormProps) {
  const t = TRANSLATIONS[language];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [apparelType, setApparelType] = useState('Hoodies');
  const [quantity, setQuantity] = useState(50);
  const [colorPreference, setColorPreference] = useState('Core Black');
  const [notes, setNotes] = useState(cartSummary);
  const [submitted, setSubmitted] = useState(false);
  const [addresses, setAddresses] = useState<AddressType[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [newAddress, setNewAddress] = useState({ street: '', city: '', zip: '', country: '' });
  const [addressLoading, setAddressLoading] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setEmail(user.email || '');
      setAddressLoading(true);
      fetchUserData(user.uid).then(data => {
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
  }, [user, isOpen]);

  // When cartSummary changes, update the notes field
  React.useEffect(() => {
    if (cartSummary) {
      setNotes(prev => prev ? prev : cartSummary);
    }
  }, [cartSummary]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    let finalAddress;
    if (selectedAddressId === 'new') {
      if (!newAddress.street || !newAddress.city || !newAddress.zip || !newAddress.country) {
         alert("Please complete the shipping address.");
         return;
      }
      finalAddress = newAddress;
    } else {
      const selected = addresses.find(a => a.id === selectedAddressId);
      if (!selected) {
        alert("Please select a valid shipping address.");
        return;
      }
      finalAddress = selected;
    }

    if (user && selectedAddressId === 'new') {
      const addressToSave = { ...newAddress, id: Date.now().toString() };
      await updateUserData(user.uid, { addresses: [...addresses, addressToSave] });
    }

    onSubmit({
      name,
      email,
      apparelType,
      quantity,
      colorPreference,
      notes
    });

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setEmail('');
      setNotes('');
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-[#0e0e0edb] backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative bg-[#131313] border border-[#444748] w-full max-w-lg p-6 md:p-8 overflow-y-auto max-h-[90vh] z-10">
        {/* Grain overlay */}
        <div className="absolute inset-0 hero-grain pointer-events-none opacity-5" />

        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="font-label-caps text-[10px] text-[#8e9192] tracking-widest uppercase block mb-1">
              STUDIO PROTOCOL
            </span>
            <h3 className="text-2xl font-display-lg text-white uppercase tracking-tight">
              {t.customInquiryTitle}
            </h3>
            <p className="text-xs text-[#8e9192] mt-1 font-sans">
              {t.customInquirySubtitle}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded text-[#8e9192] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-white stroke-1" />
            <span className="font-display-lg text-xl text-white uppercase">
              {t.successMsg}
            </span>
            <p className="text-xs text-[#8e9192] max-w-sm">
              Our master printer and sewing supervisor are reviewing your requirements. We will finalize your vectorized digital mockup.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 font-sans text-sm relative z-20">
            {/* Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                  {t.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                  {t.emailAddress} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors"
                />
              </div>
            </div>

            {/* Address */}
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
                    className="w-full bg-[#1c1b1b] text-xs text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white"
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
                      className="w-full bg-[#1c1b1b] text-xs text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                      className="w-full bg-[#1c1b1b] text-xs text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      required
                      placeholder="Postal Code"
                      value={newAddress.zip}
                      onChange={(e) => setNewAddress({...newAddress, zip: e.target.value})}
                      className="w-full bg-[#1c1b1b] text-xs text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <input
                      type="text"
                      required
                      placeholder="Country"
                      value={newAddress.country}
                      onChange={(e) => setNewAddress({...newAddress, country: e.target.value})}
                      className="w-full bg-[#1c1b1b] text-xs text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                  {t.apparelTypeLabel}
                </label>
                <select
                  value={apparelType}
                  onChange={(e) => setApparelType(e.target.value)}
                  className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors"
                >
                  <option value="Hoodies">{t.hoodies}</option>
                  <option value="T-Shirts">{t.tshirts}</option>
                  <option value="Caps">{t.caps}</option>
                  <option value="Outerwear">{t.outerwear}</option>
                  <option value="Bottoms">{t.bottoms}</option>
                  <option value="Full Tour Pack">Full Tour Merchandise Pack</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                  {t.customQuantityLabel}
                </label>
                <input
                  type="number"
                  min="12"
                  step="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors"
                />
                <span className="text-[10px] text-[#8e9192] block mt-1">
                  * Minimum setup runs start from 12 items.
                </span>
              </div>
            </div>

            {/* Row 3 */}
            <div>
              <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                Apparel Color Preference
              </label>
              <input
                type="text"
                value={colorPreference}
                onChange={(e) => setColorPreference(e.target.value)}
                placeholder="e.g. Vintage Acid Wash Grey, Crimson, Solid Obsidian"
                className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors placeholder-[#646464]"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-label-caps text-[#c4c7c8] uppercase mb-1.5 font-bold">
                {t.notesLabel}
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detail print coordinates (e.g., Left-Chest embroidery + Jumbo back screenprint). Specify design parameters."
                className="w-full bg-[#1c1b1b] text-white border border-[#444748] rounded p-2.5 focus:outline-none focus:border-white transition-colors placeholder-[#646464]"
              />
            </div>

            {/* Footer with lock */}
            <div className="flex items-center justify-between pt-4 border-t border-[#2a2a2a]">
              <span className="flex items-center gap-1.5 text-xs text-[#8e9192]">
                <ShieldCheck className="w-4 h-4 text-white" />
                <span>Nixon Secure Ink Trust™</span>
              </span>
              <button
                type="submit"
                className="bg-white text-[#131313] hover:bg-transparent hover:text-white border-2 border-white px-6 py-2.5 font-label-caps text-xs uppercase transition-all tracking-wider font-bold flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                {t.submitInquiry}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
