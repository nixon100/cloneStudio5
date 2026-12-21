import re

with open('src/components/ApparelCustomizer.tsx', 'r') as f:
    content = f.read()

# Add import
import_stmt = "import { CinematicCamera } from './CinematicCamera';\n"
content = re.sub(r'(import ModelViewer from)', f'{import_stmt}\\1', content)

# Add component
target_canvas = '<ThreeCanvas gl={{ preserveDrawingBuffer: true }} camera={{ position: [-1.287, -0.113, 1.325], fov: 45 }} className="w-full h-full three-canvas-wrapper absolute inset-0 z-0">\n'
new_canvas = target_canvas + '            <CinematicCamera />\n'
content = content.replace(target_canvas, new_canvas)

with open('src/components/ApparelCustomizer.tsx', 'w') as f:
    f.write(content)

print("Patched Customizer")
