const fs = require('fs');
let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');

content = content.replace(
  /className="lg:col-span-7 flex flex-col gap-4"/g,
  'className="lg:col-span-7 flex flex-col"'
);

content = content.replace(
  /className="grid grid-cols-2 gap-4"/g,
  'className="grid grid-cols-2"'
);

content = content.replace(
  /className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 ease-out"/g,
  'className="w-full h-full object-cover"'
);

content = content.replace(
  /className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out"/g,
  'className="w-full h-full object-cover"'
);

fs.writeFileSync('src/components/ProductPage.tsx', content);
