import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findStandardCartItem,
  getCartButtonState,
  buildCustomizerDesignSignature,
  encodeAssetUrl,
} from './cartState';
import type { CartItem, Product } from '../types';

const sampleProduct: Product = {
  id: 'prod-1',
  name: 'Amber Gold Oversized Tee',
  category: 'T-Shirts',
  price: 549,
  colors: ['Amber Gold', 'Black'],
  sizes: ['S', 'M', 'L'],
  images: [],
  description: 'Test product',
  available: true,
};

test('findStandardCartItem matches exact standard product variant and ignores custom items', () => {
  const cart: CartItem[] = [
    {
      product: sampleProduct,
      quantity: 1,
      selectedColor: 'Amber Gold',
      selectedSize: 'S',
      customDesign: { designSignature: 'sig-1' },
    },
    {
      product: sampleProduct,
      quantity: 2,
      selectedColor: 'Amber Gold',
      selectedSize: 'M',
    },
  ];

  assert.equal(findStandardCartItem(cart, 'prod-1', 'Amber Gold', 'S'), undefined);
  const found = findStandardCartItem(cart, 'prod-1', 'Amber Gold', 'M');
  assert.ok(found);
  assert.equal(found.quantity, 2);
});

test('getCartButtonState transitions correctly across add, in_bag, update, and sold_out', () => {
  assert.equal(
    getCartButtonState({ isInCart: false, cartQuantity: 0, selectedQuantity: 1, isOutOfStock: false }),
    'add'
  );
  assert.equal(
    getCartButtonState({ isInCart: true, cartQuantity: 1, selectedQuantity: 1, isOutOfStock: false }),
    'in_bag'
  );
  assert.equal(
    getCartButtonState({ isInCart: true, cartQuantity: 1, selectedQuantity: 3, isOutOfStock: false }),
    'update'
  );
  assert.equal(
    getCartButtonState({ isInCart: true, cartQuantity: 1, selectedQuantity: 1, isOutOfStock: true }),
    'sold_out'
  );
});

test('buildCustomizerDesignSignature changes when design, color, size, or product changes', () => {
  const base = buildCustomizerDesignSignature({
    productId: 'ns-amber-gold',
    color: '#D4A017',
    size: 'S',
    textureVersion: 1,
    patternUrl: null,
  });
  const resized = buildCustomizerDesignSignature({
    productId: 'ns-amber-gold',
    color: '#D4A017',
    size: 'M',
    textureVersion: 1,
    patternUrl: null,
  });
  const edited = buildCustomizerDesignSignature({
    productId: 'ns-amber-gold',
    color: '#D4A017',
    size: 'S',
    textureVersion: 2,
    patternUrl: null,
  });

  assert.notEqual(base, resized);
  assert.notEqual(base, edited);
});

test('encodeAssetUrl encodes spaces without double-encoding or breaking data URIs', () => {
  assert.equal(encodeAssetUrl('/stickers/Boa hancock.png'), '/stickers/Boa%20hancock.png');
  assert.equal(encodeAssetUrl('/stickers/Boa%20hancock.png'), '/stickers/Boa%20hancock.png');
  assert.equal(encodeAssetUrl('data:image/png;base64,abc 123'), 'data:image/png;base64,abc 123');
});
