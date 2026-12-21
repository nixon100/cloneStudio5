import { CartItem } from '../types';

export type CartButtonState = 'sold_out' | 'add' | 'update' | 'in_bag';

export function findStandardCartItem(
  cart: CartItem[] | undefined,
  productId: string,
  color: string,
  size: string
): CartItem | undefined {
  if (!cart || cart.length === 0) return undefined;
  return cart.find(
    (item) =>
      !item.customDesign &&
      item.product.id === productId &&
      item.selectedColor === color &&
      item.selectedSize === size
  );
}

export function getCartButtonState(params: {
  isInCart: boolean;
  cartQuantity: number;
  selectedQuantity: number;
  isOutOfStock: boolean;
}): CartButtonState {
  if (params.isOutOfStock) return 'sold_out';
  if (!params.isInCart) return 'add';
  if (params.selectedQuantity !== params.cartQuantity) return 'update';
  return 'in_bag';
}

export function buildCustomizerDesignSignature(params: {
  productId: string;
  color: string;
  size: string;
  textureVersion: number;
  patternUrl?: string | null;
}): string {
  return [
    params.productId,
    params.color.toLowerCase(),
    params.size,
    String(params.textureVersion),
    params.patternUrl || '',
  ].join('|');
}

export function encodeAssetUrl(url: string): string {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return encodeURI(url);
  }
}
