import re

def remove_local_declaration(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    # Remove the local declaration of PremiumImage
    pattern = re.compile(r'const PremiumImage = \(\{ src, alt, className, \.\.\.props \}: any\) => \{[\s\S]*?return \([\s\S]*?<\/?PremiumImage[\s\S]*?\);[\s\S]*?\};\n*', re.MULTILINE)
    
    content = pattern.sub('', content)

    with open(filepath, 'w') as f:
        f.write(content)

remove_local_declaration('src/components/ProductCard.tsx')
remove_local_declaration('src/components/ProductPage.tsx')

print("Fixed local declarations.")
