import re

with open('src/components/AdminPortal.tsx', 'r') as f:
    content = f.read()

# Add Trash2 to imports
content = content.replace('Plus, Clock, Search, Send, Loader2', 'Plus, Clock, Search, Send, Loader2, Trash2')

# Add handleDeleteCoupon
delete_handler = """
  const handleDeleteCoupon = async (code: string) => {
    if (!window.confirm(`Are you sure you want to delete coupon ${code}?`)) return;
    try {
      const res = await fetch(`/api/coupons/${code}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchAdminData();
      } else {
        alert('Failed to delete coupon');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting coupon');
    }
  };

  // Handler to create coupon code
"""
content = content.replace('  // Handler to create coupon code', delete_handler)

# Modify coupon map
old_map = """              {coupons.map((c) => (
                <div key={c.code} className="bg-black/40 border border-white/5 rounded p-3.5 flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-white text-[13px] tracking-wider block bg-[#1c1b20] py-1 px-2.5 border border-white/10 rounded inline-block">
                      {c.code}
                    </span>
                    <span className="text-[10px] text-[#8e9192] block mt-1 font-sans">
                      Type: {c.discountType === 'Percentage' ? `${c.value}% Off Basket Total` : `₹${c.value} Fixed Reduction`}
                    </span>
                  </div>
                  <span className="text-[9px] bg-green-500/15 text-green-400 font-bold px-2 py-0.5 rounded border border-green-500/20 uppercase">
                    Active
                  </span>
                </div>
              ))}"""

new_map = """              {coupons.map((c) => (
                <div key={c.code} className="bg-black/40 border border-white/5 rounded p-3.5 flex justify-between items-center">
                  <div>
                    <span className="font-mono font-bold text-white text-[13px] tracking-wider block bg-[#1c1b20] py-1 px-2.5 border border-white/10 rounded inline-block">
                      {c.code}
                    </span>
                    <span className="text-[10px] text-[#8e9192] block mt-1 font-sans">
                      Type: {c.discountType === 'Percentage' ? `${c.value}% Off Basket Total` : `₹${c.value} Fixed Reduction`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] bg-green-500/15 text-green-400 font-bold px-2 py-0.5 rounded border border-green-500/20 uppercase">
                      Active
                    </span>
                    <button 
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="text-[#8e9192] hover:text-red-500 transition-colors"
                      title="Delete Coupon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}"""

if old_map in content:
    content = content.replace(old_map, new_map)
else:
    print("WARNING: MAP STRING NOT FOUND!")

with open('src/components/AdminPortal.tsx', 'w') as f:
    f.write(content)

print("Patched AdminPortal.tsx")
