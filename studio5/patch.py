import re

with open('server.ts', 'r') as f:
    content = f.read()

old_code = """    if (useMongo) {
      const products = await ProductModel.find({});
      if (products.length > 0) return res.json(products);
    }
    const products = readJSON<Product[]>(PRODUCTS_FILE);
    res.json(products);"""

new_code = """    let allProducts: Product[] = [];
    if (useMongo) {
      allProducts = await ProductModel.find({});
    }
    const localProducts = readJSON<Product[]>(PRODUCTS_FILE);
    const existingIds = new Set(allProducts.map(p => p.id));
    localProducts.forEach(lp => {
      if (!existingIds.has(lp.id)) {
        allProducts.push(lp);
      }
    });
    res.json(allProducts);"""

content = content.replace(old_code, new_code)

with open('server.ts', 'w') as f:
    f.write(content)
