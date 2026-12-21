import re

def patch_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    # Add import
    if 'import PremiumImage from' not in content:
        content = re.sub(r'(import [^\n]+\n)', r'\1import PremiumImage from "./PremiumImage";\n', content, count=1)

    # Replace <img with <PremiumImage
    content = re.sub(r'<img\b', r'<PremiumImage', content)
    content = re.sub(r'</img>', r'</PremiumImage>', content)

    with open(filepath, 'w') as f:
        f.write(content)

targets = [
    'src/components/AdminPortal.tsx',
    'src/components/Navbar.tsx',
    'src/components/ApparelCustomizer.tsx',
    'src/App.tsx'
]

for t in targets:
    try:
        patch_file(t)
        print(f"Patched {t}")
    except Exception as e:
        print(f"Error on {t}: {e}")

