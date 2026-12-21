const fs = require('fs');
let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');

// Target the slice(1, 3) map block
content = content.replace(
  /alt=\{\`\$\{product\.name\} view \$\{idx \+ 2\}\`\}\s+className="w-full h-full object-cover"/g,
  'alt={`${product.name} view ${idx + 2}`}\n                      className="w-full h-full object-cover scale-[1.3] object-top"'
);

// Target the slice(3) map block
content = content.replace(
  /alt=\{\`\$\{product\.name\} view \$\{idx \+ 4\}\`\}\s+className="w-full h-full object-cover"/g,
  'alt={`${product.name} view ${idx + 4}`}\n                      className="w-full h-full object-cover scale-[1.3] object-top"'
);

fs.writeFileSync('src/components/ProductPage.tsx', content);
