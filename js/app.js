import { products, categories, brands, slides } from "./products.js";
import { load, save } from "./storage.js";
import { addCartItem, cartCount, changeQuantity, removeCartItem, totals } from "./cart.js";
import { toggleFavorite } from "./favorites.js";
import { defaultFilters, filterProducts } from "./filters.js";
import { navItems, pageTitle } from "./navigation.js";

const content = document.querySelector("#app-content");
const nav = document.querySelector("#bottom-nav");
const overlayRoot = document.querySelector("#overlay-root");
const toast = document.querySelector("#toast");
const APP_VERSION = "1.0.0";

const state = {
  products,
  cart: load("cart", [
    { key: "headphones::", productId: "headphones", quantity: 1, variants: {} },
    { key: "sneakers::", productId: "sneakers", quantity: 1, variants: {} },
  ]),
  favorites: load("favorites", []),
  selectedCategory: "all",
  searchQuery: "",
  filters: { ...defaultFilters },
  activeNavigation: "home",
  selectedProduct: null,
  priorPage: "home",
  heroIndex: 0,
  heroPaused: false,
  detailQuantity: 1,
  selectedColor: 0,
  selectedSize: 0,
  galleryIndex: 0,
  theme: document.documentElement.dataset.theme || "light",
};

const number = value => new Intl.NumberFormat("fa-IR").format(value);
const persianDigits = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);
const money = value => new Intl.NumberFormat("fa-IR", { style: "currency", currency: "USD", currencyDisplay: "name", maximumFractionDigits: 0 }).format(value);
const icon = (name, classes = "icon") => `<img class="${classes}" src="./vendor/lucide/${name}.svg" alt="" aria-hidden="true">`;
const productById = id => products.find(product => product.id === id);

function persist() {
  save("cart", state.cart);
  save("favorites", state.favorites);
  save("theme", state.theme);
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = state.theme;
  persist();
  closeOverlay();
  render({ preserveScroll: true });
  showToast(`حالت ${state.theme === "dark" ? "تیره" : "روشن"} فعال شد`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 1900);
}

function categoryRail() {
  return `<div class="category-rail" aria-label="دسته‌بندی محصولات">
    ${categories.map(category => `<button class="category-button ${state.selectedCategory === category.id ? "is-active" : ""}" data-category="${category.id}" aria-pressed="${state.selectedCategory === category.id}">
      <span class="category-icon">${icon(category.icon)}</span><span class="category-name">${category.name}</span>
    </button>`).join("")}
  </div>`;
}

function brandRail() {
  return `<div class="brand-rail" aria-label="خرید بر اساس برند">${brands.map(brand => `<button class="brand-tile" data-brand="${brand.name}" aria-label="خرید از برند ${brand.name}"><span class="brand-mark" aria-hidden="true">${brand.mark}</span><span class="brand-name">${brand.name}</span></button>`).join("")}</div>`;
}

function productCard(product) {
  const favorite = state.favorites.includes(product.id);
  return `<article class="product-card" data-product="${product.id}" tabindex="0" aria-label="مشاهده ${product.name}">
    <div class="product-media">
      <img src="${product.image}" alt="${product.name}" loading="lazy" width="627" height="627">
      <span class="discount-badge">٪${number(product.discount)}−</span>
      <button class="favorite-button ${favorite ? "is-favorite" : ""}" data-favorite="${product.id}" aria-label="${favorite ? "حذف از" : "افزودن به"} علاقه‌مندی‌ها" aria-pressed="${favorite}">${icon("heart")}</button>
    </div>
    <div class="product-body">
      <h3 class="product-name">${product.name}</h3>
      <div class="rating-row">${icon("star", "rating-star")}<span>${number(product.rating)}</span><span class="review-count">(${number(product.reviews)})</span></div>
      <div class="product-footer"><div class="prices"><span class="price">${money(product.price)}</span><span class="old-price">${money(product.oldPrice)}</span></div>
        <button class="add-button" data-add="${product.id}" aria-label="افزودن ${product.name} به سبد خرید">${icon("shopping-bag")}</button>
      </div>
    </div>
  </article>`;
}

function productGrid(items, emptyText = "محصولی مطابق جست‌وجوی شما پیدا نشد.") {
  if (!items.length) return `<div class="empty-state"><div><span class="empty-icon">${icon("package")}</span><h2>هنوز چیزی اینجا نیست</h2><p>${emptyText}</p><button class="button button--primary" data-reset-products>پاک‌کردن فیلترها</button></div></div>`;
  return `<div class="product-grid">${items.map(productCard).join("")}</div>`;
}

