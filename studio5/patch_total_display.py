import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

old_total = '<p>Total: <strong className="text-white">₹{co.total}</strong> | Method: {co.paymentMethod}</p>'
new_total = '<p>Total: <strong className="text-white">₹{co.items.reduce((sum, item) => sum + ((item.customDesign?.totalPrice ?? item.product.price) * item.quantity), 0)}</strong> | Method: {co.paymentMethod}</p>'

content = content.replace(old_total, new_total)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)


with open('src/components/AdminPortal.tsx', 'r') as f:
    content = f.read()

old_admin_total = '<span className="text-white font-bold">₹{order.total}</span>'
new_admin_total = '<span className="text-white font-bold">₹{order.items.reduce((sum, item) => sum + ((item.customDesign?.totalPrice ?? item.product.price) * item.quantity), 0)}</span>'

content = content.replace(old_admin_total, new_admin_total)

with open('src/components/AdminPortal.tsx', 'w') as f:
    f.write(content)
