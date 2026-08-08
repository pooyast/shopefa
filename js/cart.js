export const cartCount = cart => cart.reduce((sum, item) => sum + item.quantity, 0);

export function addCartItem(cart, productId, quantity = 1, variants = {}) {
  const key = `${productId}:${variants.color || ""}:${variants.size || ""}`;
  const current = cart.find(item => item.key === key);
  if (current) return cart.map(item => item.key === key ? { ...item, quantity: item.quantity + quantity } : item);
  return [...cart, { key, productId, quantity, variants }];
}

export function changeQuantity(cart, key, delta) {
  return cart.map(item => item.key === key ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item);
}

export const removeCartItem = (cart, key) => cart.filter(item => item.key !== key);

export function totals(cart, products) {
  const subtotal = cart.reduce((sum, item) => sum + (products.find(p => p.id === item.productId)?.price || 0) * item.quantity, 0);
  const original = cart.reduce((sum, item) => sum + (products.find(p => p.id === item.productId)?.oldPrice || 0) * item.quantity, 0);
  const discount = Math.max(0, original - subtotal);
  const shipping = subtotal === 0 || subtotal >= 150 ? 0 : 8;
  return { subtotal, discount, shipping, total: subtotal + shipping };
}
