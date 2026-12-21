const fs = require('fs');

let content = `export const DEMO_STICKERS = [
  { id: 'st1', label: 'Ace', url: '/stickers/Ace.png' },
  { id: 'st2', label: 'Boa Hancock', url: '/stickers/Boa hancock.png' },
  { id: 'st3', label: 'Brook', url: '/stickers/Brook.png' },
  { id: 'st4', label: 'Carrot', url: '/stickers/Carrot.png' },
  { id: 'st5', label: 'Chopper', url: '/stickers/Chopper.png' },
  { id: 'st6', label: 'Crocodile', url: '/stickers/crocodile.png' },
  { id: 'st7', label: 'Doflamingo', url: '/stickers/Doflamingo.png' },
  { id: 'st8', label: 'Franky', url: '/stickers/Franky.png' },
  { id: 'st9', label: 'God Enel', url: '/stickers/God enel.png' },
  { id: 'st10', label: 'Gol D. Roger', url: '/stickers/Gol d. roger.png' },
  { id: 'st11', label: 'Jinbei', url: '/stickers/Jinbei.png' },
  { id: 'st12', label: 'Kaido', url: '/stickers/Kaido.png' },
  { id: 'st13', label: 'Katakuri', url: '/stickers/katakuri.png' },
  { id: 'st14', label: 'Kurohige', url: '/stickers/Kurohige.png' },
  { id: 'st15', label: 'Luffy Gear 5', url: '/stickers/Luffy gear 5.png' },
  { id: 'st16', label: 'Luffy Snakeman', url: '/stickers/Luffy snakeman.png' },
  { id: 'st17', label: 'Marco', url: '/stickers/Marco.png' },
`;

for (let i = 1; i <= 20; i++) {
  let numStr = i.toString().padStart(3, '0');
  content += `  { id: 'svg${i}', label: 'Design ${numStr}', url: '/stickers/designs/${numStr}.svg' },\n`;
}

content += `];\n`;

fs.writeFileSync('src/stickers.ts', content);
