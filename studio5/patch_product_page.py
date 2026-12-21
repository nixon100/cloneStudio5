import re

with open('src/components/ProductPage.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'const passedColor = location.state?.selectedColor;',
    'const passedColor = location.state?.selectedColor;\n  const customDesign = location.state?.customDesign;'
)

old_images = """  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (product.galleryImages && product.galleryImages.length > 0) {"""

new_images = """  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (customDesign && (customDesign.layout2DPreview || customDesign.dataUrl)) {
    imagesList = [customDesign.layout2DPreview || customDesign.dataUrl];
  } else if (product.galleryImages && product.galleryImages.length > 0) {"""

content = content.replace(old_images, new_images)

with open('src/components/ProductPage.tsx', 'w') as f:
    f.write(content)
