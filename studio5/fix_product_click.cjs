const fs = require('fs');

// Fix ProductCard.tsx
let pcContent = fs.readFileSync('src/components/ProductCard.tsx', 'utf8');
pcContent = pcContent.replace(
  /onProductClick\?: \(product: Product\) => void;/g,
  'onProductClick?: (product: Product, selectedColor?: string) => void;'
);
pcContent = pcContent.replace(
  /onClick=\{\(\) => onProductClick && onProductClick\(product\)\}/g,
  'onClick={() => onProductClick && onProductClick(product, selectedColor)}'
);
fs.writeFileSync('src/components/ProductCard.tsx', pcContent);

// Fix App.tsx
let appContent = fs.readFileSync('src/App.tsx', 'utf8');
appContent = appContent.replace(
  /const handleProductClick = \(product: Product\) => \{(\s*)navigate\(\`\/product\/\$\{product\.id\}\`\);(\s*)\};/g,
  'const handleProductClick = (product: Product, selectedColor?: string) => { navigate(`/product/${product.id}`, { state: { selectedColor } }); };'
);
fs.writeFileSync('src/App.tsx', appContent);

// Fix ProductPage.tsx
let ppContent = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');
if (!ppContent.includes('useLocation')) {
  ppContent = ppContent.replace(
    /import React, \{ useState, useEffect \} from 'react';/g,
    "import React, { useState, useEffect } from 'react';\nimport { useLocation } from 'react-router-dom';"
  );
}

// Inside ProductPage function:
// we need to set initial color to location.state.selectedColor
ppContent = ppContent.replace(
  /export default function ProductPage\(\{ product, language, onBack, onAddToCart, wishlist, onToggleWishlist, handleCustomizeProduct \}: ProductPageProps\) \{/g,
  `export default function ProductPage({ product, language, onBack, onAddToCart, wishlist, onToggleWishlist, handleCustomizeProduct }: ProductPageProps) {\n  const location = useLocation();\n  const passedColor = location.state?.selectedColor;`
);

ppContent = ppContent.replace(
  /const \[selectedColor, setSelectedColor\] = useState\(product\.colors\[0\] \|\| 'Core Black'\);/g,
  `const [selectedColor, setSelectedColor] = useState(passedColor || product.colors[0] || 'Core Black');`
);

fs.writeFileSync('src/components/ProductPage.tsx', ppContent);
