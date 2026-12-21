import re

with open('server.ts', 'r') as f:
    content = f.read()

old_order_mapping = """      const newOrders = items.map((item: any, index: number) => ({
        id: `ns-order-${Date.now()}-${index + 1}`,
        customerName,
        customerEmail,
        phoneNumber,
        shippingAddress,
        items: [item],
        subtotal: item.product.price * item.quantity,
        discountApplied: 0,
        total: item.product.price * item.quantity,"""

new_order_mapping = """      const newOrders = items.map((item: any, index: number) => {
        const itemPrice = item.customDesign?.totalPrice ?? item.product.price;
        return {
        id: `ns-order-${Date.now()}-${index + 1}`,
        customerName,
        customerEmail,
        phoneNumber,
        shippingAddress,
        items: [item],
        subtotal: itemPrice * item.quantity,
        discountApplied: 0,
        total: itemPrice * item.quantity,"""

content = content.replace(old_order_mapping, new_order_mapping)

with open('server.ts', 'w') as f:
    f.write(content)
