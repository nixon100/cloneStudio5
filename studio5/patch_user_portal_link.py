import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

old_link = """                                     {(item.customDesign?.layout2DPreview || item.customDesign?.dataUrl) ? (
                                       <Link to={`/product/${item.product.id}`} state={{ customDesign: item.customDesign, selectedColor: item.selectedColor, orderProduct: item.product }} className="relative group block">
                                         <img 
                                           src={item.customDesign.layout2DPreview || item.customDesign.dataUrl} 
                                           alt="2D Layout" 
                                           className="w-16 h-16 object-contain border border-[#444748] rounded bg-[#18181c] transition-all duration-300"
                                         />
                                         <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                                           <span className="text-[7px] font-bold text-white uppercase tracking-wider">2D</span>
                                          </div>
                                        </Link>"""

new_link = """                                     {(item.customDesign?.layout2DPreview || item.customDesign?.dataUrl) ? (
                                       <a href={item.customDesign.layout2DPreview || item.customDesign.dataUrl} target="_blank" rel="noopener noreferrer" className="relative group block cursor-zoom-in">
                                         <img 
                                           src={item.customDesign.layout2DPreview || item.customDesign.dataUrl} 
                                           alt="2D Layout" 
                                           className="w-16 h-16 object-contain border border-[#444748] rounded bg-[#18181c] hover:opacity-80 transition-opacity"
                                         />
                                         <div className="absolute top-1 left-1 bg-black/80 px-1 rounded border border-white/10 pointer-events-none">
                                           <span className="text-[7px] font-bold text-white uppercase tracking-wider">2D</span>
                                          </div>
                                        </a>"""

content = content.replace(old_link, new_link)

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)