function productRail(items) {
  return `<div class="product-rail" aria-label="محصولات تازه‌رسیده">${items.map(productCard).join("")}</div>`;
}

function favoriteItem(product) {
  return `<article class="favorite-item" data-product="${product.id}" tabindex="0" aria-label="مشاهده ${product.name}">
    <img class="favorite-item-image" src="${product.gallery?.[0] || product.image}" alt="${product.name}" loading="lazy" width="184" height="208">
    <div class="favorite-item-main">
      <div class="favorite-item-head"><h3>${product.name}</h3><button class="favorite-remove-button" data-favorite="${product.id}" aria-label="حذف ${product.name} از علاقه‌مندی‌ها">${icon("heart", "icon icon--small")}</button></div>
      <p class="favorite-item-meta">${product.brand} · ${product.stock > 0 ? "موجود" : "ناموجود"}</p>
      <div class="rating-row">${icon("star", "rating-star")}<span>${number(product.rating)}</span><span class="review-count">(${number(product.reviews)})</span></div>
      <div class="favorite-item-bottom"><div class="prices"><span class="cart-price">${money(product.price)}</span><span class="old-price">${money(product.oldPrice)}</span></div><button class="add-button" data-add="${product.id}" aria-label="افزودن ${product.name} به سبد خرید">${icon("shopping-bag")}</button></div>
    </div>
  </article>`;
}

function primaryHeader() {
  return `<header class="primary-header">
    <button class="icon-button" data-open-menu aria-label="بازکردن منو">${icon("menu", "icon icon--large")}</button>
    <div class="brand" aria-label="فروشگاه">فروشگاه<span class="brand-dot">.</span></div>
    <button class="icon-button cart-trigger" data-nav="cart" aria-label="بازکردن سبد خرید">${icon("shopping-bag", "icon icon--large")}<span class="cart-badge">${number(cartCount(state.cart))}</span></button>
  </header>`;
}

function hero() {
  return `<section class="hero" aria-label="مجموعه‌های ویژه">
    <div class="hero-track" style="transform:translateX(-${state.heroIndex * 100}%)">
      ${slides.map((slide, index) => `<article class="hero-slide" aria-hidden="${index !== state.heroIndex}">
        <img class="hero-photo" src="${slide.image}" alt="" width="1536" height="341">
        <div class="hero-copy"><p class="hero-kicker">${slide.kicker}</p><h1>${slide.title.replace("\n", "<br>")}</h1><p class="hero-description">${slide.description.replace("\n", "<br>")}</p><button class="hero-cta" data-hero-category="${slide.category}">همین حالا بخرید ${icon("chevron-left", "icon icon--small icon--white")}</button></div>
      </article>`).join("")}
    </div>
    <div class="hero-dots" aria-label="انتخاب پیشنهاد">${slides.map((_, i) => `<button class="hero-dot ${i === state.heroIndex ? "is-active" : ""}" data-slide="${i}" aria-label="نمایش اسلاید ${number(i + 1)}" aria-current="${i === state.heroIndex ? "true" : "false"}"></button>`).join("")}</div>
  </section>`;
}

function homePage() {
  const filtered = filterProducts(products, state);
  const filteredActive = state.searchQuery || state.selectedCategory !== "all" || JSON.stringify(state.filters) !== JSON.stringify(defaultFilters);
  const featured = filteredActive ? filtered : filtered.slice(0, 6);
  const newArrivals = [...products].sort((a, b) => b.newest - a.newest).slice(0, 6);
  return `<div class="page page--home">${primaryHeader()}
    <div class="search-wrap"><label class="search-bar">${icon("search", "search-icon")}<input id="search-input" type="search" value="${state.searchQuery.replaceAll('"', '&quot;')}" placeholder="جست‌وجوی محصول یا برند…" aria-label="جست‌وجوی محصولات"><button class="icon-button" data-open-filters aria-label="بازکردن فیلترها">${icon("sliders-horizontal")}</button></label></div>
    ${hero()}${categoryRail()}
    ${!filteredActive ? `<div class="section-heading section-heading--rail"><h2>خرید بر اساس برند</h2></div>${brandRail()}` : ""}
    ${!filteredActive ? `<div class="section-heading section-heading--rail"><h2>تازه‌رسیده‌ها</h2></div>${productRail(newArrivals)}` : ""}
    <div class="section-heading"><h2>محصولات ویژه</h2><button class="link-button" data-view-all>مشاهده همه ${icon("chevron-left", "icon icon--small")}</button></div>
    ${filteredActive ? `<div class="result-meta"><span>${number(filtered.length)} محصول</span><button class="clear-filter" data-reset-products>پاک‌کردن فیلترها</button></div>` : ""}
    ${productGrid(featured)}
    ${!filteredActive ? `<button class="button button--secondary see-more-button" data-view-all>مشاهده بیشتر ${icon("chevron-left", "icon icon--small")}</button>` : ""}
  </div>`;
}

