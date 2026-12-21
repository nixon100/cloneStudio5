import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

# Replace <Link to={`/product/${item.product.id}`} with <Link to={`/product/${item.product.id}`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor }}
content = content.replace(
    '`} className="relative group block">',
    '`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor }} className="relative group block">'
)

content = content.replace(
    '`} className="block group">',
    '`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor }} className="block group">'
)

content = content.replace(
    '`} className="text-white font-bold text-xs uppercase tracking-wider hover:underline block">',
    '`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor }} className="text-white font-bold text-xs uppercase tracking-wider hover:underline block">'
)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)
