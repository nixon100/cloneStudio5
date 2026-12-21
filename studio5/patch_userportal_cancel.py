import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

old_cond = "{co.status !== 'Cancelled' && co.status !== 'Shipped' && co.status !== 'Delivered' && ("
new_cond = "{co.status !== 'Cancelled' && co.status !== 'Shipped' && co.status !== 'Delivered' && co.status !== 'Printing' && co.status !== 'Processing' && ("

content = content.replace(old_cond, new_cond)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)

print("Updated cancel condition")
