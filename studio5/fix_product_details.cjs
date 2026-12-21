const fs = require('fs');
let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');

// 1. Remove max-h and overflow-y-auto from right column
content = content.replace(
  /className="lg:sticky lg:top-\[120px\] max-h-\[calc\(100vh-140px\)\] overflow-y-auto pr-2 custom-scrollbar pb-12"/g,
  'className="lg:sticky lg:top-[120px] pb-12"'
);

// 2. Add zoom to the grid images (using scale-150 or similar)
// Let's modify the aspect ratio to match the main image (4/5) and add scale to simulate detail shots if they want it "like this" (zoomed in).
content = content.replace(
  /<div key=\{idx\} className="w-full aspect-square bg-\[#131313\] overflow-hidden">/g,
  '<div key={idx} className="w-full aspect-[4/5] bg-[#131313] overflow-hidden">'
);

// We want to add scale-150 or scale-125 to the images in the sub-grid to make them look like detail shots
content = content.replace(
  /alt=\{\`\$\{product\.name\} view \$\{idx \+ 2\}\`\}\n\s*className="w-full h-full object-cover"/g,
  'alt={`${product.name} view ${idx + 2}`}\n                      className="w-full h-full object-cover scale-150 object-center"'
);

content = content.replace(
  /alt=\{\`\$\{product\.name\} view \$\{idx \+ 4\}\`\}\n\s*className="w-full h-full object-cover"/g,
  'alt={`${product.name} view ${idx + 4}`}\n                      className="w-full h-full object-cover scale-150 object-center"'
);

fs.writeFileSync('src/components/ProductPage.tsx', content);
