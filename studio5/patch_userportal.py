import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

# Add handleCancelOrder
handler = """
  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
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
"""
content = content.replace("  if (!user) return null;", handler)


# Update cartOrders rendering
old_status_div = """                             <div className="shrink-0 space-y-2 mt-2 sm:mt-0 flex flex-col items-end">
                               <div className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest ${
                                 co.status === 'Shipped' ? 'bg-blue-950/50 text-blue-400 border border-blue-800' :
                                 co.status === 'Approved' || co.status === 'Printing' || co.status === 'Processing' ? 'bg-green-950/50 text-green-400 border border-green-800' :
                                 'bg-yellow-950/50 text-yellow-400 border border-yellow-800'
                               }`}>
                                 {co.status}
                               </div>
                               {!co.paymentVerified && (
                                 <div className="text-[10px] text-yellow-500 font-bold tracking-tight">Verifying Payment</div>
                               )}
                             </div>"""

new_status_div = """                             <div className="shrink-0 space-y-2 mt-2 sm:mt-0 flex flex-col items-end">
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
                               {co.status !== 'Cancelled' && co.status !== 'Shipped' && co.status !== 'Delivered' && (
                                 <button 
                                   onClick={() => handleCancelOrder(co.id)}
                                   className="text-[10px] text-red-400 hover:text-red-300 underline uppercase tracking-widest mt-2"
                                 >
                                   Cancel Order
                                 </button>
                               )}
                             </div>"""

content = content.replace(old_status_div, new_status_div)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)

print("Patched UserPortal.tsx")
