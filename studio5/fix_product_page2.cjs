const fs = require('fs');

let ppContent = fs.readFileSync('src/components/ProductPage.tsx', 'utf8');
if (!ppContent.includes('useLocation')) {
  ppContent = ppContent.replace(
    /import React, \{ useState \} from 'react';/g,
    "import React, { useState, useEffect } from 'react';\nimport { useLocation } from 'react-router-dom';"
  );
}

// Replace the signature to add useLocation
const sigToReplace = `}: ProductPageProps) {
  const t = TRANSLATIONS[language];
  const [selectedColor, setSelectedColor] = useState(passedColor || product.colors[0] || 'Core Black');`;

const newSig = `}: ProductPageProps) {
  const location = useLocation();
  const passedColor = location.state?.selectedColor;
  const t = TRANSLATIONS[language];
  const [selectedColor, setSelectedColor] = useState(passedColor || product.colors[0] || 'Core Black');`;

ppContent = ppContent.replace(sigToReplace, newSig);

fs.writeFileSync('src/components/ProductPage.tsx', ppContent);
