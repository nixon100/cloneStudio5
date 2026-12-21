import re

with open('src/components/ProductPage.tsx', 'r') as f:
    content = f.read()

premium_img_component = """
const PremiumImage = ({ src, alt, className, ...props }: any) => {
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => { setLoaded(false); }, [src]);
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      className={`${className} transition-all duration-1000 ease-out ${loaded ? 'opacity-100 blur-0 scale-100' : 'opacity-0 blur-md scale-[1.02]'}`}
      {...props}
    />
  );
};

export default function ProductPage({
"""

content = content.replace("export default function ProductPage({", premium_img_component)

content = content.replace("""              <img 
                src={imagesList[0]} 
                alt={`${product.name} primary`} 
                className="w-full h-full object-cover"
              />""", """              <PremiumImage 
                src={imagesList[0]} 
                alt={`${product.name} primary`} 
                className="w-full h-full object-cover"
              />""")

content = content.replace("""                   <img 
                     src={img} 
                     alt={`${product.name} view ${idx + 2}`}
                      className="w-full h-full object-cover "
                   />""", """                   <PremiumImage 
                     src={img} 
                     alt={`${product.name} view ${idx + 2}`}
                      className="w-full h-full object-cover "
                   />""")

content = content.replace("""                   <img 
                     src={img} 
                     alt={`${product.name} view ${idx + 4}`}
                      className="w-full h-full object-cover "
                   />""", """                   <PremiumImage 
                     src={img} 
                     alt={`${product.name} view ${idx + 4}`}
                      className="w-full h-full object-cover "
                   />""")


with open('src/components/ProductPage.tsx', 'w') as f:
    f.write(content)

print("ProductPage patched.")
