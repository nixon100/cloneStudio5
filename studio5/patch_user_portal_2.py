import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'state={{ customDesign: item.customDesign, selectedColor: item.selectedColor }}',
    'state={{ customDesign: item.customDesign, selectedColor: item.selectedColor, orderProduct: item.product }}'
)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)
