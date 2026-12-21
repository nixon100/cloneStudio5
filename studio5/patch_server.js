const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace(
  `    if (useMongo) {
      const products = await ProductModel.find({});
      if (products.length > 0) return res.json(products);
    }
    const products = readJSON<Product[]>(PRODUCTS_FILE);
    res.json(products);`,
  `    let allProducts: Product[] = [];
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
    res.json(allProducts);`
);
fs.writeFileSync('server.ts', code);
