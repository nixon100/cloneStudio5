#!/bin/bash
sed -i 's/img.scaleToWidth(1509.14);/img.scaleToWidth(isMobile ? 754.57 : 1509.14);/' src/components/ApparelCustomizer.tsx
sed -i 's/left: 787.2,/left: isMobile ? 393.6 : 787.2,/' src/components/ApparelCustomizer.tsx
sed -i 's/top: 1490.76,/top: isMobile ? 745.38 : 1490.76,/' src/components/ApparelCustomizer.tsx
sed -i 's/left: 512,/left: (fabricCanvas?.width || 2048) \/ 4,/g' src/components/ApparelCustomizer.tsx
sed -i 's/left: 256,/left: (fabricCanvas?.width || 2048) \/ 4,/g' src/components/ApparelCustomizer.tsx
sed -i 's/top: 550,/top: (fabricCanvas?.height || 2048) \/ 3.7,/g' src/components/ApparelCustomizer.tsx
sed -i 's/left: 768,/left: ((fabricCanvas?.width || 2048) \/ 4) \* 3,/g' src/components/ApparelCustomizer.tsx
sed -i 's/left: 1536,/left: ((fabricCanvas?.width || 2048) \/ 4) \* 3,/g' src/components/ApparelCustomizer.tsx
sed -i 's/top: 1100/top: (fabricCanvas?.height || 2048) * 0.55/g' src/components/ApparelCustomizer.tsx
sed -i 's/top: 300/top: (fabricCanvas?.height || 2048) * 0.15/g' src/components/ApparelCustomizer.tsx
sed -i 's/top: 150/top: (fabricCanvas?.height || 2048) * 0.15/g' src/components/ApparelCustomizer.tsx
sed -i 's/scaleToWidth(200)/scaleToWidth((fabricCanvas?.width || 2048) \/ 10)/g' src/components/ApparelCustomizer.tsx
sed -i 's/scaleToWidth(100)/scaleToWidth((fabricCanvas?.width || 2048) \/ 20)/g' src/components/ApparelCustomizer.tsx
sed -i 's/obj.top < 600/obj.top < ((fabricCanvas?.height || 2048) * 0.3)/g' src/components/ApparelCustomizer.tsx
sed -i 's/obj.left < 1024/obj.left < ((fabricCanvas?.width || 2048) * 0.5)/g' src/components/ApparelCustomizer.tsx
