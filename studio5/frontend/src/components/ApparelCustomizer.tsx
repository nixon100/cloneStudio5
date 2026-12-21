import React, { useState, useRef, useEffect, Suspense } from 'react';
import PremiumImage from "./PremiumImage";
import { Canvas as ThreeCanvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import * as fabric from 'fabric';
import { X, Upload, Move, Undo2, Redo2, Trash2, ChevronRight, ChevronLeft, Type, Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, Sparkles, Loader2, Hand, Lock, Check } from 'lucide-react';
import { toPng } from 'html-to-image';
import { Product, CartItem } from '../types';
import { CinematicCamera } from './CinematicCamera';
import ModelViewer from './ModelViewer';
import { PRODUCTS } from '../data';
import { DEMO_STICKERS } from '../stickers';
import { getOptimizedUrl } from '../utils/imageOptimizer';
import { apiUrl } from '../config/api';
import { buildCustomizerDesignSignature, encodeAssetUrl } from '../utils/cartState';

interface ApparelCustomizerProps {
  language?: string;
  onOpenCart?: () => void;
  onAddToCart: (product: Product, quantity: number, color: string, size: string, customDesign?: any) => void;
  initialProductId?: string | null;
  initialColor?: string | null;
  allProducts: Product[];
  cart?: CartItem[];
}

export default function ApparelCustomizer({ language, onOpenCart, onAddToCart, initialProductId, initialColor, allProducts, cart = [] }: ApparelCustomizerProps) {
  const customProducts = allProducts.filter(p => p.isCustomizable);
  const [selectedProduct, setSelectedProduct] = useState<Product>(
    customProducts.find(p => p.id === (initialProductId || 'ns-amber-gold')) || customProducts[0] || PRODUCTS[0]
  );
  
  // Find initial hex from initialColor if provided
  let defaultColorHex = '#ffffff';
  if (selectedProduct) {
    if (initialColor && selectedProduct.colorHexes && selectedProduct.colorHexes[initialColor]) {
      defaultColorHex = selectedProduct.colorHexes[initialColor];
    } else if (selectedProduct.colorHexes && selectedProduct.colors.length > 0) {
      defaultColorHex = selectedProduct.colorHexes[selectedProduct.colors[0]] || '#ffffff';
    } else if (selectedProduct.colors.length > 0) {
       defaultColorHex = selectedProduct.colors[0]; // fallback
    }
  }

  const [selectedColor, setSelectedColor] = useState(defaultColorHex);

  useEffect(() => {
    if (initialProductId) {
      const p = customProducts.find(prod => prod.id === initialProductId);
      if (p) {
        setSelectedProduct(p);
        if (initialColor && p.colorHexes && p.colorHexes[initialColor]) {
          setSelectedColor(p.colorHexes[initialColor]);
        } else if (p.colorHexes && p.colors.length > 0) {
          setSelectedColor(p.colorHexes[p.colors[0]] || '#ffffff');
        } else if (p.colors.length > 0) {
          setSelectedColor(p.colors[0]);
        }
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0]);
        }
      }
    } else {
      // Find the amber gold product from the database by name or ID
      const defaultProduct = customProducts.find(prod => prod.name.includes('Amber Gold')) || customProducts.find(p => p.id === 'ns-amber-gold') || customProducts[0];
      if (defaultProduct && defaultProduct.id !== selectedProduct?.id) {
        setSelectedProduct(defaultProduct);
        if (defaultProduct.colorHexes && defaultProduct.colors.length > 0) {
          setSelectedColor(defaultProduct.colorHexes[defaultProduct.colors[0]] || '#ffffff');
        } else if (defaultProduct.colors.length > 0) {
          setSelectedColor(defaultProduct.colors[0]);
        }
        if (defaultProduct.sizes && defaultProduct.sizes.length > 0) {
          setSelectedSize(defaultProduct.sizes[0]);
        }
      }
    }
  }, [initialProductId, initialColor, allProducts]);

  const [selectedSize, setSelectedSize] = useState(selectedProduct?.sizes[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [patternType, setPatternType] = useState<'auto' | 'custom'>('auto');

  useEffect(() => {
    if (selectedProduct) {
      if (selectedProduct.patternUrl) {
        setSelectedPattern(selectedProduct.patternUrl);
        setPatternType('custom');
      } else {
        setSelectedPattern(null);
      }
    }
  }, [selectedProduct]);

  // --- 2D Fabric Canvas State ---
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
  const [textureVersion, setTextureVersion] = useState(0);

  // Keep a reference to the active fabric object for UI tools
  const [activeObject, setActiveObject] = useState<fabric.Object | null>(null);
  const [isStickersOpen, setIsStickersOpen] = useState(false);
  const [mobileInteraction, setMobileInteraction] = useState<{ '3d': boolean, '2d': boolean }>({
    '3d': false,
    '2d': false
  });
  const [customizationPrice, setCustomizationPrice] = useState(0);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);

  const isAssetOnCanvas = (url: string) => {
    if (!fabricCanvas) return false;
    // reference textureVersion to re-evaluate when canvas updates
    textureVersion; 
    return fabricCanvas.getObjects().some(obj => (obj as any).originalUrl === url);
  };

  useEffect(() => {
    if (isAddingToCart) {
      setLoadingProgress(0);
      const interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) {
            clearInterval(interval);
            return prev;
          }
          return prev + Math.random() * 15;
        });
      }, 300);
      return () => clearInterval(interval);
    } else {
      setLoadingProgress(0);
    }
  }, [isAddingToCart]);

  // Calculate customization price based on stickers added and their scales
  useEffect(() => {
    if (!fabricCanvas) return;
    let price = 0;
    fabricCanvas.getObjects().forEach((obj) => {
      const width = obj.getScaledWidth();
      const height = obj.getScaledHeight();
      const area = width * height;
      
      let stickerPrice = 50;
      if (area > 280000) { // Extra Large
        stickerPrice = 350;
      } else if (area > 150000) { // Large (A3 / Oversized) ~12x16 inches
        stickerPrice = 250;
      } else if (area > 60000) { // Medium (A4 Size) ~8x11.5 inches
        stickerPrice = 150;
      } else { // Small (Pocket / Left Chest) ~4x4 inches
        stickerPrice = 50;
      }
      price += stickerPrice;
    });
    setCustomizationPrice(price);
  }, [textureVersion, fabricCanvas]);

  const hasSelectedProduct = Boolean(selectedProduct);

  // Initialize Fabric Canvas once a customizable product renders the canvas container
  useEffect(() => {
    if (!hasSelectedProduct || !canvasContainerRef.current) return;
    let cancelled = false;
    
    // Clear the container first to prevent duplicate canvases in React StrictMode
    canvasContainerRef.current.innerHTML = '';
    
    // Create actual canvas element manually to avoid React StrictMode issues with Fabric wrapper
    const canvasEl = document.createElement('canvas');
    const isMobile = window.innerWidth < 768;
    const canvasSize = isMobile ? 1024 : 2048;
    canvasEl.width = canvasSize;
    canvasEl.height = canvasSize;
    canvasContainerRef.current.appendChild(canvasEl);
    
    // Create Fabric Canvas
    const canvas = new fabric.Canvas(canvasEl, {
      preserveObjectStacking: true,
      width: canvasSize,
      height: canvasSize,
    });
    
    // Set CSS scale to fit container while keeping internal resolution
    canvas.setDimensions({ width: '100%', height: '100%' }, { cssOnly: true });
    
    setFabricCanvas(canvas);

    // Event listeners to update 3D texture
    const updateTexture = () => {
      if (cancelled) return;
      setTextureVersion(v => v + 1);
    };
    
    canvas.on('object:modified', updateTexture);
    canvas.on('object:added', updateTexture);
    canvas.on('object:removed', updateTexture);
    canvas.on('object:scaling', updateTexture);
    
    canvas.on('selection:created', (e) => setActiveObject(e.selected?.[0] || null));
    canvas.on('selection:updated', (e) => setActiveObject(e.selected?.[0] || null));
    canvas.on('selection:cleared', () => setActiveObject(null));

    // Load default impressive state
    fabric.FabricImage.fromURL(encodeAssetUrl('/stickers/Boa hancock.png'), { crossOrigin: 'anonymous' }).then((img) => {
      if (cancelled) return;
      img.scaleToWidth(isMobile ? 754.57 : 1509.14); // Impressive big size
      img.set({
        left: isMobile ? 393.6 : 787.2, 
        top: isMobile ? 745.38 : 1490.76,
        angle: 0,
        originX: 'center',
        originY: 'center',
        cornerColor: '#8b5cf6',
        cornerStrokeColor: '#ffffff',
        borderColor: '#8b5cf6',
        borderScaleFactor: 3,
        cornerSize: 12,
        padding: 5,
        transparentCorners: false,
      });
      (img as any).stickerName = "Boa Hancock";
      (img as any).originalUrl = '/stickers/Boa hancock.png';
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
      updateTexture();
    }).catch(err => console.error('Error loading default sticker:', err));

    return () => {
      cancelled = true;
      setFabricCanvas(null);
      setActiveObject(null);
      canvas.dispose();
      if (canvasContainerRef.current) {
        canvasContainerRef.current.innerHTML = ''; // Clean up child elements
      }
    };
  }, [hasSelectedProduct]);

  // We no longer update the canvas base color here,
  // as the compositing with the base color is handled in ModelViewer.tsx.
  // The 2D editor remains transparent with a CSS background.

  // Add Sticker to Fabric Canvas
  const addSticker = (url: string, name?: string, isCustom?: boolean) => {
    if (!fabricCanvas) return;
    const loadUrl = encodeAssetUrl(url);
    
    if (url.toLowerCase().endsWith('.svg') || url.startsWith('data:image/svg+xml')) {
      fabric.loadSVGFromURL(loadUrl).then(({ objects, options }) => {
        const validObjects = objects.filter((o): o is fabric.FabricObject => Boolean(o));
        if (validObjects.length === 0) return;
        const svgGroup = fabric.util.groupSVGElements(validObjects, options);
        svgGroup.scaleToWidth((fabricCanvas?.width || 2048) / 5);
        svgGroup.set({
          left: (fabricCanvas?.width || 2048) / 4,
          top: (fabricCanvas?.height || 2048) * 0.55,
          originX: 'center',
          originY: 'center',
          cornerColor: '#8b5cf6',
          cornerStrokeColor: '#ffffff',
          borderColor: '#8b5cf6',
          borderScaleFactor: 3,
          cornerSize: 12,
          padding: 5,
          transparentCorners: false,
        });
        
        (svgGroup as any).isColorableSvg = true;
        (svgGroup as any).originalUrl = url;
        (svgGroup as any).stickerName = name;
        (svgGroup as any).isCustomSticker = isCustom;

        fabricCanvas.add(svgGroup);
        fabricCanvas.setActiveObject(svgGroup);
        fabricCanvas.renderAll();
        setTextureVersion(v => v + 1);
      }).catch(err => console.error('Error loading SVG:', err));
    } else {
      fabric.FabricImage.fromURL(loadUrl, { crossOrigin: 'anonymous' }).then((img) => {
        img.scaleToWidth((fabricCanvas?.width || 2048) / 5);
        img.set({
          left: (fabricCanvas?.width || 2048) / 4,
          top: (fabricCanvas?.height || 2048) * 0.55,
          originX: 'center',
          originY: 'center',
          cornerColor: '#8b5cf6',
          cornerStrokeColor: '#ffffff',
          borderColor: '#8b5cf6',
          borderScaleFactor: 3,
          cornerSize: 12,
          padding: 5,
          transparentCorners: false,
        });
        
        (img as any).originalUrl = url;
        (img as any).stickerName = name;
        (img as any).isCustomSticker = isCustom;

        fabricCanvas.add(img);
        fabricCanvas.setActiveObject(img);
        fabricCanvas.renderAll();
        setTextureVersion(v => v + 1);
      }).catch(err => console.error('Error loading sticker image:', url, err));
    }
  };

  const changeSvgColor = (color: string) => {
    if (fabricCanvas && activeObject && (activeObject as any).isColorableSvg) {
      const applyColor = (obj: any) => {
        if (obj.fill && obj.fill !== 'none' && obj.fill !== 'transparent') {
          obj.set('fill', color);
        }
        if (obj.stroke && obj.stroke !== 'none' && obj.stroke !== 'transparent') {
          obj.set('stroke', color);
        }
        if (obj.getObjects) {
          obj.getObjects().forEach(applyColor);
        }
      };
      
      applyColor(activeObject);
      (activeObject as any).stickerColor = color;
      
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && fabricCanvas) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        addSticker(result, file.name, true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePatternUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setSelectedPattern(result);
        setPatternType('custom');
      };
      reader.readAsDataURL(file);
    }
  };

  const removeStickerByUrl = (url: string) => {
    if (!fabricCanvas) return;
    const objectsToRemove = fabricCanvas.getObjects().filter(obj => (obj as any).originalUrl === url);
    objectsToRemove.forEach(obj => fabricCanvas.remove(obj));
    fabricCanvas.discardActiveObject();
    fabricCanvas.renderAll();
    setTextureVersion(v => v + 1);
  };

  const deleteSelected = () => {
    if (fabricCanvas && activeObject) {
      fabricCanvas.remove(activeObject);
      fabricCanvas.discardActiveObject();
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const bringForward = () => {
    if (fabricCanvas && activeObject) {
      fabricCanvas.bringObjectForward(activeObject);
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const sendBackward = () => {
    if (fabricCanvas && activeObject) {
      fabricCanvas.sendObjectBackwards(activeObject);
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const moveToFront = () => {
    if (fabricCanvas && activeObject) {
      activeObject.set({ left: (fabricCanvas?.width || 2048) / 4, top: (fabricCanvas?.height || 2048) * 0.55 });
      activeObject.setCoords();
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const moveToBack = () => {
    if (fabricCanvas && activeObject) {
      activeObject.set({ left: ((fabricCanvas?.width || 2048) / 4) * 3, top: (fabricCanvas?.height || 2048) * 0.55 });
      activeObject.setCoords();
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const moveToLeftSleeve = () => {
    if (fabricCanvas && activeObject) {
      activeObject.set({ left: (fabricCanvas?.width || 2048) / 4, top: (fabricCanvas?.height || 2048) * 0.15 });
      activeObject.scaleToWidth((fabricCanvas?.width || 2048) / 10);
      activeObject.setCoords();
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const moveToRightSleeve = () => {
    if (fabricCanvas && activeObject) {
      activeObject.set({ left: ((fabricCanvas?.width || 2048) / 4) * 3, top: (fabricCanvas?.height || 2048) * 0.15 });
      activeObject.scaleToWidth((fabricCanvas?.width || 2048) / 10);
      activeObject.setCoords();
      fabricCanvas.renderAll();
      setTextureVersion(v => v + 1);
    }
  };

  const [isProductLoading, setIsProductLoading] = useState(false);
  const [minDelayElapsed, setMinDelayElapsed] = useState(false);
  const [textureReady, setTextureReady] = useState(false);

  useEffect(() => {
    setIsProductLoading(true);
    setMinDelayElapsed(false);
    setTextureReady(false);
    const timer = setTimeout(() => {
      setMinDelayElapsed(true);
    }, 1200); // 1.2s minimum delay for premium feel
    return () => clearTimeout(timer);
  }, [selectedProduct]);

  useEffect(() => {
    if (minDelayElapsed && textureReady) {
      setIsProductLoading(false);
    }
  }, [minDelayElapsed, textureReady]);

  const handleTextureReady = () => {
    setTextureReady(true);
  };

  if (!selectedProduct) {
    return (
      <div className="bg-[#050505] min-h-screen lg:h-screen w-full text-white pt-[70px] md:pt-[90px] flex items-center justify-center font-sans">
        <div className="text-[#8e9192] text-sm tracking-widest uppercase">No customizable products available</div>
      </div>
    );
  }

  return (
    <div className="bg-[#050505] min-h-screen lg:h-screen w-full text-white pt-[70px] md:pt-[90px] flex flex-col font-sans relative">
      {/* Premium Loading Overlay */}
      {isProductLoading && (
        <div className="absolute inset-0 z-[100] bg-[#050505] flex flex-col items-center justify-center pointer-events-none transition-opacity duration-500">
          <div className="relative flex flex-col items-center">
            {/* Pulsing Brand Mark */}
            <div className="text-white font-[Anton] text-5xl md:text-6xl mb-8 opacity-90 animate-pulse tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
              NX
            </div>
            
            {/* Progress Bar Container */}
            <div className="w-64 h-[1px] bg-[#1a1a1a] relative overflow-hidden">
               <div className="absolute top-0 left-0 h-full w-full bg-white origin-left" style={{ animation: 'indeterminate 2s infinite ease-in-out' }}></div>
            </div>
            
            {/* Status Text Group */}
            <div className="mt-8 flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] text-white uppercase tracking-[0.4em] font-medium">
                Initializing Nixon Studio
              </span>
            </div>
          </div>
        </div>
      )}
      
      {/* Studio Top Bar */}
      <div className="h-12 md:h-14 border-b border-[#2a2a2a] bg-[#0a0a0a] px-4 md:px-6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <Sparkles className="w-3 h-3 md:w-4 md:h-4 text-[#8e9192] flex-shrink-0" />
          <span className="font-mono text-[8px] md:text-[10px] uppercase tracking-widest text-[#8e9192] truncate">Studio Configuration / {selectedProduct.name}</span>
        </div>
        <div className="font-mono text-[8px] md:text-[10px] uppercase tracking-widest text-[#8e9192] flex-shrink-0 ml-2 md:ml-4">
          Status: Active
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        
        {/* LEFT PANEL: 2D Canvas & Tools */}
        <div className="w-full lg:w-[320px] bg-[#0a0a0a] border-r border-[#2a2a2a] flex flex-col flex-shrink-0 order-2 lg:order-1 lg:h-full">
          
          {/* Sub-header */}
          <div className="p-3 md:p-4 border-y lg:border-t-0 border-[#2a2a2a] bg-[#0f0f0f] flex justify-between items-center">
             <h2 className="font-label-caps text-[10px] font-bold uppercase text-[#8e9192] tracking-widest">UV Layout Editor</h2>
          </div>

          {/* 2D Canvas Wrapper */}
          <div className="w-full relative aspect-square bg-[#050505] border-b border-[#2a2a2a] flex-shrink-0 group">
              {/* Mobile Interaction Toggle */}
              <button 
                onClick={() => setMobileInteraction(prev => ({ ...prev, '2d': !prev['2d'] }))}
                className={`lg:hidden absolute top-2 right-2 z-30 p-2 backdrop-blur border transition-all shadow-[0_4px_12px_rgba(0,0,0,0.5)] flex items-center gap-2 ${mobileInteraction['2d'] ? 'bg-white text-black border-white' : 'bg-black/80 border-[#333] text-[#8e9192] hover:text-white'}`}
              >
                {mobileInteraction['2d'] ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-mono font-bold uppercase tracking-widest pr-1">Done Editing</span>
                  </>
                ) : (
                  <>
                    <Hand className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-mono font-bold uppercase tracking-widest pr-1">Tap To Edit</span>
                  </>
                )}
              </button>

              <div id="2d-layout-container" className="w-full h-full relative overflow-hidden">
                  {/* Scroll shield for mobile: prevents canvas from intercepting touch scrolling */}
                  {!mobileInteraction['2d'] && (
                    <div className="absolute inset-0 z-20 touch-auto lg:hidden" />
                  )}
                  
                  {/* T-Shirt mask overlay */}
                  <div 
                     className="absolute inset-0 w-full h-full pointer-events-none z-0"
                     style={{
                        backgroundColor: '#1a1a1a',
                        maskImage: `url(/layout/tshirt_template.png)`,
                        WebkitMaskImage: `url(/layout/tshirt_template.png)`,
                        maskSize: '100% 100%',
                        WebkitMaskSize: '100% 100%',
                        maskPosition: 'center',
                        WebkitMaskPosition: 'center',
                        maskRepeat: 'no-repeat',
                        WebkitMaskRepeat: 'no-repeat',
                        transform: 'scaleY(-1)'
                     }}
                  />
                  {/* Grid lines to make it look like a CAD tool */}
                  <div className="absolute inset-0 z-0 pointer-events-none opacity-20" style={{
                    backgroundImage: `linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)`,
                    backgroundSize: `20px 20px`
                  }}></div>

                  <div ref={canvasContainerRef} className="w-full h-full canvas-wrapper relative z-10" />
              </div>
              
              {/* 2D Tool controls overlay */}
              {activeObject && (
                <div className="absolute bottom-2 right-2 flex gap-1 z-20">
                  <button onClick={bringForward} className="p-2 bg-black/80 backdrop-blur border border-[#333] hover:border-white text-[#8e9192] hover:text-white transition-colors" title="Bring Forward">
                    <Move className="w-3 h-3" />
                  </button>
                  <button onClick={deleteSelected} className="p-2 bg-black/80 backdrop-blur border border-[#333] text-red-500 hover:border-red-500 transition-colors" title="Delete Selected">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
          </div>

          {/* Layers / Properties Scroll Area */}
          <div className="flex-none lg:flex-1 lg:overflow-y-auto custom-scrollbar bg-[#0a0a0a]">
            <div className="p-4 md:p-5 border-b border-[#2a2a2a]">
              <h2 className="font-mono text-[10px] font-bold uppercase text-[#8e9192] mb-4 tracking-widest">Base Properties</h2>
              
              <div className="mb-6">
                <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">{selectedProduct.patternUrl ? 'Base Texture' : 'Base Color'}</label>
                <div className="flex flex-wrap gap-2 items-center">
                  {selectedProduct.patternUrl ? (
                    <button
                      className="w-8 h-8 rounded-full border-2 transition-all border-white scale-110"
                      title="Base Texture"
                      style={{ 
                        backgroundColor: 'transparent',
                        backgroundImage: `url(${selectedProduct.patternUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                  ) : (
                    selectedProduct.colors.map(colorName => {
                      const hex = (selectedProduct.colorHexes && selectedProduct.colorHexes[colorName]) || '#ffffff';
                      return (
                        <button
                          key={colorName}
                          onClick={() => setSelectedColor(hex)}
                          title={colorName}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${selectedColor === hex ? 'border-white scale-110' : 'border-[#333] hover:border-[#666]'}`}
                          style={{ backgroundColor: hex }}
                        />
                      );
                    })
                  )}
                </div>
              </div>

             {/* Placement Mapping (Mobile Only) */}
             {activeObject && (
               <div className="mb-6 lg:hidden border-t border-[#2a2a2a] pt-6">
                 <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">UV Mapping Tools</label>
                 <div className="grid grid-cols-2 gap-2">
                    <button onClick={moveToFront} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192] shadow-sm">Face Front</button>
                    <button onClick={moveToBack} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192] shadow-sm">Face Back</button>
                    <button onClick={moveToLeftSleeve} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192] shadow-sm">L-Sleeve</button>
                    <button onClick={moveToRightSleeve} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192] shadow-sm">R-Sleeve</button>
                 </div>
                 
                 {(activeObject as any).isColorableSvg && (
                   <div className="mt-6 border-t border-[#2a2a2a] pt-6">
                     <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">Sticker Color</label>
                     <div className="flex flex-wrap gap-3 items-center bg-[#0a0a0a] p-3 border border-[#2a2a2a] rounded-sm">
                       {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map(color => (
                         <button
                           key={color}
                           onClick={() => changeSvgColor(color)}
                           className="w-7 h-7 rounded-full border-2 border-[#333] hover:border-white hover:scale-110 transition-all duration-300 shadow-md"
                           style={{ backgroundColor: color }}
                         />
                       ))}
                       <div className="relative w-7 h-7 rounded-full border-2 border-[#333] overflow-hidden ml-1 flex items-center justify-center bg-gradient-to-br from-red-500 via-green-500 to-blue-500 hover:border-white hover:scale-110 transition-all duration-300 cursor-pointer shadow-md">
                         <input 
                           type="color" 
                           className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer opacity-0"
                           onChange={(e) => changeSvgColor(e.target.value)}
                         />
                       </div>
                     </div>
                   </div>
                 )}
               </div>
             )}

              <div className="flex flex-col gap-4">
                 <div>
                    <label className="font-mono text-[10px] uppercase text-[#666] mb-2 block tracking-widest">Upload Custom Asset</label>
                    <div className="relative">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleLogoUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="bg-[#111] border border-[#333] hover:border-white transition-colors text-center font-mono font-bold uppercase text-[9px] py-2 cursor-pointer flex items-center justify-center gap-2 text-[#8e9192] hover:text-white">
                         <Upload className="w-3 h-3" /> Select Sticker Asset
                      </div>
                    </div>
                 </div>
              </div>
            </div>

            {/* Assets Library (Stickers) */}
            <div className="p-4 md:p-5 border-b lg:border-b-0 border-[#2a2a2a] bg-[#0a0a0a]">
               <button 
                 onClick={() => setIsStickersOpen(!isStickersOpen)}
                 className="flex w-full justify-between items-center lg:mb-5 lg:pointer-events-none group"
               >
                 <div className="flex items-center gap-2">
                   <Sparkles className="w-3 h-3 text-[#8e9192] lg:hidden group-hover:text-white transition-colors" />
                   <h2 className="font-mono text-[10px] font-bold uppercase text-[#8e9192] tracking-widest group-hover:text-white transition-colors">Assets Library</h2>
                 </div>
                 <div className="lg:hidden w-6 h-6 rounded-full bg-[#111] flex items-center justify-center border border-[#333] group-hover:border-[#666] transition-all">
                   <ChevronRight className={`w-3 h-3 text-[#8e9192] group-hover:text-white transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${isStickersOpen ? 'rotate-90' : ''}`} />
                 </div>
               </button>
               <div className={`grid lg:grid grid-cols-3 lg:grid-cols-4 gap-2 lg:gap-3 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] overflow-hidden lg:overflow-visible ${isStickersOpen ? 'opacity-100 mt-5 max-h-[4000px]' : 'opacity-0 lg:opacity-100 max-h-0 lg:max-h-[4000px] lg:mt-5'}`}>
                 {DEMO_STICKERS.map((s, idx) => {
                   const isSelected = isAssetOnCanvas(s.url);
                   return (
                   <button 
                     key={idx}
                     onClick={() => {
                        if (isSelected) {
                           removeStickerByUrl(s.url);
                        } else {
                           addSticker(s.url, s.label, false);
                        }
                     }}
                     className={`aspect-square bg-[#0a0a0a] border ${isSelected ? 'border-white/50' : 'border-[#2a2a2a]'} hover:border-white transition-all duration-300 p-2 flex items-center justify-center relative group overflow-hidden`}
                   >
                     <PremiumImage src={encodeAssetUrl(getOptimizedUrl(s.url, 120, 120))} loading={idx < 16 ? 'eager' : 'lazy'} alt={s.label || "Sticker"} className="max-w-full max-h-full object-contain pointer-events-none group-hover:scale-110 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] relative z-10" />
                     {isSelected && (
                       <div className="absolute top-2 right-2 z-30 bg-black/80 backdrop-blur-md border border-white/20 text-white w-4 h-4 rounded-full flex items-center justify-center shadow-xl animate-in zoom-in duration-300">
                         <svg width="8" height="8" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                           <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                         </svg>
                       </div>
                     )}
                     <div className="absolute inset-x-0 bottom-0 p-1 pt-6 bg-gradient-to-t from-[#000] via-[#000]/80 to-transparent pointer-events-none opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                        <span className={`block text-[7px] ${isSelected ? 'text-white' : 'text-white/90'} font-mono text-center uppercase tracking-wider truncate leading-tight`}>
                          {s.label}
                        </span>
                     </div>
                   </button>
                 )})}
               </div>
            </div>
          </div>
        </div>

        {/* MIDDLE PANEL: 3D Stage */}
        <div className="w-full lg:flex-1 relative flex flex-col bg-[radial-gradient(circle_at_center,_#3a3a3a_0%,_#111111_100%)] h-[45vh] lg:h-auto min-h-[300px] md:min-h-[400px] overflow-hidden order-1 lg:order-2 flex-shrink-0 sticky lg:relative top-0 z-20">
          
          {/* Interaction Toggle */}
          <button 
            onClick={() => setMobileInteraction(prev => ({ ...prev, '3d': !prev['3d'] }))}
            className={`absolute top-4 right-4 z-30 p-2 backdrop-blur border transition-all shadow-[0_4px_12px_rgba(0,0,0,0.5)] flex items-center gap-2 ${mobileInteraction['3d'] ? 'bg-white text-black border-white' : 'bg-black/80 border-[#333] text-[#8e9192] hover:text-white'}`}
          >
            {mobileInteraction['3d'] ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest pr-1">Lock 3D</span>
              </>
            ) : (
              <>
                <Hand className="w-3.5 h-3.5" />
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest pr-1">Interact 3D</span>
              </>
            )}
          </button>

          <div className="absolute inset-0 z-0">
            {/* Scroll shield: prevents 3D canvas from swallowing events when locked */}
            {!mobileInteraction['3d'] && (
              <div className="absolute inset-0 z-20 touch-auto" />
            )}
            <ThreeCanvas gl={{ preserveDrawingBuffer: true, antialias: true }} camera={{ position: [-1.287, -0.113, 1.325], fov: 45 }} className="w-full h-full three-canvas-wrapper">
              <CinematicCamera />
              <ambientLight intensity={0.5} />
              <directionalLight position={[5, 5, 5]} intensity={1} />
              <directionalLight position={[-5, 5, -5]} intensity={0.5} />
              <Environment preset="city" />
              
              <Suspense fallback={null}>
                <ModelViewer 
                  url="/tshirt.glb" 
                  textureCanvas={fabricCanvas?.getElement()} 
                  textureVersion={textureVersion} 
                  color={selectedColor}
                  patternUrl={selectedPattern}
                  patternType={patternType}
                  onTextureReady={handleTextureReady}
                />
              </Suspense>
              
              <OrbitControls 
                enablePan={true} 
                enableZoom={true} 
                minDistance={1} 
                maxDistance={5} 
                enabled={mobileInteraction['3d']}
              />
              <ContactShadows position={[0, -1.2, 0]} opacity={0.7} scale={10} blur={2} far={4} />
            </ThreeCanvas>
          </div>

          <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md px-2 py-1 md:px-3 md:py-1.5 text-[8px] md:text-[10px] font-mono uppercase tracking-widest text-[#8e9192] border border-[#333] z-10 pointer-events-none">
             Viewport: 3D Render
          </div>
        </div>

        {/* RIGHT PANEL: Configuration & Cart */}
        <div className="w-full lg:w-[300px] bg-[#0a0a0a] border-l border-[#2a2a2a] flex flex-col flex-shrink-0 order-3 lg:order-3 lg:h-full lg:overflow-y-auto">
          <div className="p-4 border-b border-[#2a2a2a] bg-[#0f0f0f]">
             <h2 className="font-label-caps text-[10px] font-bold uppercase text-[#8e9192] tracking-widest">Production Config</h2>
          </div>

          <div className="flex-1 p-6 flex flex-col gap-8">
             {/* Sizes */}
             <div>
               <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">Select Size</label>
               <div className="grid grid-cols-3 gap-2">
                 {selectedProduct?.sizes?.map(s => (
                   <button 
                     key={s} 
                     onClick={() => setSelectedSize(s)}
                     className={`py-2 text-xs font-mono uppercase border transition-colors ${
                       selectedSize === s ? 'bg-white text-black border-white' : 'bg-[#111] text-[#8e9192] border-[#333] hover:border-[#666] hover:text-white'
                     }`}
                   >
                     {s}
                   </button>
                 ))}
               </div>
             </div>
             
             {/* Placement Mapping (Visuals) */}
             {activeObject && (
               <div className="hidden lg:block">
                 <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">UV Mapping Tools</label>
                 <div className="grid grid-cols-2 gap-2">
                    <button onClick={moveToFront} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192]">Face Front</button>
                    <button onClick={moveToBack} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192]">Face Back</button>
                    <button onClick={moveToLeftSleeve} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192]">L-Sleeve</button>
                    <button onClick={moveToRightSleeve} className="px-3 py-3 bg-[#0a0a0a] border border-[#2a2a2a] text-[9px] uppercase font-mono font-bold hover:border-white hover:text-white hover:bg-[#111] transition-all duration-300 ease-out text-[#8e9192]">R-Sleeve</button>
                 </div>
                 
                 {(activeObject as any).isColorableSvg && (
                   <div className="mt-6 border-t border-[#2a2a2a] pt-6">
                     <label className="font-mono text-[10px] uppercase text-[#666] mb-3 block tracking-widest">Sticker Color</label>
                     <div className="flex flex-wrap gap-2 items-center">
                       {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map(color => (
                         <button
                           key={color}
                           onClick={() => changeSvgColor(color)}
                           className="w-6 h-6 rounded-full border border-[#333] hover:border-white hover:scale-110 transition-all shadow-sm shadow-black/50"
                           style={{ backgroundColor: color }}
                         />
                       ))}
                       <div className="relative w-6 h-6 rounded-full border border-[#333] overflow-hidden ml-2 flex items-center justify-center bg-gradient-to-br from-red-500 via-green-500 to-blue-500 hover:border-white hover:scale-110 transition-all cursor-pointer">
                         <input 
                           type="color" 
                           className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer opacity-0"
                           onChange={(e) => changeSvgColor(e.target.value)}
                         />
                       </div>
                     </div>
                   </div>
                 )}
               </div>
             )}

          </div>

          <div className="p-6 border-t border-[#2a2a2a] bg-[#0f0f0f]">
             <div className="flex justify-between items-end mb-6">
               <span className="font-mono text-[10px] uppercase text-[#666] tracking-widest">Total Valuation</span>
               <span className="font-mono text-xl font-bold uppercase text-white">₹{(selectedProduct.price + customizationPrice).toFixed(2)}</span>
             </div>
             {(() => {
               const currentDesignSignature = buildCustomizerDesignSignature({
                 productId: selectedProduct.id,
                 color: selectedColor,
                 size: selectedSize,
                 textureVersion,
                 patternUrl: selectedPattern,
               });
               const isCurrentDesignInCart = cart.some(
                 (item) => item.customDesign?.designSignature === currentDesignSignature
               );

               return (
                 <button 
                   onClick={async () => {
                     if (isCurrentDesignInCart) {
                       onOpenCart?.();
                       return;
                     }
                     setIsAddingToCart(true);
                     
                     const uploadBase64 = async (base64Str: string) => {
                       if (!base64Str || !base64Str.startsWith('data:image')) return base64Str;
                       try {
                         const res = await fetch(apiUrl('/api/upload'), {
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

                     let dataUrl = fabricCanvas?.toDataURL({ format: 'png', multiplier: 2 }) || '';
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
                     
                     let layout2DPreview = dataUrl;

                     const layouts: any = { front: [], back: [], leftSleeve: [], rightSleeve: [] };
                     if (fabricCanvas) {
                        fabricCanvas.getObjects().forEach((obj: any) => {
                          const isTop = obj.top < ((fabricCanvas?.height || 2048) * 0.3);
                          const isLeft = obj.left < ((fabricCanvas?.width || 2048) * 0.5);
                          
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
                            coloredUrl: obj.stickerColor && obj.toDataURL ? obj.toDataURL({ format: 'png', multiplier: 6 }) : undefined,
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

                     setLoadingProgress(100);
                     setTimeout(() => {
                       onAddToCart(selectedProduct, quantity, finalColorName, selectedSize, {
                         dataUrl,
                         previewImage,
                         layout2DPreview,
                         layouts,
                         totalPrice: selectedProduct.price + customizationPrice,
                         designSignature: currentDesignSignature,
                       });
                       setIsAddingToCart(false);
                     }, 400);
                   }}
                   disabled={isAddingToCart}
                   className={`w-full relative overflow-hidden font-label-caps text-xs uppercase py-4 border transition-all duration-500 flex items-center justify-center gap-3 tracking-widest font-bold ${
                     isAddingToCart
                       ? 'bg-[#000] text-white border-[#333] cursor-wait'
                       : isCurrentDesignInCart
                         ? 'bg-green-500 text-black border-green-500 hover:bg-green-400'
                         : 'bg-white text-black border-white hover:bg-black hover:text-white'
                   }`}
                 >
                   {isAddingToCart && (
                     <>
                       {/* Scanning background layer */}
                       <div className="absolute inset-0 z-0 overflow-hidden opacity-50">
                         <div className="w-[200%] h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
                         <style>{`
                           @keyframes shimmer {
                             100% { transform: translateX(50%); }
                           }
                         `}</style>
                       </div>
                       {/* Precise bottom progress line */}
                       <div 
                         className="absolute bottom-0 left-0 h-[2px] bg-white z-0 transition-all duration-300 ease-out" 
                         style={{ width: `${Math.min(loadingProgress, 100)}%` }}
                       >
                         <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-[2px] bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.8)]" />
                       </div>
                       {/* Abstract tech grid pattern overlay */}
                       <div className="absolute inset-0 z-0 opacity-[0.15] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
                     </>
                   )}
                   <span className={`relative z-10 flex items-center ${isAddingToCart ? 'justify-between w-full px-4' : 'justify-center gap-2'}`}>
                     {isAddingToCart ? (
                       <>
                          <div className="flex items-center gap-3 text-white">
                            <Loader2 className="w-3.5 h-3.5 animate-[spin_1.5s_cubic-bezier(0.68,-0.55,0.26,1.55)_infinite] text-[#8e9192]" />
                            <span className="tracking-[0.2em] text-[9px] text-[#e0e0e0]">
                              {loadingProgress < 25 ? 'RASTERIZING...' : 
                               loadingProgress < 50 ? 'MAPPING UV...' : 
                               loadingProgress < 75 ? 'GENERATING...' : 'FINALIZING...'}
                            </span>
                          </div>
                          <div className="flex items-baseline font-mono text-[10px] text-[#8e9192] tracking-widest">
                            [<span className="text-white font-bold w-[3ch] text-right inline-block">{Math.min(Math.round(loadingProgress), 100)}</span>%]
                          </div>
                       </>
                     ) : isCurrentDesignInCart ? (
                       <>
                         <Check className="w-4 h-4" />
                         <span>Added to Bag · View Cart</span>
                       </>
                     ) : (
                       <span className="w-full text-center">Add To Batch</span>
                     )}
                   </span>
                 </button>
               );
             })()}
          </div>
        </div>
        
      </div>
    </div>
  );
}
