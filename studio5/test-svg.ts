import { TEMPLATE_CATEGORIES } from './src/templates';
const t = TEMPLATE_CATEGORIES[0].items[0];
const svgStr = t.svg([{...t.defaultConfig[0], textShape: 'wave'}, t.defaultConfig[1], t.defaultConfig[2]], '#ffffff');
console.log(svgStr);
