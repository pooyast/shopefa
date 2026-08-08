export const navItems = [
  { id: "home", label: "Home", icon: "house" },
  { id: "categories", label: "Categories", shortLabel: "Cat", icon: "layout-grid" },
  { id: "favorites", label: "Favorites", shortLabel: "Fav", icon: "heart" },
  { id: "cart", label: "Cart", icon: "shopping-bag" },
  { id: "profile", label: "Profile", icon: "user-round" },
];

export const pageTitle = page => ({ categories: "Categories", favorites: "Favorites", cart: "My Cart", profile: "Profile" }[page] || "");
