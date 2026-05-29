/* =============================================================
   MERINA STOREFRONT LOGIC
   Renders products, handles the quick-view modal, the cart
   drawer, and checkout (real Shopify checkout when connected).
   ============================================================= */

(() => {
  const cfg = window.MERINA_CONFIG;
  const state = {
    products: [],
    cart: [], // { key, productId, variantId, title, size, price, currency, swatch, qty }
    connected: false
  };

  /* ---------- helpers ---------- */
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const money = (amount, currency) => {
    const cur = currency || cfg.brand.currencyFallback || "USD";
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: cur
      }).format(Number(amount));
    } catch {
      return `$${Number(amount).toFixed(2)}`;
    }
  };

  // Pretty SVG placeholder "photo" so the demo never shows broken images.
  // Real Shopify product images are used as soon as you connect.
  const placeholder = (title, swatch) => {
    const [a, b] = swatch || ["#f3c9d4", "#e8a7bd"];
    const initials = title.split(" ").slice(0, 2).map(w => w[0]).join("");
    const svg = `
      <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 750'>
        <defs>
          <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0' stop-color='${a}'/>
            <stop offset='1' stop-color='${b}'/>
          </linearGradient>
        </defs>
        <rect width='600' height='750' fill='url(#g)'/>
        <g fill='rgba(255,255,255,.55)'>
          <text x='50%' y='46%' text-anchor='middle' font-family='Georgia, serif'
            font-size='150' font-style='italic'>${initials}</text>
        </g>
        <text x='50%' y='92%' text-anchor='middle' fill='rgba(43,31,29,.45)'
          font-family='Arial' font-size='22' letter-spacing='3'>MERINA</text>
      </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const imgFor = p =>
    p.image ? p.image : placeholder(p.title, p.swatch);

  /* ---------- load products ---------- */
  async function loadProducts() {
    const grid = $("#product-grid");
    if (Shopify.isConfigured()) {
      try {
        state.products = await Shopify.fetchProducts();
        state.connected = true;
        $("#connection-pill").hidden = true;
      } catch (err) {
        console.warn("Shopify fetch failed, using demo data:", err);
        state.products = window.MERINA_DEMO_PRODUCTS;
      }
    } else {
      state.products = window.MERINA_DEMO_PRODUCTS;
    }
    if (!state.products.length) {
      grid.innerHTML = `<p class="empty">No products yet — add some in Shopify.</p>`;
      return;
    }
    renderGrid();
  }

  function renderGrid() {
    const grid = $("#product-grid");
    grid.innerHTML = state.products.map((p, i) => `
      <article class="card" style="--d:${i * 60}ms" data-id="${p.id}">
        <div class="card__media">
          <img src="${imgFor(p)}" alt="${p.title}" loading="lazy">
          ${p.badge ? `<span class="card__badge">${p.badge}</span>` : ""}
          <button class="card__quick" data-quick="${p.id}">Quick add +</button>
        </div>
        <div class="card__info">
          <h3 class="card__title">${p.title}</h3>
          <span class="card__price">${money(p.price, p.currency)}</span>
        </div>
      </article>
    `).join("");

    $$(".card__quick").forEach(b =>
      b.addEventListener("click", e => {
        e.stopPropagation();
        openQuickView(b.dataset.quick);
      })
    );
    $$(".card").forEach(c =>
      c.addEventListener("click", () => openQuickView(c.dataset.id))
    );
    // reveal on scroll
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.15 });
    $$(".card").forEach(c => io.observe(c));
  }

  /* ---------- quick view ---------- */
  let activeProduct = null;
  let activeSize = null;

  function openQuickView(id) {
    const p = state.products.find(x => String(x.id) === String(id));
    if (!p) return;
    activeProduct = p;
    activeSize = null;

    $("#qv-img").src = imgFor(p);
    $("#qv-title").textContent = p.title;
    $("#qv-price").textContent = money(p.price, p.currency);
    $("#qv-desc").textContent = p.description || "";

    const sizes = p.options && p.options.length ? p.options : ["One size"];
    $("#qv-sizes").innerHTML = sizes.map(s =>
      `<button class="size" data-size="${s}">${s}</button>`
    ).join("");
    $$("#qv-sizes .size").forEach(b =>
      b.addEventListener("click", () => {
        $$("#qv-sizes .size").forEach(x => x.classList.remove("on"));
        b.classList.add("on");
        activeSize = b.dataset.size;
        $("#qv-add").disabled = false;
      })
    );
    $("#qv-add").disabled = true;
    openModal("#quickview");
  }

  function addActiveToCart() {
    const p = activeProduct;
    if (!p) return;
    const size = activeSize || "One size";

    // resolve the Shopify variant for this size (if connected)
    let variantId = null;
    if (p.shopify && p.variants) {
      const match = p.variants.find(v =>
        v.options.some(o => o.value === size)
      ) || p.variants[0];
      variantId = match ? match.id : null;
    }

    const key = `${p.id}::${size}`;
    const existing = state.cart.find(l => l.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        key,
        productId: p.id,
        variantId,
        title: p.title,
        size,
        price: p.price,
        currency: p.currency,
        swatch: p.swatch,
        image: p.image,
        qty: 1
      });
    }
    closeModal("#quickview");
    renderCart();
    openDrawer();
    toast(`${p.title} added`);
  }

  /* ---------- cart ---------- */
  function renderCart() {
    const wrap = $("#cart-items");
    const count = state.cart.reduce((n, l) => n + l.qty, 0);
    $("#cart-count").textContent = count;
    $("#cart-count").hidden = count === 0;

    if (!state.cart.length) {
      wrap.innerHTML = `<p class="cart__empty">Your bag is empty.<br><span>Treat yourself ♡</span></p>`;
      $("#cart-checkout").disabled = true;
      $("#cart-subtotal").textContent = money(0);
      return;
    }

    wrap.innerHTML = state.cart.map(l => `
      <div class="line" data-key="${l.key}">
        <img class="line__img" src="${l.image || placeholder(l.title, l.swatch)}" alt="${l.title}">
        <div class="line__body">
          <div class="line__top">
            <h4>${l.title}</h4>
            <button class="line__rm" data-rm="${l.key}" aria-label="Remove">✕</button>
          </div>
          <span class="line__size">Size: ${l.size}</span>
          <div class="line__bottom">
            <div class="qty">
              <button data-dec="${l.key}">−</button>
              <span>${l.qty}</span>
              <button data-inc="${l.key}">+</button>
            </div>
            <span class="line__price">${money(Number(l.price) * l.qty, l.currency)}</span>
          </div>
        </div>
      </div>
    `).join("");

    const subtotal = state.cart.reduce(
      (s, l) => s + Number(l.price) * l.qty, 0
    );
    $("#cart-subtotal").textContent = money(subtotal, state.cart[0].currency);
    $("#cart-checkout").disabled = false;

    $$("[data-rm]").forEach(b => b.addEventListener("click", () => {
      state.cart = state.cart.filter(l => l.key !== b.dataset.rm);
      renderCart();
    }));
    $$("[data-inc]").forEach(b => b.addEventListener("click", () => {
      const l = state.cart.find(x => x.key === b.dataset.inc);
      l.qty += 1; renderCart();
    }));
    $$("[data-dec]").forEach(b => b.addEventListener("click", () => {
      const l = state.cart.find(x => x.key === b.dataset.dec);
      l.qty -= 1;
      if (l.qty <= 0) state.cart = state.cart.filter(x => x.key !== l.key);
      renderCart();
    }));
  }

  async function checkout() {
    if (!state.cart.length) return;
    const btn = $("#cart-checkout");

    if (!Shopify.isConfigured()) {
      toast("Connect Shopify in js/config.js to enable checkout", 4000);
      return;
    }
    btn.disabled = true;
    btn.textContent = "Taking you to checkout…";
    try {
      const lines = state.cart.map(l => ({
        variantId: l.variantId,
        quantity: l.qty
      }));
      const url = await Shopify.createCheckout(lines);
      window.location.href = url; // Shopify-hosted secure checkout
    } catch (err) {
      console.error(err);
      toast("Checkout error — check your Shopify config", 4000);
      btn.disabled = false;
      btn.textContent = "Checkout";
    }
  }

  /* ---------- modal + drawer plumbing ---------- */
  function openModal(sel) {
    $(sel).classList.add("open");
    document.body.classList.add("lock");
  }
  function closeModal(sel) {
    $(sel).classList.remove("open");
    if (!$(".drawer.open")) document.body.classList.remove("lock");
  }
  function openDrawer() {
    $("#cart-drawer").classList.add("open");
    $("#scrim").classList.add("on");
    document.body.classList.add("lock");
  }
  function closeDrawer() {
    $("#cart-drawer").classList.remove("open");
    $("#scrim").classList.remove("on");
    if (!$(".modal.open")) document.body.classList.remove("lock");
  }

  let toastTimer;
  function toast(msg, ms = 2200) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  /* ---------- wire up ---------- */
  function init() {
    // brand text
    $$("[data-brand-name]").forEach(el => el.textContent = cfg.brand.name);
    $$("[data-brand-tagline]").forEach(el => el.textContent = cfg.brand.tagline);
    const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

    $("#cart-open").addEventListener("click", openDrawer);
    $("#cart-close").addEventListener("click", closeDrawer);
    $("#scrim").addEventListener("click", () => { closeDrawer(); });
    $("#qv-close").addEventListener("click", () => closeModal("#quickview"));
    $("#quickview").addEventListener("click", e => {
      if (e.target.id === "quickview") closeModal("#quickview");
    });
    $("#qv-add").addEventListener("click", addActiveToCart);
    $("#cart-checkout").addEventListener("click", checkout);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") { closeModal("#quickview"); closeDrawer(); }
    });

    // mobile nav
    const navToggle = $("#nav-toggle");
    if (navToggle) navToggle.addEventListener("click", () =>
      $("#site-nav").classList.toggle("open"));

    // smooth-scroll for in-page links
    $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
      const id = a.getAttribute("href");
      if (id.length > 1 && $(id)) {
        e.preventDefault();
        $(id).scrollIntoView({ behavior: "smooth" });
        $("#site-nav").classList.remove("open");
      }
    }));

    renderCart();
    loadProducts();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
