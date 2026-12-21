import React, { useEffect, useState } from 'react';
import { useGLTF, Center } from '@react-three/drei';
import * as THREE from 'three';
import { apiUrl, resolveMediaUrl } from '../config/api';

interface ModelProps {
  url: string;
  textureCanvas?: HTMLCanvasElement | null;
  textureVersion?: number;
  color?: string; // T-shirt base color
  patternUrl?: string | null; // All-over pattern url
  patternType?: 'auto' | 'custom';
  onTextureReady?: () => void;
}

export default function ModelViewer({ url, textureCanvas, textureVersion, color, patternUrl, patternType = 'custom', onTextureReady }: ModelProps) {
  const { scene } = useGLTF(url);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const buildingTextureRef = React.useRef(false);

  useEffect(() => {
    if (textureCanvas && color) {
      buildingTextureRef.current = true;
      // Create an offscreen canvas to composite the color, pattern, and the fabric canvas (stickers)
      const compositedCanvas = document.createElement('canvas');
      compositedCanvas.width = textureCanvas.width;
      compositedCanvas.height = textureCanvas.height;
      const ctx = compositedCanvas.getContext('2d');

      if (ctx) {
        // 1. Fill the background with the selected t-shirt color
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, compositedCanvas.width, compositedCanvas.height);
        
        // Helper to finish up the texture creation
        const finishTexture = () => {
          // 3. Draw the fabric canvas (stickers) on top
          ctx.save();
          ctx.scale(1, -1);
          ctx.drawImage(textureCanvas, 0, -compositedCanvas.height);
          ctx.restore();

          const newTexture = new THREE.CanvasTexture(compositedCanvas);
          newTexture.anisotropy = 16;
          newTexture.colorSpace = THREE.SRGBColorSpace;
          newTexture.flipY = false;
          setTexture(prev => {
            if (prev) prev.dispose();
            return newTexture;
          });
          buildingTextureRef.current = false;
        };

        // 2. Draw the pattern if provided
        if (patternUrl) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (patternType === 'auto') {
              // Create a seamless tile from a crop of the product photo
              const cropCanvas = document.createElement('canvas');
              const cropCtx = cropCanvas.getContext('2d');
              
              if (cropCtx) {
                // Crop from the middle-lower part to avoid collar and sleeves
                const cropSize = Math.floor(Math.min(img.width, img.height) * 0.3);
                const cropX = Math.floor((img.width - cropSize) / 2);
                const cropY = Math.floor(img.height * 0.55);
                
                cropCanvas.width = cropSize * 2;
                cropCanvas.height = cropSize * 2;
                
                // Top-left
                cropCtx.drawImage(img, cropX, cropY, cropSize, cropSize, 0, 0, cropSize, cropSize);
                
                // Top-right (flip horizontal)
                cropCtx.save();
                cropCtx.translate(cropSize * 2, 0);
                cropCtx.scale(-1, 1);
                cropCtx.drawImage(img, cropX, cropY, cropSize, cropSize, 0, 0, cropSize, cropSize);
                cropCtx.restore();
                
                // Bottom-left (flip vertical)
                cropCtx.save();
                cropCtx.translate(0, cropSize * 2);
                cropCtx.scale(1, -1);
                cropCtx.drawImage(img, cropX, cropY, cropSize, cropSize, 0, 0, cropSize, cropSize);
                cropCtx.restore();
                
                // Bottom-right (flip both)
                cropCtx.save();
                cropCtx.translate(cropSize * 2, cropSize * 2);
                cropCtx.scale(-1, -1);
                cropCtx.drawImage(img, cropX, cropY, cropSize, cropSize, 0, 0, cropSize, cropSize);
                cropCtx.restore();
                
                const pattern = ctx.createPattern(cropCanvas, 'repeat');
                if (pattern) {
                  // Use source-over so it uses the exact colors from the image (ignoring base color which might be wrong)
                  ctx.globalCompositeOperation = 'source-over';
                  ctx.fillStyle = pattern;
                  
                  // Fill the canvas with the repeating pattern
                  ctx.fillRect(0, 0, compositedCanvas.width, compositedCanvas.height);
                }
              }
            } else {
              // Custom pattern uploaded by user - tile it across the texture
              const pattern = ctx.createPattern(img, 'repeat');
              if (pattern) {
                ctx.globalCompositeOperation = 'source-over';
                ctx.fillStyle = pattern;
                ctx.fillRect(0, 0, compositedCanvas.width, compositedCanvas.height);
              } else {
                ctx.globalCompositeOperation = 'source-over';
                ctx.drawImage(img, 0, 0, compositedCanvas.width, compositedCanvas.height);
              }
            }
            
            ctx.globalCompositeOperation = 'source-over'; // Reset
            finishTexture();
          };
          img.onerror = () => {
             console.error("Error loading pattern URL:", patternUrl);
             finishTexture();
          };
          // Proxy to bypass CORS issues for external pattern images
          img.src = patternUrl.startsWith('/') || patternUrl.startsWith('data:') 
            ? resolveMediaUrl(patternUrl) 
            : apiUrl(`/api/proxy-image?url=${encodeURIComponent(patternUrl)}`);
        } else {
          finishTexture();
        }
      }
    }
  }, [textureCanvas, color, textureVersion, patternUrl, patternType]);

  useEffect(() => {
    if (texture) {
      texture.needsUpdate = true;
    }
  }, [texture]);

  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
         if (!child.userData.materialCloned) {
            child.material = child.material.clone();
            child.userData.materialCloned = true;
         }
         
         if (child.material instanceof THREE.MeshStandardMaterial || child.material instanceof THREE.MeshBasicMaterial) {
            if (texture) {
               child.material.map = texture;
               child.material.transparent = false; // Revert to false so the mesh doesn't disappear
               child.material.needsUpdate = true;
               child.material.color.set('#ffffff');
            } else if (color) {
               child.material.color.set(color);
            }
         }
        }
      });
      // Notify parent that the texture/color has been applied to the model
      if (!buildingTextureRef.current) {
        onTextureReady?.();
      }
    }
  }, [scene, texture, color, onTextureReady]);

  return (
    <Center position={[0, 0, 0]}>
      <group scale={1.5}>
        <primitive object={scene} dispose={null} />
      </group>
    </Center>
  );
}

useGLTF.preload('/tshirt.glb');
