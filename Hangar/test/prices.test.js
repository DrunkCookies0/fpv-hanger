// Parts' prices read from shops' pages. The pages here are made up, in the shapes shops send:
// Shopify's product data, schema.org's Product in JSON-LD, and Open Graph's price tags.
import test from "node:test";
import assert from "node:assert/strict";
import { checkedLink, shopOf, shopifyHandle, variantOf, withVariant, fromPage, fromShopify, isWall, money, total } from "../shared/prices.js";
import { makePrices } from "../main/prices.js";

test("a pasted link is made a shop's web address, or refused", () => {
  assert.deepEqual(checkedLink("  racedayquads.com/products/x?variant=1#top "), { url: "https://racedayquads.com/products/x?variant=1" });
  assert.deepEqual(checkedLink(""), { url: null });
  assert.match(checkedLink("ftp://example.com/x").problem, /https:\/\//);
  assert.match(checkedLink("http://example.com/x").problem, /https:\/\//);
  assert.match(checkedLink("not a link").problem, /isn't a web address/);
  assert.deepEqual(checkedLink("http://127.0.0.1:8080/x"), { url: "http://127.0.0.1:8080/x" });
});

test("a link's shop is named as it names itself", () => {
  assert.equal(shopOf("https://www.racedayquads.com/products/x"), "RaceDayQuads");
  assert.equal(shopOf("https://betafpv.com/products/x"), "BetaFPV");
  assert.equal(shopOf("https://shop.divimath.com/products/x"), "HDZero");
  assert.equal(shopOf("https://some-small-shop.example/item"), "some-small-shop.example");
  assert.equal(shopifyHandle("https://shop.example/collections/whoops/products/made-up-props?variant=2"), "made-up-props");
  assert.equal(variantOf("https://shop.example/products/a?variant=22"), "22");
  assert.equal(withVariant("https://shop.example/products/a", "33"), "https://shop.example/products/a?variant=33");
  assert.equal(withVariant("https://shop.example/products/a?variant=33", null), "https://shop.example/products/a");
});

const ld = (product) => `<html><head><title>Shop</title><script type="application/ld+json">${JSON.stringify(product)}</script></head></html>`;

test("a product page's price and stock come from its JSON-LD", () => {
  const one = fromPage(ld({ "@context": "https://schema.org", "@type": "Product", name: "Made-up Frame &amp; Ducts", offers: { "@type": "Offer", price: "19.99", priceCurrency: "USD", availability: "https://schema.org/InStock" } }), "https://shop.example/frame");
  assert.deepEqual(one, { title: "Made-up Frame & Ducts", price: 19.99, currency: "USD", inStock: true, variants: null, shopify: false });
  // A product group's kinds: the one the link chooses, or the cheapest as "from".
  const group = { "@graph": [{ "@type": "ProductGroup", name: "Made-up Motor", hasVariant: [
    { "@type": "Product", name: "Made-up Motor 1950 KV", sku: "A1", offers: { price: 21.5, priceCurrency: "USD", availability: "OutOfStock", url: "https://shop.example/motor?variant=1" } },
    { "@type": "Product", name: "Made-up Motor 2450 KV", sku: "A2", offers: { price: 19, priceCurrency: "USD", availability: "InStock", url: "https://shop.example/motor?variant=2" } },
  ] }] };
  assert.deepEqual(fromPage(ld(group), "https://shop.example/motor?variant=1"), { title: "Made-up Motor 1950 KV", price: 21.5, currency: "USD", inStock: false, variants: null, shopify: false });
  const from = fromPage(ld(group), "https://shop.example/motor");
  assert.equal(from.price, 19);
  assert.equal(from.from, true);
  assert.equal(from.inStock, true);
});

test("Open Graph's price tags do when there is no JSON-LD, and a page with neither has no price", () => {
  const page = '<html><head><meta property="og:title" content="Made-up Props"><meta property="product:price:amount" content="1.299,00"><meta property="product:price:currency" content="EUR"><meta property="og:availability" content="instock"></head></html>';
  assert.deepEqual(fromPage(page, "https://shop.example/p"), { title: "Made-up Props", price: 1299, currency: "EUR", inStock: true, variants: null, shopify: false });
  assert.equal(fromPage("<html><title>Nothing</title></html>", "https://shop.example").price, null);
});

test("Shopify's product data gives the chosen kind, or every kind to choose from", () => {
  const product = { title: "Made-up Props", variants: [{ id: 1, title: "Grey", price: 349, available: true }, { id: 2, title: "Clear", price: 499, available: false }] };
  const none = fromShopify(product, "https://shop.example/products/props", "USD");
  assert.equal(none.price, 3.49);
  assert.equal(none.from, true);
  assert.deepEqual(none.variants.map((one) => [one.id, one.title, one.price, one.inStock]), [["1", "Grey", 3.49, true], ["2", "Clear", 4.99, false]]);
  const clear = fromShopify(product, "https://shop.example/products/props?variant=2", "USD");
  assert.deepEqual([clear.title, clear.price, clear.inStock, clear.variant], ["Made-up Props, Clear", 4.99, false, "2"]);
  const single = fromShopify({ title: "Made-up Frame", variants: [{ id: 9, title: "Default Title", price: 1999, available: true }] }, "https://shop.example/products/frame", "USD");
  assert.deepEqual([single.price, single.variants, single.inStock], [19.99, null, true]);
});

test("a shop's wall against programs is told from its product page", () => {
  assert.equal(isWall(403, ""), true);
  assert.equal(isWall(200, "<html><head><title>Just a moment...</title></head></html>"), true);
  assert.equal(isWall(200, ld({ "@type": "Product", offers: { price: 1 } })), false);
});

test("prices are written and added up a currency at a time", () => {
  assert.equal(money(12.5, "USD"), "$12.50");
  assert.equal(money(null, "USD"), "–");
  assert.deepEqual(total([{ price: 3.49, currency: "USD", count: 2 }, { price: null }, { price: 10, currency: "USD" }]), { words: "$16.98", missing: 1, priced: 2 });
  assert.equal(total([{ price: 5, currency: "USD" }, { price: 4, currency: "EUR" }]).words, "$5.00 + €4.00");
  assert.deepEqual(total([]), { words: null, missing: 0, priced: 0 });
});

test("prices are read from each shop, kept for when a shop can't be read, and not asked twice in a minute", async () => {
  const asked = [];
  let wall = false;
  const pages = {
    "https://shop.example/products/props": () => new Response('<html><head><script src="https://cdn.shopify.com/x.js"></script><meta property="og:price:currency" content="USD"></head></html>', { status: 200 }),
    "https://shop.example/products/props.js": () => new Response(JSON.stringify({ title: "Made-up Props", variants: [{ id: 1, title: "Grey", price: 349, available: true }] })),
    "https://other.example/frame": () => (wall ? new Response("<title>Just a moment...</title>", { status: 403 }) : new Response(ld({ "@type": "Product", name: "Frame", offers: { price: "19.99", priceCurrency: "USD" } }))),
  };
  const fetcher = async (address) => {
    asked.push(address);
    if (!pages[address]) throw new TypeError("fetch failed");
    const answer = pages[address]();
    Object.defineProperty(answer, "url", { value: address });
    return answer;
  };
  const file = `${process.env.TMPDIR ?? "/tmp"}/fpv-hangar-prices-test-${process.pid}.json`;
  const prices = makePrices({ file, fetcher });
  const first = await prices.checkPrices(["https://shop.example/products/props", "https://other.example/frame", "https://gone.example/x"]);
  assert.equal(first["https://shop.example/products/props"].price, 3.49);
  assert.equal(first["https://other.example/frame"].price, 19.99);
  assert.match(first["https://gone.example/x"].problem, /couldn't be reached/);
  asked.length = 0;
  await prices.checkPrices(["https://other.example/frame"]);
  assert.deepEqual(asked, [], "a link asked for a moment ago isn't asked again");
  wall = true;
  const walled = (await prices.checkPrices(["https://other.example/frame"], { force: true }))["https://other.example/frame"];
  assert.equal(walled.price, null);
  assert.match(walled.problem, /doesn't let programs read its page/);
  assert.equal(walled.last.price, 19.99, "the last price found is kept");
  // Kept for the next time the app opens.
  assert.equal(makePrices({ file, fetcher }).pricesKnown(["https://other.example/frame"])["https://other.example/frame"].last.price, 19.99);
});