function screenHeader(title) {
  return `<header class="screen-header"><button class="icon-button" data-back aria-label="بازگشت">${icon("chevron-right")}</button><h1 class="screen-title">${title}</h1><span></span></header>`;
}

function categoriesPage() {
  return `<div class="page page-shell">${screenHeader("دسته‌بندی‌ها")}<div class="category-page-grid">${categories.map(category => {
    const count = products.filter(product => product.category === category.id).length;
    return `<button class="category-tile" data-category-page="${category.id}"><span class="category-icon">${icon(category.icon)}</span><span class="category-tile-copy"><h3>${category.name}</h3><p>${number(count)} محصول</p></span></button>`;
  }).join("")}</div><div class="section-heading" style="margin-left:0;margin-right:0"><h2>همه محصولات</h2></div>${productGrid(products)}</div>`;
}

function favoritesPage() {
  const items = products.filter(product => state.favorites.includes(product.id));
  return `<div class="page page-shell page--favorites">${screenHeader("علاقه‌مندی‌ها")}${items.length ? `<div class="section-heading" style="margin-left:0;margin-right:0"><h2>ذخیره‌شده برای بعد</h2><span class="result-meta" style="margin:0">${number(items.length)} مورد</span></div><div class="favorites-list">${items.map(favoriteItem).join("")}</div>` : `<div class="empty-state"><div><span class="empty-icon">${icon("heart")}</span><h2>هنوز علاقه‌مندی ندارید</h2><p>قلب کنار هر محصولی را که دوست دارید بزنید تا اینجا ذخیره شود.</p><button class="button button--primary" data-nav="home">مشاهده محصولات</button></div></div>`}</div>`;
}

function cartPage() {
  if (!state.cart.length) return `<div class="page page-shell">${screenHeader("سبد خرید من")}<div class="empty-state"><div><span class="empty-icon">${icon("shopping-bag")}</span><h2>سبد خرید شما خالی است</h2><p>محصولی ماندگار پیدا کنید و به سبد خریدتان اضافه کنید.</p><button class="button button--primary" data-nav="home">شروع خرید</button></div></div></div>`;
  const summary = totals(state.cart, products);
  return `<div class="page page-shell">${screenHeader("سبد خرید من")}<div class="cart-list">${state.cart.map(item => {
    const product = productById(item.productId);
    return `<article class="cart-item"><img class="cart-item-image" src="${product.gallery?.[0] || product.image}" alt="${product.name}"><div class="cart-item-main"><div class="cart-item-head"><h3>${product.name}</h3><button class="remove-button" data-remove-cart="${item.key}" aria-label="حذف ${product.name}">${icon("trash-2", "icon icon--small")}</button></div><p class="cart-variant">${item.variants.color ? "رنگ انتخاب‌شده" : "حالت استاندارد"}${item.variants.size ? ` · اندازه ${item.variants.size}` : ""}</p><div class="cart-item-bottom"><span class="cart-price">${money(product.price * item.quantity)}</span><div class="stepper"><button data-cart-minus="${item.key}" aria-label="کاهش تعداد">${icon("minus", "icon icon--small")}</button><span>${number(item.quantity)}</span><button data-cart-plus="${item.key}" aria-label="افزایش تعداد">${icon("plus", "icon icon--small")}</button></div></div></div></article>`;
  }).join("")}</div><section class="summary"><h2>خلاصه سفارش</h2><div class="summary-row"><span>جمع جزء</span><strong>${money(summary.subtotal)}</strong></div><div class="summary-row"><span>تخفیف</span><strong>−${money(summary.discount)}</strong></div><div class="summary-row"><span>ارسال</span><strong>${summary.shipping ? money(summary.shipping) : "رایگان"}</strong></div><div class="summary-row summary-total"><span>مبلغ نهایی</span><strong>${money(summary.total)}</strong></div><button class="button button--primary checkout-button" data-checkout>ادامه و پرداخت</button></section></div>`;
}

