import re

with open('src/components/ApparelCustomizer.tsx', 'r') as f:
    content = f.read()

# Add isAddingToCart state
content = content.replace(
    "const [customizationPrice, setCustomizationPrice] = useState(0);",
    "const [customizationPrice, setCustomizationPrice] = useState(0);\n  const [isAddingToCart, setIsAddingToCart] = useState(false);"
)

# Replace the onClick handler
old_click = """             <button 
               onClick={async () => {
                 const dataUrl = fabricCanvas?.toDataURL({ format: 'png', multiplier: 4 });
                 let previewImage = '';
                 try {
                   const webglCanvas = document.querySelector('.three-canvas-wrapper canvas') as HTMLCanvasElement;
                   if (webglCanvas) {
                     previewImage = webglCanvas.toDataURL('image/png');
                   }
                 } catch (e) {
                   console.error("Could not capture 3D preview", e);
                 }
                 
                 let layout2DPreview = '';
                 try {
                   const layoutContainer = document.getElementById('2d-layout-container');
                   if (layoutContainer) {
                     layout2DPreview = await toPng(layoutContainer, { quality: 1, pixelRatio: 4 });
                   }
                 } catch (e) {
                   console.error("Could not capture 2D layout", e);
                 }

                 const layouts: any = { front: [], back: [], leftSleeve: [], rightSleeve: [] };
                 if (fabricCanvas) {
                    fabricCanvas.getObjects().forEach((obj: any) => {
                      const isTop = obj.top < 300;
                      const isLeft = obj.left < 512;
                      
                      const stickerData = { 
                        type: obj.type, 
                        x: obj.left, 
                        y: obj.top, 
                        width: obj.getScaledWidth(), 
                        height: obj.getScaledHeight(),
                        url: obj.originalUrl || (obj.getSrc ? obj.getSrc() : undefined),
                        name: obj.stickerName,
                        isCustom: obj.isCustomSticker,
                        color: obj.stickerColor,
                        coloredUrl: obj.stickerColor && obj.toDataURL ? obj.toDataURL({ format: 'png', multiplier: 12 }) : undefined,
                        svgUrl: obj.isColorableSvg && obj.toSVG ? `data:image/svg+xml;utf8,${encodeURIComponent((() => {
                          const rect = obj.getBoundingRect();
                          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${rect.left} ${rect.top} ${rect.width} ${rect.height}">${obj.toSVG()}</svg>`;
                        })())}` : undefined
                      };

                      if (isTop && isLeft) {
                         layouts.leftSleeve.push(stickerData);
                      } else if (isTop && !isLeft) {
                         layouts.rightSleeve.push(stickerData);
                      } else if (!isTop && isLeft) {
                         layouts.front.push(stickerData);
                      } else {
                         layouts.back.push(stickerData);
                      }
                    });
                 }

                 let finalColorName = selectedColor;
                 if (selectedProduct.colorHexes) {
                   const matchedName = Object.entries(selectedProduct.colorHexes).find(([k, v]) => v.toLowerCase() === selectedColor.toLowerCase());
                   if (matchedName) {
                     finalColorName = matchedName[0];
                   } else {
                     finalColorName = `Custom Hex (${selectedColor})`;
                   }
                 } else {
                   finalColorName = `Custom Hex (${selectedColor})`;
                 }

                 onAddToCart(selectedProduct, quantity, finalColorName, selectedSize, { dataUrl, previewImage, layout2DPreview, layouts, totalPrice: selectedProduct.price + customizationPrice });
               }}
               className="w-full font-label-caps text-xs uppercase py-4 border transition-all flex items-center justify-center gap-3 tracking-widest font-bold bg-white text-black border-white hover:bg-black hover:text-white"
             >
               Add To Batch
             </button>"""

