import re

with open('src/components/ApparelCustomizer.tsx', 'r') as f:
    content = f.read()

old_use_effect = """  useEffect(() => {
    if (initialProductId) {
      const p = customProducts.find(prod => prod.id === initialProductId);
      if (p) {
        setSelectedProduct(p);
        if (initialColor && p.colorHexes && p.colorHexes[initialColor]) {
          setSelectedColor(p.colorHexes[initialColor]);
        } else if (p.colorHexes && p.colors.length > 0) {
          setSelectedColor(p.colorHexes[p.colors[0]] || '#ffffff');
        } else if (p.colors.length > 0) {
          setSelectedColor(p.colors[0]);
        }
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0]);
        }
      }
    }
  }, [initialProductId, initialColor, allProducts]);"""

new_use_effect = """  useEffect(() => {
    if (initialProductId) {
      const p = customProducts.find(prod => prod.id === initialProductId);
      if (p) {
        setSelectedProduct(p);
        if (initialColor && p.colorHexes && p.colorHexes[initialColor]) {
          setSelectedColor(p.colorHexes[initialColor]);
        } else if (p.colorHexes && p.colors.length > 0) {
          setSelectedColor(p.colorHexes[p.colors[0]] || '#ffffff');
        } else if (p.colors.length > 0) {
          setSelectedColor(p.colors[0]);
        }
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0]);
        }
      }
    } else {
      // Find the amber gold product from the database by name or ID
      const defaultProduct = customProducts.find(prod => prod.name.includes('Amber Gold')) || customProducts.find(p => p.id === 'ns-amber-gold') || customProducts[0];
      if (defaultProduct && defaultProduct.id !== selectedProduct?.id) {
        setSelectedProduct(defaultProduct);
        if (defaultProduct.colorHexes && defaultProduct.colors.length > 0) {
          setSelectedColor(defaultProduct.colorHexes[defaultProduct.colors[0]] || '#ffffff');
        } else if (defaultProduct.colors.length > 0) {
          setSelectedColor(defaultProduct.colors[0]);
        }
        if (defaultProduct.sizes && defaultProduct.sizes.length > 0) {
          setSelectedSize(defaultProduct.sizes[0]);
        }
      }
    }
  }, [initialProductId, initialColor, allProducts]);"""

content = content.replace(old_use_effect, new_use_effect)

with open('src/components/ApparelCustomizer.tsx', 'w') as f:
    f.write(content)
