import { matchesSearch } from "./search.js";

export const defaultFilters = { minPrice: 0, maxPrice: 100000, minRating: 0, inStock: false, discounted: false, sort: "featured" };

export function filterProducts(products, state) {
  const f = state.filters;
  const result = products.filter(product =>
    matchesSearch(product, state.searchQuery) &&
    (state.selectedCategory === "all" || product.category === state.selectedCategory) &&
    product.price >= Number(f.minPrice || 0) && product.price <= Number(f.maxPrice || 100000) &&
    product.rating >= Number(f.minRating || 0) &&
    (!f.inStock || product.stock > 0) &&
    (!f.discounted || product.discount > 0)
  );
  const sorters = {
    newest: (a, b) => b.newest - a.newest,
    priceLow: (a, b) => a.price - b.price,
    priceHigh: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    featured: () => 0,
  };
  return result.sort(sorters[f.sort] || sorters.featured);
}