function profilePage() {
  const rows = [["user-round", "اطلاعات شخصی"], ["receipt", "سفارش‌ها"], ["map-pin", "نشانی‌ها"], ["credit-card", "روش‌های پرداخت"], ["settings", "تنظیمات"]];
  const nextTheme = state.theme === "dark" ? "روشن" : "تیره";
  return `<div class="page page-shell">${screenHeader("حساب کاربری")}<section class="profile-card"><div class="avatar">پ‌س</div><h2>پویا ستایش</h2><p>کاربر فروشگاه</p></section><div class="menu-list"><button class="menu-row" data-theme-toggle aria-label="تغییر به حالت ${nextTheme}"><span class="menu-icon">${icon(state.theme === "dark" ? "sun" : "moon", "icon icon--small")}</span><span>حالت ${nextTheme}</span>${icon("chevron-left", "icon icon--small")}</button>${rows.map(([rowIcon, label]) => `<button class="menu-row" data-profile-row="${label}"><span class="menu-icon">${icon(rowIcon, "icon icon--small")}</span><span>${label}</span>${icon("chevron-left", "icon icon--small")}</button>`).join("")}</div><p class="app-version" aria-label="نسخه برنامه ${persianDigits(APP_VERSION)}">نسخه ${persianDigits(APP_VERSION)}</p></div>`;
}

function detailPage() {
  const product = productById(state.selectedProduct);
  if (!product) return homePage();
  const favorite = state.favorites.includes(product.id);
  const related = products.filter(item => item.category === product.category && item.id !== product.id).slice(0, 2);
  const gallery = product.gallery || [product.image];
  const category = categories.find(item => item.id === product.category);
  return `<div class="page page-shell">${screenHeader("جزئیات محصول")}<nav class="breadcrumb" aria-label="مسیر صفحه"><ol><li><button data-nav="home">خانه</button></li><li class="breadcrumb-separator" aria-hidden="true">${icon("chevron-left", "icon icon--small")}</li><li><button data-category-page="${product.category}">${category?.name || "محصولات"}</button></li><li class="breadcrumb-separator" aria-hidden="true">${icon("chevron-left", "icon icon--small")}</li><li class="breadcrumb-current" aria-current="page" title="${product.name}">${product.name}</li></ol></nav><section class="detail-gallery" aria-label="گالری تصاویر ${product.name}"><img src="${gallery[state.galleryIndex]}" alt="${product.name}، تصویر ${number(state.galleryIndex + 1)} از ${number(gallery.length)}"><button class="gallery-arrow gallery-arrow--prev" data-gallery-prev aria-label="تصویر قبلی محصول">${icon("chevron-right")}</button><button class="gallery-arrow gallery-arrow--next" data-gallery-next aria-label="تصویر بعدی محصول">${icon("chevron-left")}</button><button class="favorite-button ${favorite ? "is-favorite" : ""}" data-favorite="${product.id}" aria-label="تغییر وضعیت علاقه‌مندی" aria-pressed="${favorite}">${icon("heart")}</button><div class="gallery-dots" aria-label="انتخاب تصویر محصول">${gallery.map((_, i) => `<button class="gallery-dot ${i === state.galleryIndex ? "is-active" : ""}" data-gallery="${i}" aria-label="نمایش تصویر ${number(i + 1)}" aria-current="${i === state.galleryIndex ? "true" : "false"}"></button>`).join("")}</div></section><section class="detail-content"><h1>${product.name}</h1><div class="rating-row">${icon("star", "rating-star")}<strong>${number(product.rating)}</strong><span class="review-count">(${number(product.reviews)} دیدگاه)</span></div><div class="detail-price-row"><span class="detail-price">${money(product.price)}</span><span class="old-price">${money(product.oldPrice)}</span><span class="discount-badge" style="position:static">٪${number(product.discount)}−</span></div><section class="service-features" aria-labelledby="service-features-title"><h2 class="visually-hidden" id="service-features-title">ویژگی‌های خدمات</h2><div class="service-feature-grid"><div class="service-feature"><span>${icon("truck")}</span><strong>ارسال رایگان</strong><small>برای همه سفارش‌ها</small></div><div class="service-feature"><span>${icon("star")}</span><strong>تضمین اصالت</strong><small>کیفیت تأییدشده</small></div><div class="service-feature"><span>${icon("package")}</span><strong>بسته‌بندی ایمن</strong><small>محافظت با دقت</small></div></div></section>
  ${product.colors.length ? `<div class="option-block"><div class="option-title"><span>رنگ</span><span>${number(state.selectedColor + 1)} از ${number(product.colors.length)}</span></div><div class="swatches">${product.colors.map((color, i) => `<button class="swatch ${i === state.selectedColor ? "is-selected" : ""}" style="background-color:${color}" data-color="${i}" aria-label="انتخاب رنگ ${number(i + 1)}"></button>`).join("")}</div></div>` : ""}
  ${product.sizes.length ? `<div class="option-block"><div class="option-title"><span>اندازه</span><span>راهنمای اندازه</span></div><div class="sizes">${product.sizes.map((size, i) => `<button class="size ${i === state.selectedSize ? "is-selected" : ""}" data-size="${i}">${size}</button>`).join("")}</div></div>` : ""}
  <div class="quantity-row"><strong>تعداد</strong><div class="stepper"><button data-detail-minus aria-label="کاهش تعداد">${icon("minus", "icon icon--small")}</button><span>${number(state.detailQuantity)}</span><button data-detail-plus aria-label="افزایش تعداد">${icon("plus", "icon icon--small")}</button></div></div><div class="detail-actions"><button class="button button--secondary" data-detail-add>افزودن به سبد</button><button class="button button--primary" data-buy-now>خرید سریع</button></div><section class="detail-description" aria-labelledby="description-title"><h2 id="description-title">معرفی محصول</h2>${[product.description, ...(product.descriptionDetails || [])].map(paragraph => `<p>${paragraph}</p>`).join("")}</section><section class="spec-list" aria-labelledby="specifications-title"><h2 id="specifications-title">مشخصات</h2><div class="spec-table-wrap"><table class="spec-table"><tbody>${Object.entries(product.specs).map(([key, value]) => `<tr><th scope="row">${key}</th><td>${value}</td></tr>`).join("")}</tbody></table></div></section>${related.length ? `<h2 class="related-title">محصولات مرتبط</h2>${productGrid(related)}` : ""}</section></div>`;
}

