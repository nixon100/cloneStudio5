import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

old_remove = """      const urls: string[] = [];
      if (itemToRemove.customDesign.previewImage) urls.push(itemToRemove.customDesign.previewImage);
      if (itemToRemove.customDesign.previewImages) urls.push(...(Object.values(itemToRemove.customDesign.previewImages) as string[]));
      if (itemToRemove.customDesign.stickerOnlyImages) urls.push(...(Object.values(itemToRemove.customDesign.stickerOnlyImages) as string[]));"""

new_remove = """      const urls: string[] = [];
      if (itemToRemove.customDesign.dataUrl) urls.push(itemToRemove.customDesign.dataUrl);
      if (itemToRemove.customDesign.previewImage) urls.push(itemToRemove.customDesign.previewImage);
      if (itemToRemove.customDesign.layout2DPreview) urls.push(itemToRemove.customDesign.layout2DPreview);
      if (itemToRemove.customDesign.previewImages) urls.push(...(Object.values(itemToRemove.customDesign.previewImages) as string[]));
      if (itemToRemove.customDesign.stickerOnlyImages) urls.push(...(Object.values(itemToRemove.customDesign.stickerOnlyImages) as string[]));"""

if old_remove in content:
    content = content.replace(old_remove, new_remove)
    with open('src/App.tsx', 'w') as f:
        f.write(content)
    print("Patched App.tsx successfully")
else:
    print("Could not find old remove logic")
