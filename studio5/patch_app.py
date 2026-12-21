import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

old_route = """function ProductRoute({ allProducts, language, handleAddToCart, wishlist, toggleWishlist, loadDynamicProducts, handleCustomizeProduct }: any) {
  const { id } = useParams();
  const navigate = useNavigate();
  const product = allProducts.find((p: any) => p.id === id);"""

new_route = """function ProductRoute({ allProducts, language, handleAddToCart, wishlist, toggleWishlist, loadDynamicProducts, handleCustomizeProduct }: any) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const product = allProducts.find((p: any) => p.id === id) || location.state?.orderProduct;"""

content = content.replace(old_route, new_route)

with open('src/App.tsx', 'w') as f:
    f.write(content)