function renderNav() {
  const active = state.activeNavigation === "detail" ? state.priorPage : state.activeNavigation;
  nav.innerHTML = navItems.map(item => `<button class="nav-button ${active === item.id ? "is-active" : ""}" data-nav="${item.id}" aria-label="${item.label}" aria-current="${active === item.id ? "page" : "false"}">${icon(item.icon)}<span class="nav-label">${item.shortLabel || item.label}</span>${item.id === "cart" && cartCount(state.cart) ? `<span class="nav-count">${number(cartCount(state.cart))}</span>` : ""}</button>`).join("");
}

function render({ preserveScroll = false } = {}) {
  const page = state.activeNavigation;
  content.innerHTML = page === "home" ? homePage() : page === "categories" ? categoriesPage() : page === "favorites" ? favoritesPage() : page === "cart" ? cartPage() : page === "profile" ? profilePage() : detailPage();
  renderNav();
  document.title = page === "home" ? "فروشگاه — انتخاب‌های ماندگار" : `${pageTitle(page) || "جزئیات محصول"} — فروشگاه`;
  if (!preserveScroll) window.scrollTo({ top: 0, behavior: "instant" });
}

function navigate(page) {
  if (page === "detail") return;
  state.activeNavigation = page;
  state.selectedProduct = null;
  render();
}

function openProduct(id) {
  state.priorPage = state.activeNavigation;
  state.activeNavigation = "detail";
  state.selectedProduct = id;
  state.detailQuantity = 1;
  state.selectedColor = 0;
  state.selectedSize = 0;
  state.galleryIndex = 0;
  render();
}

function addProduct(productId, quantity = 1, variants = {}) {
  state.cart = addCartItem(state.cart, productId, quantity, variants);
  persist();
  renderNav();
  showToast("به سبد خرید اضافه شد");
}

function toggleProductFavorite(productId) {
  const adding = !state.favorites.includes(productId);
  state.favorites = toggleFavorite(state.favorites, productId);
  persist();
  render({ preserveScroll: true });
  showToast(adding ? "در علاقه‌مندی‌ها ذخیره شد" : "از علاقه‌مندی‌ها حذف شد");
}

