import { TextFormatConfig } from './types';

export const encodeSVG = (svg: string) => {
  let process = svg;
  const vbMatch = process.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (vbMatch && !process.includes('width="')) {
    process = process.replace('<svg ', `<svg width="${vbMatch[1]}" height="${vbMatch[2]}" `);
  }
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(process)))}`;
};

const calcW = (t: TextFormatConfig[], mult: number, min: number = 200) => Math.max(min, ...t.map(c => {
  if (c.hidden) return 0;
  const baseW = (c.text||'').length * mult;
  const lsW = (c.text||'').length * (c.letterSpacing || 0) * 1.5; // Add space for letter spacing
  const sW = (c.shadowOffset || 0) + (c.shadowBlur || 0) * 2;
  const bw = (c.borderWidth || 0) * 2;
  return baseW + lsW + sW + bw + 40; // padding
}));

const getPad = (config: TextFormatConfig[]) => {
  let padX = 0;
  let padY = 0;
  for (const c of config) {
     const effect = c.textEffect;
     const shape = c.textShape;
     if (effect === 'neon') { padX = Math.max(padX, 80); padY = Math.max(padY, 80); }
     else if (effect === 'echo' || effect === 'shadow' || effect === 'glitch') { padX = Math.max(padX, 120); padY = Math.max(padY, 120); }
     if (shape === 'arch' || shape === 'wave') { padX = Math.max(padX, 100); padY = Math.max(padY, 200); }
     else if (shape === 'angle' || shape === 'rise') { padY = Math.max(padY, 150); }
  }
  return { x: padX, y: padY };
};

const txt = (config: TextFormatConfig, tDef: Partial<TextFormatConfig>, extras: string = '') => {
  const c = { ...tDef, ...config };
  if (c.hidden || !c.text) return '';
  
  const border = c.borderWidth ? `stroke="${c.borderColor}" stroke-width="${c.borderWidth * 2}"` : '';
  const opacity = c.opacity !== undefined ? c.opacity : 1.0;
  
  // Custom Shadow, skip if effect is shadow or neon to avoid double shadow
  const customShadow = c.shadowColor && c.shadowColor !== 'transparent' && c.textEffect !== 'shadow' && c.textEffect !== 'neon' 
    ? `filter="drop-shadow(${c.shadowOffset}px ${c.shadowOffset}px ${c.shadowBlur}px ${c.shadowColor})"` : '';

  let baseAttr = `font-family="${c.fontFamily}" fill="${c.color}" opacity="${opacity}" letter-spacing="${c.letterSpacing}" ${border} ${customShadow} ${extras}`;
  
  const effect = c.textEffect || 'none';
  const offset = c.effectOffset !== undefined ? c.effectOffset : 50;
  const direction = c.effectDirection !== undefined ? c.effectDirection : -45;
  const shape = c.textShape || 'none';
  
  const fontSizeMatch = extras.match(/font-size="(\d+)"/);
  const fontSize = fontSizeMatch ? parseInt(fontSizeMatch[1]) : 40;
  
  const dx = Math.cos(direction * Math.PI / 180) * (offset / 100 * fontSize * 0.4);
  const dy = Math.sin(direction * Math.PI / 180) * (offset / 100 * fontSize * 0.4);

  const xMatch = extras.match(/x="([^"]+)"/);
  const yMatch = extras.match(/y="([^"]+)"/);
  const anchorX = xMatch ? parseFloat(xMatch[1]) : 0;
  const anchorY = yMatch ? parseFloat(yMatch[1]) : 0;

  let defs = '';
  // Escape HTML entities to prevent invalid SVG
  let contentHtml = (c.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

  if (shape === 'arch' || shape === 'wave') {
    const rId = 'p_' + Math.random().toString(36).substr(2, 6);
    const amp = fontSize > 0 ? fontSize : 40;
    let d = '';
    if (shape === 'arch') {
      d = `M ${anchorX - 500} ${anchorY + amp * 2} Q ${anchorX} ${anchorY - amp * 2} ${anchorX + 500} ${anchorY + amp * 2}`;
    } else { // wave
      const w = Math.max(100, fontSize * 3);
      d = `M ${anchorX - w*2} ${anchorY} Q ${anchorX - w*1.5} ${anchorY - amp} ${anchorX - w} ${anchorY} T ${anchorX} ${anchorY} T ${anchorX + w} ${anchorY} T ${anchorX + w*2} ${anchorY}`;
    }
    defs = `<defs><path id="${rId}" d="${d}"/></defs>`;
    const safeText = (c.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    contentHtml = `<textPath href="#${rId}" startOffset="50%">${safeText}</textPath>`;
    baseAttr = baseAttr.replace(/\bx="[^"]*"/g, '').replace(/\by="[^"]*"/g, '');
  }

  let elements = [];

  if (effect === 'shadow') {
    elements.push(`<text ${baseAttr.replace(`fill="${c.color}"`, 'fill="none"')} filter="drop-shadow(${dx}px ${dy}px 5px rgba(0,0,0,0.8))">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr}>${contentHtml}</text>`);
  } else if (effect === 'outline') {
    elements.push(`<text ${baseAttr} fill="none" stroke="#000000" stroke-width="${fontSize * 0.15}">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr} stroke="none">${contentHtml}</text>`);
  } else if (effect === 'neon') {
    elements.push(`<text ${baseAttr} fill="none" stroke="#ffffff" stroke-width="${fontSize * 0.05}" filter="drop-shadow(0 0 ${fontSize*0.1}px ${c.color}) drop-shadow(0 0 ${fontSize*0.3}px ${c.color})">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr} stroke="none">${contentHtml}</text>`);
  } else if (effect === 'echo') {
    elements.push(`<g opacity="${opacity * 0.3}"><text ${baseAttr} transform="translate(${dx*2}, ${dy*2})">${contentHtml}</text></g>`);
    elements.push(`<g opacity="${opacity * 0.6}"><text ${baseAttr} transform="translate(${dx}, ${dy})">${contentHtml}</text></g>`);
    elements.push(`<text ${baseAttr}>${contentHtml}</text>`);
  } else if (effect === 'glitch') {
    elements.push(`<text ${baseAttr.replace(`fill="${c.color}"`, 'fill="#00ffff"')} transform="translate(${-dx}, ${-dy})">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr.replace(`fill="${c.color}"`, 'fill="#ff00ff"')} transform="translate(${dx}, ${dy})">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr}>${contentHtml}</text>`);
  } else if (effect === 'screenprint') {
    elements.push(`<g opacity="${opacity * 0.5}"><text ${baseAttr} transform="translate(${dx}, ${dy})">${contentHtml}</text></g>`);
    elements.push(`<text ${baseAttr} fill="none" stroke="${c.color}" stroke-width="${fontSize * 0.05}">${contentHtml}</text>`);
    elements.push(`<text ${baseAttr}>${contentHtml}</text>`);
  } else {
    elements.push(`<text ${baseAttr}>${contentHtml}</text>`);
  }
  
  let finalElementsHTML = defs + elements.join('');
  
  let gTransformStr = '';
  if (c.xOffset || c.yOffset) {
     gTransformStr += `translate(${c.xOffset || 0}, ${c.yOffset || 0}) `;
  }
  if (c.rotation) {
     gTransformStr += `translate(${anchorX}, ${anchorY}) rotate(${c.rotation}) translate(${-anchorX}, ${-anchorY}) `;
  }
  
  if (gTransformStr) {
     finalElementsHTML = `<g transform="${gTransformStr.trim()}">${finalElementsHTML}</g>`;
  }
  
  if (shape === 'angle') {
    return `<g transform="translate(${anchorX}, ${anchorY}) skewY(-15) translate(${-anchorX}, ${-anchorY})">${finalElementsHTML}</g>`;
  } else if (shape === 'rise') {
    return `<g transform="translate(${anchorX}, ${anchorY}) rotate(-5) skewX(-10) translate(${-anchorX}, ${-anchorY})">${finalElementsHTML}</g>`;
  }

  return finalElementsHTML;
};

// Provides deep default values so the caller doesn't have to specify everything
export const makeDefaultConfig = (text: string, font: string, letterSpacing = 0): TextFormatConfig => ({
  text,
  fontFamily: font,
  color: '#ffffff',
  opacity: 1,
  letterSpacing,
  borderWidth: 0,
  borderColor: '#ffffff',
  shadowColor: '#000000',
  shadowOffset: 0,
  shadowAngle: 0,
  shadowBlur: 0,
  transform: 'none'
});

export const TEMPLATE_CATEGORIES = [
  {
    name: "Vintage Badges",
    items: [
      { id: 'v1', label: 'Premium Quality', 
        defaultConfig: [
          makeDefaultConfig('PREMIUM', 'Arial', 4),
          makeDefaultConfig('QUALITY', 'Times New Roman', 0),
          makeDefaultConfig('EST. 1982', 'Courier New', 0)
        ], 
        svg: (t: TextFormatConfig[], strokeColor: string) => {
        const w = calcW([t[0], t[2]], 15, 200); const w2 = calcW([t[1]], 25, 200); const bw = Math.max(w, w2); const cx = bw/2;
        const p = getPad(t);
        return `<svg viewBox="0 0 ${bw + p.x*2} ${200 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})"><circle cx="${cx}" cy="100" r="90" fill="none" stroke="${strokeColor}" stroke-width="6"/>${txt(t[0], {}, `x="${cx}" y="70" font-size="20" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="115" font-size="40" font-weight="bold" text-anchor="middle"`)}<path d="M${cx-60} 140 Q ${cx} 180 ${cx+60} 140" fill="none" stroke="${strokeColor}" stroke-width="4"/>${txt(t[2], {}, `x="${cx}" y="160" font-size="14" text-anchor="middle"`)}</g></svg>`;
      }},
      { id: 'v2', label: 'Blacksmith Brewery', 
        defaultConfig: [
          makeDefaultConfig('EST. 1989', 'Courier New', 0),
          makeDefaultConfig('BLACKSMITH', 'Impact', 0),
          makeDefaultConfig('BREWERY', 'Arial', 8),
          makeDefaultConfig('OTTAWA', 'Arial', 2)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
        const bw = calcW(t, 25, 200); const cx = bw/2;
        const p = getPad(t);
        return `<svg viewBox="0 0 ${bw + p.x*2} ${140 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="40" font-size="16" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="80" transform="scale(1, 1.2)" font-size="44" text-anchor="middle"`)}${txt(t[2], {}, `x="${cx}" y="100" font-size="12" text-anchor="middle"`)}${txt(t[3], {}, `x="${cx}" y="125" font-size="8" text-anchor="middle"`)}</g></svg>`;
      }},
      { id: 'v3', label: 'Barton Gardens', 
        defaultConfig: [
          makeDefaultConfig('The', 'Georgia', 0),
          makeDefaultConfig('BARTON', 'Times New Roman', 0),
          makeDefaultConfig('GARDENS', 'Arial', 4)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
        const bw = calcW(t, 30, 200); const cx = bw/2;
        const p = getPad(t);
        return `<svg viewBox="0 0 ${bw + p.x*2} ${160 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="40" font-size="20" font-style="italic" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="90" font-size="48" text-anchor="middle"`)}${txt(t[2], {}, `x="${cx}" y="130" font-size="24" text-anchor="middle"`)}</g></svg>`;
      }},
      { id: 'v4', label: 'Handcrafted Bourbon', 
        defaultConfig: [
          makeDefaultConfig('HANDCRAFTED', 'Arial', 2),
          makeDefaultConfig('Bourbon', 'Brush Script MT, cursive', 0),
          makeDefaultConfig('HIGH QUALITY', 'Arial', 4)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
        const bw = calcW(t, 20, 200); const cx = bw/2;
        const p = getPad(t);
        return `<svg viewBox="0 0 ${bw + p.x*2} ${200 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})"><path d="M ${cx} 20 L ${cx+80} 100 L ${cx} 180 L ${cx-80} 100 Z" fill="none" stroke="${strokeColor}" stroke-width="6"/>${txt(t[0], {}, `x="${cx}" y="80" font-size="16" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="115" font-size="36" text-anchor="middle"`)}${txt(t[2], {}, `x="${cx}" y="140" font-size="10" text-anchor="middle"`)}</g></svg>`;
      }}
    ]
  },
  {
    name: "Titles",
    items: [
      { id: 't1', label: 'Summer Sale', 
        defaultConfig: [
          makeDefaultConfig('Summer', 'Brush Script MT, cursive', 0),
          makeDefaultConfig('SALE', 'Impact', 0)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
         const bw = calcW(t, 40, 200); const cx = bw/2;
         const t1 = { ...t[1] }; if (!t1.borderWidth) t1.borderWidth = 2; if (!t1.borderColor) t1.borderColor=t1.color; t1.color='none';
         const p = getPad(t);
         return `<svg viewBox="0 0 ${bw + p.x*2} ${140 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="45" font-size="40" text-anchor="middle"`)}${txt(t1, {}, `x="${cx}" y="105" font-size="65" text-anchor="middle"`)}</g></svg>`;
      }},
      { id: 't2', label: 'Boutique Amour', 
        defaultConfig: [
          makeDefaultConfig('Boutique', 'Georgia', 0),
          makeDefaultConfig('AMOUR', 'Arial', 10)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
         const bw = calcW(t, 25, 200); const cx = bw/2;
         const t1 = { ...t[1] }; if (!t1.borderWidth) t1.borderWidth = 1.5; if (!t1.borderColor) t1.borderColor=t1.color; t1.color='none';
         const p = getPad(t);
         return `<svg viewBox="0 0 ${bw + p.x*2} ${120 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="60" font-size="44" font-weight="bold" text-anchor="middle"`)}${txt(t1, {}, `x="${cx}" y="90" font-size="20" text-anchor="middle"`)}</g></svg>`;
      }},
      { id: 't3', label: 'Special Recipes', 
        defaultConfig: [
          makeDefaultConfig('16', 'Impact', 0),
          makeDefaultConfig('SPECIAL OAT', 'Arial', 2),
          makeDefaultConfig('BREAD RECIPES', 'Arial', 2)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
         const bw = calcW(t, 45, 200); const cx = bw/2;
         const p = getPad(t);
         return `<svg viewBox="0 0 ${bw + p.x*2} ${160 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="100" font-size="80" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="125" font-size="12" font-weight="bold" text-anchor="middle"`)}${txt(t[2], {}, `x="${cx}" y="140" font-size="12" font-weight="bold" text-anchor="middle"`)}</g></svg>`;
      }}
    ]
  },
  {
    name: "Paragraphs",
    items: [
      { id: 'p1', label: 'Summer Trends', 
        defaultConfig: [
          makeDefaultConfig('SUMMER TRENDS', 'Arial Black, Impact', 0),
          makeDefaultConfig('This is a sample paragraph. Use it', 'Arial', 0),
          makeDefaultConfig('to add multiple lines of text for', 'Arial', 0),
          makeDefaultConfig('your poster, greeting card or project.', 'Arial', 0)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
         const bw = calcW(t, 10, 200); 
         const p = getPad(t);
         // Move over by padX/2 approximately so left aligned text has room to bleed left 
         // without translating the whole block identically? Wait, translate is fine.
         return `<svg viewBox="0 0 ${bw + p.x*2} ${120 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="0" y="30" font-size="24" font-weight="bold"`)}<rect x="0" y="40" width="30" height="4" fill="${t[0].color}" opacity="${t[0].opacity}"/>${txt(t[1], {}, `x="0" y="60" font-size="10"`)}${txt(t[2], {}, `x="0" y="75" font-size="10"`)}${txt(t[3], {}, `x="0" y="90" font-size="10"`)}</g></svg>`;
      }},
      { id: 'p2', label: 'London, NY & Paris', 
        defaultConfig: [
          makeDefaultConfig('London, New York', 'Georgia', 0),
          makeDefaultConfig('& Paris', 'Georgia', 0),
          makeDefaultConfig('This is a sample paragraph.', 'Arial', 0),
          makeDefaultConfig('Use it to add multiple lines of text.', 'Arial', 0)
        ], svg: (t: TextFormatConfig[], strokeColor: string) => {
         const bw = calcW(t, 12, 200); const cx = bw/2;
         const p = getPad(t);
         return `<svg viewBox="0 0 ${bw + p.x*2} ${120 + p.y*2}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${p.x}, ${p.y})">${txt(t[0], {}, `x="${cx}" y="30" font-size="22" font-weight="bold" text-anchor="middle"`)}${txt(t[1], {}, `x="${cx}" y="55" font-size="22" font-weight="bold" text-anchor="middle"`)}${txt(t[2], {}, `x="${cx}" y="80" font-size="10" text-anchor="middle"`)}${txt(t[3], {}, `x="${cx}" y="95" font-size="10" text-anchor="middle"`)}</g></svg>`;
      }}
    ]
  }
];