new_click = """             <button 
               onClick={async () => {
                 setIsAddingToCart(true);
                 
                 const uploadBase64 = async (base64Str: string) => {
                   if (!base64Str || !base64Str.startsWith('data:image')) return base64Str;
                   try {
                     const res = await fetch('/api/upload', {
                       method: 'POST',
                       headers: { 'Content-Type': 'application/json' },
                       body: JSON.stringify({ base64: base64Str, fileName: `asset-${Date.now()}.png` })
                     });
                     if (res.ok) {
                        const data = await res.json();
                        return data.imageUrl;
                     }
                   } catch (e) {
                      console.error('Upload failed', e);
                   }
                   return base64Str;
                 };

                 let dataUrl = fabricCanvas?.toDataURL({ format: 'png', multiplier: 4 }) || '';
                 if (dataUrl) dataUrl = await uploadBase64(dataUrl);

                 let previewImage = '';
                 try {
                   const webglCanvas = document.querySelector('.three-canvas-wrapper canvas') as HTMLCanvasElement;
                   if (webglCanvas) {
                     previewImage = webglCanvas.toDataURL('image/png');
                     if (previewImage) previewImage = await uploadBase64(previewImage);
                   }
                 } catch (e) {
                   console.error("Could not capture 3D preview", e);
                 }
                 
                 let layout2DPreview = '';
                 try {
                   const layoutContainer = document.getElementById('2d-layout-container');
                   if (layoutContainer) {
                     layout2DPreview = await toPng(layoutContainer, { quality: 1, pixelRatio: 4 });
                     if (layout2DPreview) layout2DPreview = await uploadBase64(layout2DPreview);
                   }
                 } catch (e) {
                   console.error("Could not capture 2D layout", e);
                 }

                 const layouts: any = { front: [], back: [], leftSleeve: [], rightSleeve: [] };
                 if (fabricCanvas) {
                    fabricCanvas.getObjects().forEach((obj: any) => {
                      const isTop = obj.top < 300;
                      const isLeft = obj.left < 512;
                      
                      const stickerData = { 
                        type: obj.type, 
                        x: obj.left, 
                        y: obj.top, 
                        width: obj.getScaledWidth(), 
                        height: obj.getScaledHeight(),
                        url: obj.originalUrl || (obj.getSrc ? obj.getSrc() : undefined),
                        name: obj.stickerName,
                        isCustom: obj.isCustomSticker,
                        color: obj.stickerColor,
                        coloredUrl: obj.stickerColor && obj.toDataURL ? obj.toDataURL({ format: 'png', multiplier: 12 }) : undefined,
                        svgUrl: obj.isColorableSvg && obj.toSVG ? `data:image/svg+xml;utf8,${encodeURIComponent((() => {
                          const rect = obj.getBoundingRect();
                          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${rect.left} ${rect.top} ${rect.width} ${rect.height}">${obj.toSVG()}</svg>`;
                        })())}` : undefined
                      };

                      if (isTop && isLeft) {
                         layouts.leftSleeve.push(stickerData);
                      } else if (isTop && !isLeft) {
                         layouts.rightSleeve.push(stickerData);
                      } else if (!isTop && isLeft) {
                         layouts.front.push(stickerData);
                      } else {
                         layouts.back.push(stickerData);
                      }
                    });
                 }

                 let finalColorName = selectedColor;
                 if (selectedProduct.colorHexes) {
                   const matchedName = Object.entries(selectedProduct.colorHexes).find(([k, v]) => v.toLowerCase() === selectedColor.toLowerCase());
                   if (matchedName) {
                     finalColorName = matchedName[0];
                   } else {
                     finalColorName = `Custom Hex (${selectedColor})`;
                   }
                 } else {
                   finalColorName = `Custom Hex (${selectedColor})`;
                 }

                 onAddToCart(selectedProduct, quantity, finalColorName, selectedSize, { dataUrl, previewImage, layout2DPreview, layouts, totalPrice: selectedProduct.price + customizationPrice });
                 setIsAddingToCart(false);
               }}
               disabled={isAddingToCart}
               className={`w-full font-label-caps text-xs uppercase py-4 border transition-all flex items-center justify-center gap-3 tracking-widest font-bold ${isAddingToCart ? 'bg-zinc-800 text-zinc-500 border-zinc-800 cursor-not-allowed' : 'bg-white text-black border-white hover:bg-black hover:text-white'}`}
             >
               {isAddingToCart ? 'PROCESSING...' : 'Add To Batch'}
             </button>"""

if old_click in content:
    content = content.replace(old_click, new_click)
    with open('src/components/ApparelCustomizer.tsx', 'w') as f:
        f.write(content)
    print("Patched successfully")
else:
    print("Could not find old click handler")

