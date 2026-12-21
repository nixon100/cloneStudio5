const fs = require('fs');

let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');

// Replace top padding
content = content.replace(/pt-\[220px\] md:pt-\[180px\]/g, 'pt-[120px] md:pt-[100px]');
content = content.replace(/lg:top-\[160px\]/g, 'lg:top-[120px]');

// Find imagesList logic and replace it
const oldImagesListLogic = `  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (product.colorImages && product.colorImages[selectedColor] && product.colorImages[selectedColor].length > 0) {
    imagesList = product.colorImages[selectedColor];
  } else if (product.images && product.images.length > 0) {
    imagesList = product.images;
  } else if (product.galleryImages && product.galleryImages.length > 0) {
    imagesList = product.galleryImages;
  }`;

const newImagesListLogic = `  let imagesList = ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'];
  
  if (product.galleryImages && product.galleryImages.length > 0) {
    imagesList = product.galleryImages;
  } else if (product.isCustomizable) {
    const frontImg = product.colorImages?.[selectedColor]?.[0];
    if (frontImg && frontImg.trim() !== '') {
      imagesList = [frontImg];
    } else {
      const allVals = Object.values(product.colorImages || {}).flat().filter(u => u && u.trim() !== '');
      if (allVals.length > 0) imagesList = [allVals[0]];
      else if (product.images && product.images.length > 0) imagesList = [product.images[0]];
    }
  } else {
    // Not customizable
    const colorImgs = product.colorImages?.[selectedColor]?.filter(u => u && u.trim() !== '');
    if (colorImgs && colorImgs.length > 0) {
      imagesList = colorImgs;
    } else if (Array.isArray(product.images) && product.images.filter(u => u && u.trim() !== '').length > 0) {
      imagesList = product.images.filter(u => u && u.trim() !== '');
    } else {
      const allVals = Object.values(product.colorImages || {}).flat().filter(u => u && u.trim() !== '');
      if (allVals.length > 0) imagesList = [allVals[0]];
    }
  }`;

content = content.replace(oldImagesListLogic, newImagesListLogic);
fs.writeFileSync('src/components/ProductPage.tsx', content);
