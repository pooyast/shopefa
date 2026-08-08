export const navItems = [
  { id: "home", label: "خانه", icon: "house" },
  { id: "categories", label: "دسته‌بندی‌ها", shortLabel: "دسته‌ها", icon: "layout-grid" },
  { id: "favorites", label: "علاقه‌مندی‌ها", shortLabel: "پسندها", icon: "heart" },
  { id: "cart", label: "سبد خرید", icon: "shopping-bag" },
  { id: "profile", label: "حساب کاربری", icon: "user-round" },
];

export const pageTitle = page => ({ categories: "دسته‌بندی‌ها", favorites: "علاقه‌مندی‌ها", cart: "سبد خرید من", profile: "حساب کاربری" }[page] || "");
