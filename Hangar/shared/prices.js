// What a part costs at the shop the pilot buys it from, read from the shop's own product page each
// time a drone's page is opened. Most FPV shops run on Shopify, which gives each product's price and
// stock as data at the product's address with ".js" on the end; most other shops put the same in the
// page for search engines (schema.org's Product, or Open Graph's price tags). Here: which shop a link
// is, and the price, stock and kinds read from what the shop sent. Nothing here touches the network.

/** Shops pilots buy from, by their address, as they write their own names. */
const shopNames = {
  "racedayquads.com": "RaceDayQuads", "getfpv.com": "GetFPV", "betafpv.com": "BetaFPV", "newbeedrone.com": "NewBeeDrone",
  "pyrodrone.com": "Pyrodrone", "shop.divimath.com": "HDZero", "divimath.com": "HDZero", "store.dji.com": "DJI Store",
  "amazon.com": "Amazon", "amazon.ca": "Amazon", "amazon.co.uk": "Amazon", "aliexpress.com": "AliExpress", "aliexpress.us": "AliExpress",
  "banggood.com": "Banggood", "tinywhoop.com": "Tiny Whoop", "rotorvillage.ca": "Rotor Village", "unmannedtechshop.co.uk": "Unmanned Tech",
  "emax-usa.com": "EMAX", "radiomasterrc.com": "RadioMaster", "rotorriot.com": "Rotor Riot", "lumenier.com": "Lumenier",
  "flywoo.net": "Flywoo", "happymodel.cn": "Happymodel", "iflight-rc.com": "iFlight", "iflight.com": "iFlight", "speedybee.com": "SpeedyBee",
  "foxeer.com": "Foxeer", "caddxfpv.com": "Caddx", "tbs.shop": "TBS", "team-blacksheep.com": "TBS", "fpvcycle.com": "FPVCycle",
  "catalystmachineworks.com": "Catalyst Machineworks", "fpv24.com": "FPV24", "ebay.com": "eBay",
};

/** A link as the pilot pasted it, made ready to keep: a web page's address, or a problem. Shops'
 *  pages are https; a plain http one is taken only from this computer, for the app's own checks. */
export function checkedLink(text) {
  const tidy = String(text ?? "").trim();
  if (!tidy) return { url: null };
  if (tidy.length > 2000) return { problem: "That address is far too long." };
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(tidy) ? tidy : `https://${tidy}`);
  } catch {
    return { problem: "That isn't a web address. Copy it from the shop's page in your browser." };
  }
  const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return { problem: "Only a shop's web page can be a link: an address starting https://." };
  if (!url.hostname.includes(".") && !local) return { problem: "That isn't a web address. Copy it from the shop's page in your browser." };
  url.hash = "";
  return { url: url.href };
}

/** The shop a link is at: its own name when it is one pilots buy from, else its address. */
export function shopOf(link) {
  try {
    const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
    const known = shopNames[host] ?? shopNames[host.split(".").slice(-2).join(".")];
    if (known) return known;
    return host;
  } catch {
    return "";
  }
}

