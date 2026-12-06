// Parts' prices, read from each shop's own page when a drone's page is opened or the pilot asks
// (shared/prices.js reads them). A shop is asked for a page as a browser would ask for it, a few
// pages at a time and never more than once a minute for one link, through a session of its own that
// keeps no cookies, so nothing of the pilot's goes with it. The last price found for each link is
// kept in the app's own folder, not the library: it is this computer's, and changes too often to
// copy to Google Drive. A shop that won't let a program read its page (a wall like Cloudflare's) is
// said to, and the link still opens in the browser.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { checkedLink, fromPage, fromShopify, isWall, shopifyHandle } from "../shared/prices.js";

/** How long one page may take, how many are asked for at once, and how soon one link is asked again. */
const timeout = 15000, together = 4, again = 60 * 1000;
/** The most of a page read: product pages run to a megabyte or two. */
const mostBytes = 6 * 1024 * 1024;

/**
 * `file` is where the last prices are kept. `fetcher` asks for a page: `(address, options) => Response`.
 * The app's is shopFetcher(session) below; tests give one of their own, with no network.
 */
export function makePrices({ file, fetcher }) {
  let kept = {};
  try {
    kept = JSON.parse(readFileSync(file, "utf8")) ?? {};
  } catch {
    kept = {};
  }
  const save = () => {
    try {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(kept));
    } catch {
      // Prices are only remembered to show while the next are read: losing them loses nothing.
    }
  };
  const get = (address, options) => fetcher(address, options);
  const asking = new Map();

  const read = async (response) => {
    const reader = response.body?.getReader?.();
    if (!reader) return (await response.text()).slice(0, mostBytes);
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      if (size > mostBytes) {
        reader.cancel().catch(() => {});
        break;
      }
    }
    return new TextDecoder().decode(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))));
  };

  /** One link's page read now: `{ url, at, title, price, currency, inStock, variants, from, problem,
   *  last }`, with `last` the price found before, kept for when a shop can't be read. */
  async function check(link) {
    const before = kept[link] ?? null;
    const at = new Date().toISOString();
    const last = before?.price != null ? { price: before.price, currency: before.currency, at: before.at } : before?.last ?? null;
    const answer = (found) => {
      kept[link] = { url: link, at, ...found, last: found.price != null ? null : last };
      return kept[link];
    };
    const headers = { Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" };
    let response, html;
    try {
      response = await get(link, { headers, redirect: "follow", signal: AbortSignal.timeout(timeout) });
      html = await read(response);
    } catch (error) {
      return answer({ price: null, problem: error?.name === "TimeoutError" ? "The shop took too long to answer." : "The shop couldn't be reached. Are you online?" });
    }
    const landed = response.url || link;
    if (isWall(response.status, html)) return answer({ price: null, problem: "The shop doesn't let programs read its page. Open it to see the price." });
    if (response.status === 404) return answer({ price: null, problem: "The shop says that page isn't there any more." });
    if (!response.ok) return answer({ price: null, problem: `The shop answered with an error (${response.status}).` });
    let found = fromPage(html, landed);
    // A Shopify shop's own data has every kind of the product with its price and stock.
    const handle = shopifyHandle(landed);
    if (found.shopify && handle) {
      try {
        const origin = new URL(landed).origin;
        const variant = new URL(link).searchParams.get("variant");
        const data = await get(`${origin}/products/${encodeURIComponent(handle)}.js`, { headers: { Accept: "application/json" }, redirect: "follow", signal: AbortSignal.timeout(timeout) });
        if (data.ok) {
          const product = fromShopify(JSON.parse(await read(data)), variant ? `${landed.split("?")[0]}?variant=${variant}` : landed, found.currency);
          if (product && product.price !== null) found = { ...product, currency: product.currency ?? found.currency ?? null };
        }
      } catch {
        // The page's own price stands.
      }
    }
    if (found.price === null) return answer({ ...found, problem: "No price was found on that page. Is it the product's own page?" });
    return answer({ ...found, problem: null });
  }

  return {
    /** The prices last found for these links, without asking the shops. */
    pricesKnown(links) {
      return Object.fromEntries((Array.isArray(links) ? links : []).filter((link) => kept[link]).map((link) => [link, kept[link]]));
    },

    /**
     * The prices for these links read again from the shops, a few at a time; a link asked for less
     * than a minute ago gives what was found then unless `force`. All of them, once every one is in.
     */
    async checkPrices(links, { force = false } = {}) {
      const wanted = [...new Set((Array.isArray(links) ? links : []).map((link) => checkedLink(link).url).filter(Boolean))];
      const queue = [...wanted];
      const out = {};
      const worker = async () => {
        while (queue.length) {
          const link = queue.shift();
          const fresh = kept[link] && Date.now() - Date.parse(kept[link].at) < again;
          if (fresh && !force) { out[link] = kept[link]; continue; }
          if (!asking.has(link)) asking.set(link, check(link).finally(() => asking.delete(link)));
          out[link] = await asking.get(link);
        }
      };
      await Promise.all(Array.from({ length: Math.min(together, queue.length) }, worker));
      save();
      return out;
    },
  };
}

/**
 * Asks for pages through a session of the shops' own, made once it's first needed. `session` is
 * Electron's; it's handed in so this file also loads in plain Node for the tests.
 */
export function shopFetcher(session) {
  let shopSession = null;
  return (address, options) => {
    shopSession ??= session.fromPartition("fpv-hangar-prices", { cache: false });
    return shopSession.fetch(address, { ...options, credentials: "omit", cache: "no-store" });
  };
}
