/* =============================================================
   SHOPIFY STOREFRONT API CLIENT
   Talks to your Shopify store over the public Storefront API.
   No server needed — the storefront token is meant to be public.
   ============================================================= */

const Shopify = (() => {
  const cfg = window.MERINA_CONFIG || {};

  const isConfigured = () =>
    Boolean(cfg.shopifyDomain && cfg.storefrontToken);

  const endpoint = () =>
    `https://${cfg.shopifyDomain}/api/${cfg.apiVersion || "2026-04"}/graphql.json`;

  async function gql(query, variables = {}) {
    const res = await fetch(endpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": cfg.storefrontToken
      },
      body: JSON.stringify({ query, variables })
    });
    if (!res.ok) throw new Error(`Shopify HTTP ${res.status}`);
    const json = await res.json();
    if (json.errors) {
      throw new Error(json.errors.map(e => e.message).join(", "));
    }
    return json.data;
  }

  /* ----- Fetch products (optionally from one collection) ----- */
  async function fetchProducts() {
    const first = cfg.productsToShow || 24;

    if (cfg.collectionHandle) {
      const data = await gql(COLLECTION_QUERY, {
        handle: cfg.collectionHandle,
        first
      });
      const col = data.collectionByHandle;
      if (!col) return [];
      return col.products.edges.map(e => normalize(e.node));
    }

    const data = await gql(PRODUCTS_QUERY, { first });
    return data.products.edges.map(e => normalize(e.node));
  }

  /* ----- Turn Shopify product into our simple shape ----- */
  function normalize(node) {
    const variants = node.variants.edges.map(v => ({
      id: v.node.id,
      title: v.node.title,
      available: v.node.availableForSale,
      price: v.node.price.amount,
      currency: v.node.price.currencyCode,
      options: v.node.selectedOptions
    }));
    const images = node.images.edges.map(i => ({
      url: i.node.url,
      alt: i.node.altText || node.title
    }));
    const sizeOption = (node.options || []).find(
      o => /size/i.test(o.name)
    );
    return {
      id: node.id,
      title: node.title,
      handle: node.handle,
      description: node.description || "",
      price: node.priceRange.minVariantPrice.amount,
      currency: node.priceRange.minVariantPrice.currencyCode,
      image: node.featuredImage ? node.featuredImage.url : (images[0] && images[0].url),
      images,
      options: sizeOption ? sizeOption.values : variants.map(v => v.title),
      variants,
      shopify: true
    };
  }

  /* ----- Create a cart and return the Shopify checkout URL ----- */
  async function createCheckout(lines) {
    // lines: [{ variantId, quantity }]
    const data = await gql(CART_CREATE, {
      lines: lines.map(l => ({
        merchandiseId: l.variantId,
        quantity: l.quantity
      }))
    });
    const result = data.cartCreate;
    if (result.userErrors && result.userErrors.length) {
      throw new Error(result.userErrors.map(e => e.message).join(", "));
    }
    return result.cart.checkoutUrl;
  }

  /* ----------------------- GraphQL ----------------------- */
  const PRODUCT_FIELDS = `
    id
    title
    handle
    description
    featuredImage { url altText }
    images(first: 5) { edges { node { url altText } } }
    options { name values }
    priceRange { minVariantPrice { amount currencyCode } }
    variants(first: 30) {
      edges { node {
        id title availableForSale
        price { amount currencyCode }
        selectedOptions { name value }
      } }
    }
  `;

  const PRODUCTS_QUERY = `
    query Products($first: Int!) {
      products(first: $first, sortKey: BEST_SELLING) {
        edges { node { ${PRODUCT_FIELDS} } }
      }
    }`;

  const COLLECTION_QUERY = `
    query Collection($handle: String!, $first: Int!) {
      collectionByHandle(handle: $handle) {
        products(first: $first) {
          edges { node { ${PRODUCT_FIELDS} } }
        }
      }
    }`;

  const CART_CREATE = `
    mutation CartCreate($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart { id checkoutUrl }
        userErrors { field message }
      }
    }`;

  return { isConfigured, fetchProducts, createCheckout };
})();
