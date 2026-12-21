import re

with open('src/components/ProductCard.tsx', 'r') as f:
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
      className={`${className} transition-all duration-1000 ease-out ${loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-md scale-105'}`}
      {...props}
    />
  );
};

export default function ProductCard({
"""

content = content.replace("export default function ProductCard({", premium_img_component)

old_img = """        <img 
          src={imagesList[activeImgIdx]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition-all duration-700 pointer-events-none"
        />"""

new_img = """        <PremiumImage 
          src={imagesList[activeImgIdx]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 pointer-events-none"
        />"""

content = content.replace(old_img, new_img)

with open('src/components/ProductCard.tsx', 'w') as f:
    f.write(content)

print("ProductCard patched.")