function setGallery(index) {
  const product = productById(state.selectedProduct);
  if (!product) return;
  const gallery = product.gallery || [product.image];
  state.galleryIndex = (index + gallery.length) % gallery.length;
  const image = document.querySelector(".detail-gallery > img");
  if (image) {
    image.src = gallery[state.galleryIndex];
    image.alt = `${product.name}، تصویر ${number(state.galleryIndex + 1)} از ${number(gallery.length)}`;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      image.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
    }
  }
  document.querySelectorAll("[data-gallery]").forEach((dot, dotIndex) => {
    const active = dotIndex === state.galleryIndex;
    dot.classList.toggle("is-active", active);
    dot.setAttribute("aria-current", String(active));
  });
}

function setHeroSlide(index, { pause = false } = {}) {
  state.heroIndex = (index + slides.length) % slides.length;
  if (pause) state.heroPaused = true;

  const hero = content.querySelector(".hero");
  if (!hero) return;

  const track = hero.querySelector(".hero-track");
  if (track) track.style.transform = `translateX(-${state.heroIndex * 100}%)`;

  hero.querySelectorAll(".hero-slide").forEach((slide, slideIndex) => {
    slide.setAttribute("aria-hidden", String(slideIndex !== state.heroIndex));
  });

  hero.querySelectorAll("[data-slide]").forEach((dot, dotIndex) => {
    const active = dotIndex === state.heroIndex;
    dot.classList.toggle("is-active", active);
    dot.setAttribute("aria-current", String(active));
  });
}

function openFilters() {
  const f = state.filters;
  overlayRoot.innerHTML = `<div class="overlay" data-overlay><form class="sheet" id="filter-form" role="dialog" aria-modal="true" aria-labelledby="filter-title"><div class="sheet-handle"></div><div class="sheet-header"><h2 id="filter-title">فیلتر و مرتب‌سازی</h2><button type="button" class="icon-button" data-close-overlay aria-label="بستن فیلترها">${icon("x")}</button></div><div class="filter-group"><h3>دسته‌بندی</h3><div class="chip-set"><button type="button" class="filter-chip ${state.selectedCategory === "all" ? "is-selected" : ""}" data-filter-category="all">همه</button>${categories.map(category => `<button type="button" class="filter-chip ${state.selectedCategory === category.id ? "is-selected" : ""}" data-filter-category="${category.id}">${category.name}</button>`).join("")}</div></div><div class="filter-group"><h3>محدوده قیمت</h3><div class="range-row"><input class="field" type="number" name="minPrice" min="0" max="1000" value="${f.minPrice}" aria-label="کمترین قیمت"><span>—</span><input class="field" type="number" name="maxPrice" min="0" max="1000" value="${f.maxPrice}" aria-label="بیشترین قیمت"></div></div><div class="filter-group"><h3>کمترین امتیاز</h3><div class="chip-set">${[0, 4, 4.5, 4.8].map(value => `<button type="button" class="filter-chip ${Number(f.minRating) === value ? "is-selected" : ""}" data-rating="${value}">${value ? `${number(value)}+ ★` : "فرقی ندارد"}</button>`).join("")}</div></div><div class="filter-group"><label class="check-row"><span>فقط کالاهای موجود</span><span class="switch"><input type="checkbox" name="inStock" ${f.inStock ? "checked" : ""}><i class="switch-track"></i></span></label><label class="check-row"><span>محصولات تخفیف‌دار</span><span class="switch"><input type="checkbox" name="discounted" ${f.discounted ? "checked" : ""}><i class="switch-track"></i></span></label></div><div class="filter-group"><h3>مرتب‌سازی بر اساس</h3><div class="chip-set">${[["featured","پیشنهادی"],["newest","جدیدترین"],["priceLow","قیمت: کم به زیاد"],["priceHigh","قیمت: زیاد به کم"],["rating","امتیاز"]].map(([value,label]) => `<button type="button" class="filter-chip ${f.sort === value ? "is-selected" : ""}" data-sort="${value}">${label}</button>`).join("")}</div></div><div class="sheet-actions"><button type="button" class="button button--secondary" data-filter-reset>بازنشانی</button><button type="submit" class="button button--primary">اعمال فیلترها</button></div></form></div>`;
  document.body.style.overflow = "hidden";
  overlayRoot.querySelector("[data-close-overlay]").focus();
}

