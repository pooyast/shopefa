export function toggleFavorite(favorites, productId) {
  return favorites.includes(productId) ? favorites.filter(id => id !== productId) : [...favorites, productId];
}