/** A Shopify product's handle in a link: the part after /products/, or null. */
export function shopifyHandle(link) {
  try {
    const found = /\/products\/([^/?#]+)/.exec(new URL(link).pathname);
    return found ? decodeURIComponent(found[1]).replace(/\.(?:js|json)$/, "") : null;
  } catch {
    return null;
  }
}

/** The kind of a product a link chooses (Shopify's ?variant=), or null. */
export function variantOf(link) {
  try {
    return new URL(link).searchParams.get("variant") || null;
  } catch {
    return null;
  }
}

/** A link with one kind of the product chosen, for a page that sells several. */
export function withVariant(link, id) {
  const url = new URL(link);
  if (id) url.searchParams.set("variant", String(id));
  else url.searchParams.delete("variant");
  return url.href;
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const unescape = (text) => String(text ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
  if (name[0] === "#") return String.fromCodePoint(name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  return entities[name.toLowerCase()] ?? whole;
});
const tidyTitle = (text) => unescape(text).replace(/\s+/g, " ").trim().slice(0, 140) || null;

/** A price as a number, from "12.99", "$12.99", "1,299.00" or 12.99. */
function amount(value) {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  const text = String(value ?? "").replace(/[^\d.,]/g, "");
  if (!text) return null;
  // "1.299,00" in Europe, "1,299.00" here: the last mark before two digits is the decimal point.
  const decimal = /[.,](\d{1,2})$/.exec(text);
  const whole = decimal ? text.slice(0, -decimal[0].length).replace(/[.,]/g, "") : text.replace(/[.,]/g, "");
  const number = Number(`${whole || "0"}.${decimal ? decimal[1] : "0"}`);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : null;
}

/** In stock, out of it, or not said: from schema.org's availability or a shop's own words. */
function stockOf(value) {
  const text = String(value ?? "").toLowerCase();
  if (!text) return null;
  if (/outofstock|out of stock|soldout|sold out|discontinued|oos\b/.test(text)) return false;
  if (/instock|in stock|limitedavailability|onlineonly|preorder|presale|backorder/.test(text)) return true;
  return null;
}

/** Every JSON-LD block in a page, parsed; those that aren't JSON are skipped. */
function jsonLd(html) {
  const found = [];
  for (const block of html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      found.push(JSON.parse(block[1].trim()));
    } catch {
      // A shop's broken block says nothing.
    }
  }
  return found;
}

/** The products in JSON-LD, with a product group's kinds each a product of its own. */
function productsIn(blocks) {
  const out = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const type = [].concat(node["@type"] ?? []).map(String);
    if (type.includes("Product") || type.includes("ProductGroup")) out.push(node);
    if (node["@graph"]) visit(node["@graph"]);
    if (node.hasVariant) visit(node.hasVariant);
  };
  blocks.forEach(visit);
  return out;
}

/** A product's offers as `{ price, currency, inStock, url, sku }`. */
function offersOf(product) {
  return [].concat(product.offers ?? []).flatMap((offer) => (offer?.offers ? [].concat(offer.offers) : [offer])).filter((offer) => offer && typeof offer === "object").map((offer) => ({
    price: amount(offer.price ?? offer.lowPrice ?? offer.priceSpecification?.price), currency: offer.priceCurrency ?? offer.priceSpecification?.priceCurrency ?? null,
    inStock: stockOf(offer.availability), url: offer.url ?? product.url ?? null, sku: offer.sku ?? product.sku ?? null, title: product.name ?? null,
  })).filter((offer) => offer.price !== null);
}

const meta = (html, names) => {
  for (const name of names) {
    const tag = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${name.replace(/[:.]/g, "\\$&")}["'][^>]*>`, "i").exec(html)?.[0];
    const content = tag && /content=["']([^"']*)["']/i.exec(tag)?.[1];
    if (content) return unescape(content);
  }
  return null;
};

/**
 * The price on a shop's product page: `{ title, price, currency, inStock, variants, shopify }`.
 * `variants` lists the kinds sold on one page when the link doesn't say which (each `{ id, title,
 * price, inStock }`); `shopify` is true when the shop runs on Shopify, whose own data is better.
 * `price` is null when the page doesn't say one.
 */
export function fromPage(html, link) {
  const page = String(html ?? "");
  const shopify = /cdn\.shopify\.com|Shopify\.shop\s*=|shopify-features/i.test(page);
  const currencyHint = /Shopify\.currency\s*=\s*\{[^}]*"active"\s*:\s*"([A-Z]{3})"/.exec(page)?.[1] ?? meta(page, ["og:price:currency", "product:price:currency"]);
  const wanted = variantOf(link);
  const title = tidyTitle(meta(page, ["og:title", "twitter:title"]) ?? /<title[^>]*>([\s\S]*?)<\/title>/i.exec(page)?.[1]);
  const products = productsIn(jsonLd(page));
  const offers = products.flatMap(offersOf);
  if (offers.length) {
    const chosen = (wanted && offers.find((offer) => String(offer.url ?? "").includes(`variant=${wanted}`) || String(offer.sku ?? "") === wanted)) ?? null;
    const anyInStock = offers.some((offer) => offer.inStock) ? true : offers.every((offer) => offer.inStock === false) ? false : null;
    const distinct = new Set(offers.map((offer) => offer.price));
    const pick = chosen ?? (distinct.size === 1 ? offers[0] : null);
    if (pick) return { title: tidyTitle(pick.title) ?? title, price: pick.price, currency: pick.currency ?? currencyHint ?? null, inStock: chosen ? chosen.inStock : anyInStock, variants: null, shopify };
    // Several kinds at different prices and none chosen: the cheapest, as "from".
    const cheapest = offers.reduce((low, offer) => (offer.price < low.price ? offer : low));
    return { title, price: cheapest.price, from: true, currency: cheapest.currency ?? currencyHint ?? null, inStock: anyInStock, variants: null, shopify };
  }
  const price = amount(meta(page, ["product:price:amount", "og:price:amount"]) ?? /itemprop=["']price["'][^>]*content=["']([^"']+)["']/i.exec(page)?.[1]);
  const inStock = stockOf(meta(page, ["product:availability", "og:availability"]) ?? /itemprop=["']availability["'][^>]*(?:href|content)=["']([^"']+)["']/i.exec(page)?.[1]);
  return { title, price, currency: currencyHint ?? null, inStock, variants: null, shopify };
}

/**
 * The price from a Shopify shop's product data (`/products/<handle>.js`): the kind the link chooses,
 * or the only kind; with several and none chosen, the cheapest as "from" and every kind listed to
 * choose from. Shopify gives prices in cents.
 */
export function fromShopify(product, link, currency = null) {
  if (!product || typeof product !== "object" || !Array.isArray(product.variants)) return null;
  const cents = (value) => (Number.isFinite(Number(value)) ? Math.round(Number(value)) / 100 : null);
  const kinds = product.variants.map((one) => ({ id: String(one.id), title: tidyTitle(one.public_title ?? one.title) ?? "", price: cents(one.price), inStock: one.available === undefined ? null : Boolean(one.available) }));
  const wanted = variantOf(link);
  const chosen = (wanted && kinds.find((one) => one.id === wanted)) || (kinds.length === 1 ? kinds[0] : null);
  const title = tidyTitle(product.title);
  if (chosen) return { title: kinds.length > 1 && chosen.title ? `${title}, ${chosen.title}` : title, price: chosen.price, currency, inStock: chosen.inStock, variants: kinds.length > 1 ? kinds : null, variant: kinds.length > 1 ? chosen.id : null, shopify: true };
  const priced = kinds.filter((one) => one.price !== null);
  if (priced.length === 0) return { title, price: null, currency, inStock: null, variants: null, shopify: true };
  const cheapest = priced.reduce((low, one) => (one.price < low.price ? one : low));
  return { title, price: cheapest.price, from: priced.some((one) => one.price !== cheapest.price), currency, inStock: kinds.some((one) => one.inStock), variants: kinds, variant: null, shopify: true };
}

/** Whether a page is a shop's wall against programs (Cloudflare's "Just a moment…", a captcha)
 *  rather than its product page. */
export function isWall(status, html) {
  if (status === 403 || status === 429 || status === 503) return true;
  const start = String(html ?? "").slice(0, 20000);
  return /<title>\s*(?:Just a moment|Attention Required|Access denied|Robot Check|Are you a human)/i.test(start) || /captcha|cf-chl-|challenge-platform/i.test(start) && !/og:price|application\/ld\+json/i.test(start);
}

/** A price as the pilot reads it: "$12.99". */
export function money(price, currency) {
  if (!Number.isFinite(price)) return "–";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(price);
  } catch {
    return `${price.toFixed(2)}${currency ? ` ${currency}` : ""}`;
  }
}

/** Prices added up, one currency at a time: "$84.97", or "$12.00 + €9.00". Prices not known are
 *  left out and counted. `items` are `{ price, currency, count }`. */
export function total(items) {
  const sums = new Map();
  let missing = 0;
  for (const item of items) {
    if (!Number.isFinite(item?.price)) { missing += 1; continue; }
    const currency = item.currency || "USD";
    sums.set(currency, (sums.get(currency) ?? 0) + item.price * (item.count ?? 1));
  }
  const words = [...sums].map(([currency, sum]) => money(Math.round(sum * 100) / 100, currency)).join(" + ");
  return { words: words || null, missing, priced: items.length - missing };
}
