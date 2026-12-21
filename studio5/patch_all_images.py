import os
import re

premium_img_component = """import React, { useState, useEffect } from 'react';

export default function PremiumImage({ src, alt, className, style, ...props }: any) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setLoaded(false); }, [src]);
  
  // if no src, just return normal img
  if (!src) return <img src={src} alt={alt} className={className} style={style} {...props} />;

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      className={`${className || ''} transition-all duration-700 ease-out ${loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'}`}
      style={style}
      {...props}
    />
  );
}
"""

with open('src/components/PremiumImage.tsx', 'w') as f:
    f.write(premium_img_component)

def patch_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    # If already using PremiumImage from local scope, remove it
    content = re.sub(r'const PremiumImage = \([^)]+\) => \{[^{}]*\{[^{}]*\}[^}]*\};\n*', '', content)
    
    # Add import
    if 'import PremiumImage from' not in content:
        # Find first import
        content = re.sub(r'(import [^\n]+\n)', r'\1import PremiumImage from "./PremiumImage";\n', content, count=1)

    # Replace <img with <PremiumImage
    # careful with self closing vs explicit close
    content = re.sub(r'<img\b', r'<PremiumImage', content)
    content = re.sub(r'</img>', r'</PremiumImage>', content)

    with open(filepath, 'w') as f:
        f.write(content)

targets = [
    'src/components/CartDrawer.tsx',
    'src/components/WishlistDrawer.tsx',
    'src/components/UserPortal.tsx',
    'src/components/CheckoutModal.tsx',
    'src/components/ProductCard.tsx',
    'src/components/ProductPage.tsx'
]

for t in targets:
    try:
        patch_file(t)
        print(f"Patched {t}")
    except Exception as e:
        print(f"Error on {t}: {e}")

