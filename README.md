# MERINA 🎀 — Shopify Storefront

A custom, production-ready storefront for **Merina**, a cute & feminine fashion brand.
It's a fast static site (HTML / CSS / vanilla JS) wired to **Shopify's Storefront API**, so
Shopify handles your products, inventory, payments, and secure checkout — while this repo gives
you a fully custom-designed shop you own and control.

Out of the box it runs in **Preview Mode** with sample products so you can see the design.
Add your Shopify keys (one file) and it switches to real products + real checkout automatically.

---

## 📁 What's in here

```
merina/
├── index.html          # the storefront (hero, grid, cart drawer, quick-view)
├── css/styles.css      # the full design system
├── js/
│   ├── config.js       # 👈 THE ONLY FILE YOU EDIT to connect Shopify
│   ├── shopify.js      # Storefront API client (products + checkout)
│   ├── products.js     # demo products shown in Preview Mode
│   └── store.js        # cart, quick-view, and UI logic
├── package.json        # optional local dev server
├── netlify.toml        # 1-click Netlify deploy config
└── vercel.json         # 1-click Vercel deploy config
```

---

## 🚀 1. Run it locally

You only need a browser. The easiest way:

```bash
# from inside the merina/ folder
npx serve .
```

Then open the URL it prints (usually http://localhost:3000).
(No Node? Just double-click `index.html` — most features work, though some browsers
restrict `fetch`, so a tiny server like `npx serve` is recommended.)

---

## 🛍️ 2. Connect it to Shopify

You keep Shopify as your "back office" (products, prices, stock, payments). This site is the
custom storefront on top. This is called a **headless** setup.

**Step 1 — Have a Shopify store**
Sign up at [shopify.com](https://www.shopify.com) and add a few products
(Products → Add product). Set images, prices, and a **Size** option/variants.

**Step 2 — Create a Storefront API token**
In your Shopify admin:
1. **Settings → Apps and sales channels → Develop apps**
2. **Create an app** → name it e.g. "Merina Website"
3. **Configure Storefront API scopes** and tick:
   - `unauthenticated_read_product_listings`
   - `unauthenticated_read_product_inventory`
   - `unauthenticated_read_checkouts`
   - `unauthenticated_write_checkouts`
4. **Install app**, then open the **API credentials** tab and copy the
   **Storefront API access token**.
   *(This token is designed to be public/used in the browser — it's safe in this repo.)*

**Step 3 — Paste your details into `js/config.js`**
```js
window.MERINA_CONFIG = {
  shopifyDomain: "your-store.myshopify.com",  // the .myshopify.com URL
  storefrontToken: "paste-your-token-here",
  apiVersion: "2026-04",
  collectionHandle: "",        // "" = all products, or e.g. "new-arrivals"
  productsToShow: 24,
  // ...brand details
};
```

Save, refresh — the "Preview mode" pill disappears and your real products load.
Clicking **Checkout** now sends customers to Shopify's secure, hosted checkout. ✅

> **API version note:** Shopify ships a new version every quarter. `2026-04` is the
> latest stable at build time. Bump the date in `config.js` every few months to stay current.

---

## 🌐 3. Put it online + connect your domain

This is a static site, so hosting is free and instant. Pick one:

**Option A — Netlify (easiest)**
1. Push this repo to GitHub (see below).
2. Go to [netlify.com](https://www.netlify.com) → **Add new site → Import from GitHub**.
3. Select the repo. No build command needed — click **Deploy**.
4. **Domain settings** → add your custom domain (e.g. `merina.com`).

**Option B — Vercel**
[vercel.com](https://vercel.com) → **New Project** → import the repo → **Deploy**.

**Option C — GitHub Pages**
Repo **Settings → Pages** → Source: `main` branch / root → Save.

> You can buy a domain through Shopify, Namecheap, or your host and point it at whichever
> platform above. Each host has a "Add custom domain" guide that walks you through DNS.

---

## 🐙 4. Push this to GitHub

```bash
cd merina
git init
git add .
git commit -m "Merina storefront initial commit"

# create an empty repo on github.com first, then:
git remote add origin https://github.com/YOUR-USERNAME/merina.git
git branch -M main
git push -u origin main
```

---

## 🎨 5. Make it yours

| Want to change… | Edit this |
| --- | --- |
| Brand name, email, socials | `js/config.js` → `brand` |
| Colors / fonts / spacing | `css/styles.css` → `:root` variables at the top |
| Hero headline & copy | `index.html` → `.hero` section |
| Demo products (Preview Mode) | `js/products.js` |
| Announcement bar text | `index.html` → `.marquee` |

The color system lives in one place — change `--cherry`, `--blush`, `--cream`, and `--ink`
in `:root` and the whole site re-themes.

---

## How checkout works (quick architecture note)

1. Customer adds items → the cart lives in the browser.
2. On **Checkout**, the site calls Shopify's `cartCreate` mutation with the chosen variants.
3. Shopify returns a secure `checkoutUrl` and the customer is redirected there to pay.
4. The order, payment, shipping, and emails are all handled by **Shopify** — nothing
   sensitive ever touches this codebase.

---

## Need a hand?

- Shopify Storefront API docs: https://shopify.dev/docs/api/storefront
- This storefront is intentionally framework-free so it's easy to host, fast, and
  simple to hand to any developer later if you grow.

Made with love. Now go sell some cute stuff. 🎀