function closeOverlay() {
  overlayRoot.innerHTML = "";
  document.body.style.overflow = "";
}

function openMenu() {
  const nextTheme = state.theme === "dark" ? "روشن" : "تیره";
  overlayRoot.innerHTML = `<div class="overlay" data-overlay><div class="sheet" role="dialog" aria-modal="true" aria-label="منوی فروشگاه"><div class="sheet-handle"></div><div class="sheet-header"><h2>فروشگاه<span class="brand-dot">.</span></h2><button class="icon-button" data-close-overlay aria-label="بستن منو">${icon("x")}</button></div><div class="menu-list"><button class="menu-row" data-theme-toggle aria-label="تغییر به حالت ${nextTheme}"><span class="menu-icon">${icon(state.theme === "dark" ? "sun" : "moon", "icon icon--small")}</span><span>حالت ${nextTheme}</span>${icon("chevron-left", "icon icon--small")}</button>${navItems.map(item => `<button class="menu-row" data-menu-nav="${item.id}"><span class="menu-icon">${icon(item.icon, "icon icon--small")}</span><span>${item.label}</span>${icon("chevron-left", "icon icon--small")}</button>`).join("")}</div></div></div>`;
  document.body.style.overflow = "hidden";
}

content.addEventListener("input", event => {
  if (event.target.id === "search-input") {
    state.searchQuery = event.target.value;
    const position = event.target.selectionStart;
    render({ preserveScroll: true });
    const input = document.querySelector("#search-input");
    input.focus(); input.setSelectionRange(position, position);
  }
});

document.addEventListener("click", event => {
  const target = event.target.closest("button, [data-product]");
  if (!target) return;
  if (target.dataset.nav) return navigate(target.dataset.nav);
  if (target.dataset.back !== undefined) return state.activeNavigation === "detail" ? navigate(state.priorPage) : navigate("home");
  if (target.dataset.product && !event.target.closest("button")) return openProduct(target.dataset.product);
  if (target.matches("[data-product]") && event.target === target) return openProduct(target.dataset.product);
  if (target.dataset.favorite) return toggleProductFavorite(target.dataset.favorite);
  if (target.dataset.add) return addProduct(target.dataset.add);
  if (target.dataset.openFilters !== undefined) return openFilters();
  if (target.dataset.openMenu !== undefined) return openMenu();
  if (target.dataset.closeOverlay !== undefined) return closeOverlay();
  if (target.dataset.themeToggle !== undefined) return toggleTheme();
  if (target.dataset.slide !== undefined) return setHeroSlide(Number(target.dataset.slide), { pause: true });
  if (target.dataset.heroCategory) { state.selectedCategory = target.dataset.heroCategory; state.searchQuery = ""; render(); return document.querySelector(".section-heading")?.scrollIntoView({ behavior: "smooth" }); }
  if (target.dataset.category) { state.selectedCategory = state.selectedCategory === target.dataset.category ? "all" : target.dataset.category; return render({ preserveScroll: true }); }
  if (target.dataset.brand) { state.selectedCategory = "all"; state.searchQuery = target.dataset.brand; render(); return document.querySelector(".section-heading")?.scrollIntoView({ behavior: "smooth" }); }
  if (target.dataset.categoryPage) { state.selectedCategory = target.dataset.categoryPage; state.activeNavigation = "home"; render(); return document.querySelector(".section-heading")?.scrollIntoView(); }
  if (target.dataset.viewAll !== undefined) { state.selectedCategory = "all"; state.searchQuery = ""; state.filters = { ...defaultFilters }; return navigate("categories"); }
  if (target.dataset.resetProducts !== undefined) { state.selectedCategory = "all"; state.searchQuery = ""; state.filters = { ...defaultFilters }; return render(); }
  if (target.dataset.removeCart) { state.cart = removeCartItem(state.cart, target.dataset.removeCart); persist(); return render({ preserveScroll: true }); }
  if (target.dataset.cartMinus) { state.cart = changeQuantity(state.cart, target.dataset.cartMinus, -1); persist(); return render({ preserveScroll: true }); }
  if (target.dataset.cartPlus) { state.cart = changeQuantity(state.cart, target.dataset.cartPlus, 1); persist(); return render({ preserveScroll: true }); }
  if (target.dataset.detailMinus !== undefined) { state.detailQuantity = Math.max(1, state.detailQuantity - 1); return render({ preserveScroll: true }); }
  if (target.dataset.detailPlus !== undefined) { state.detailQuantity += 1; return render({ preserveScroll: true }); }
  if (target.dataset.color !== undefined) { state.selectedColor = Number(target.dataset.color); return render({ preserveScroll: true }); }
  if (target.dataset.size !== undefined) { state.selectedSize = Number(target.dataset.size); return render({ preserveScroll: true }); }
  if (target.dataset.gallery !== undefined) return setGallery(Number(target.dataset.gallery));
  if (target.dataset.galleryPrev !== undefined) return setGallery(state.galleryIndex - 1);
  if (target.dataset.galleryNext !== undefined) return setGallery(state.galleryIndex + 1);
  if (target.dataset.detailAdd !== undefined || target.dataset.buyNow !== undefined) {
    const product = productById(state.selectedProduct);
    const variants = { color: product.colors[state.selectedColor] || "", size: product.sizes[state.selectedSize] || "" };
    addProduct(product.id, state.detailQuantity, variants);
    if (target.dataset.buyNow !== undefined) navigate("cart");
  }
  if (target.dataset.checkout !== undefined) showToast("پرداخت آزمایشی آماده است");
  if (target.dataset.profileRow) showToast(`${target.dataset.profileRow} باز شد`);
  if (target.dataset.menuNav) { closeOverlay(); navigate(target.dataset.menuNav); }
  if (target.dataset.filterCategory) {
    overlayRoot.querySelectorAll("[data-filter-category]").forEach(el => el.classList.toggle("is-selected", el === target));
    target.closest("form").dataset.category = target.dataset.filterCategory;
  }
  if (target.dataset.rating !== undefined) {
    overlayRoot.querySelectorAll("[data-rating]").forEach(el => el.classList.toggle("is-selected", el === target));
    target.closest("form").dataset.rating = target.dataset.rating;
  }
  if (target.dataset.sort) {
    overlayRoot.querySelectorAll("[data-sort]").forEach(el => el.classList.toggle("is-selected", el === target));
    target.closest("form").dataset.sort = target.dataset.sort;
  }
  if (target.dataset.filterReset !== undefined) { closeOverlay(); state.filters = { ...defaultFilters }; state.selectedCategory = "all"; render(); }
});

