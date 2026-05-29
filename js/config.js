/* =============================================================
   MERINA — STORE CONFIG
   -------------------------------------------------------------
   This is the ONLY file you need to edit to connect Shopify.

   1. Create a Shopify store (or use an existing one).
   2. In Shopify admin: Settings → Apps and sales channels →
      Develop apps → Create an app → Configure Storefront API
      scopes (tick: unauthenticated_read_product_listings,
      unauthenticated_read_product_inventory,
      unauthenticated_write_checkouts, unauthenticated_read_checkouts).
   3. Install the app, then copy the "Storefront API access token".
   4. Paste your values below and save.

   Until you fill these in, the site runs in DEMO MODE with
   sample products so you can see exactly how it looks.
   ============================================================= */

window.MERINA_CONFIG = {
  // e.g. "merina-shop.myshopify.com"  (NOT the .com vanity domain)
  shopifyDomain: "",

  // Public Storefront API access token (safe to expose in frontend)
  storefrontToken: "",

  // Storefront API version (latest stable as of build).
  // Bump this each quarter — see README.
  apiVersion: "2026-04",

  // Optional: show only one collection on the shop grid.
  // Leave "" to show all products. e.g. "new-arrivals"
  collectionHandle: "",

  // How many products to load into the grid.
  productsToShow: 24,

  // Brand details (used across the site — edit freely)
  brand: {
    name: "MERINA",
    tagline: "soft things, sharp looks",
    email: "hello@merina.com",
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
    currencyFallback: "USD"
  }
};
