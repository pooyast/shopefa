export const normalize = value => value.trim().toLocaleLowerCase();
export function matchesSearch(product, query) {
  const needle = normalize(query);
  if (!needle) return true;
  return `${product.name} ${product.brand || ""} ${product.category} ${product.description}`.toLowerCase().includes(needle);
}