overlayRoot.addEventListener("click", event => { if (event.target.matches("[data-overlay]")) closeOverlay(); });
overlayRoot.addEventListener("submit", event => {
  if (event.target.id !== "filter-form") return;
  event.preventDefault();
  const data = new FormData(event.target);
  state.selectedCategory = event.target.dataset.category || state.selectedCategory;
  state.filters = { minPrice: Number(data.get("minPrice")), maxPrice: Number(data.get("maxPrice")), minRating: Number(event.target.dataset.rating ?? state.filters.minRating), inStock: data.get("inStock") === "on", discounted: data.get("discounted") === "on", sort: event.target.dataset.sort || state.filters.sort };
  closeOverlay(); render();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && overlayRoot.innerHTML) closeOverlay();
  if (event.key === "Enter" && event.target.matches("[data-product]")) openProduct(event.target.dataset.product);
  if (state.activeNavigation === "detail" && event.target.closest(".detail-gallery") && event.key === "ArrowLeft") setGallery(state.galleryIndex - 1);
  if (state.activeNavigation === "detail" && event.target.closest(".detail-gallery") && event.key === "ArrowRight") setGallery(state.galleryIndex + 1);
});

let touchStartX = 0;
let touchSurface = "";
content.addEventListener("touchstart", event => {
  touchSurface = event.target.closest(".hero") ? "hero" : event.target.closest(".detail-gallery") ? "gallery" : "";
  if (touchSurface) touchStartX = event.touches[0].clientX;
}, { passive: true });
content.addEventListener("touchend", event => {
  if (!touchSurface || !touchStartX) return;
  const distance = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(distance) > 45 && touchSurface === "hero") setHeroSlide(state.heroIndex + (distance < 0 ? 1 : -1), { pause: true });
  if (Math.abs(distance) > 45 && touchSurface === "gallery") setGallery(state.galleryIndex + (distance < 0 ? 1 : -1));
  touchStartX = 0;
  touchSurface = "";
}, { passive: true });

setInterval(() => {
  if (state.activeNavigation === "home" && !state.heroPaused && !document.hidden) {
    setHeroSlide(state.heroIndex + 1);
  }
}, 6500);

render();
