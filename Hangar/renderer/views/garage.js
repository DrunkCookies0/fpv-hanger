// The Garage: every drone the pilot owns, each with a page of its own (what it's built from and where
// to buy each part at today's price, its rate profiles, its radio and video, its batteries, its
// spares and wishlist, its tunes, flights and health), and every flight from their blackbox logs.
// A drone comes in by hand, from a Betaflight backup (diff all or dump), or from its first log. After
// a heat or a practice, the pilot saves the blackbox in Betaflight and opens the file here (or drops
// it on the page). It is read power-up by power-up, the pilot says which drone and which pack each
// was, and each flight is kept with what it says: the throttle and the pack's sag, the noise and the
// tune, and how much of the rates was used.

import { app, ask, render, open, go } from "../core.js";
import { h, label, primary, secondary, plain, icon, when } from "../ui.js";
import { confirm, question } from "../sheets.js";
import { fileBrowser } from "../words.js";
import { openFromSide, statusOf, statusColour } from "./live.js";
import { ratesFrom } from "./rates.js";
import { factsOf, verdictOf, statusWords, defaultLimits } from "../../shared/batteries.js";
import { whoopCards, flightsNewestFirst, linksOf } from "../../shared/garage.js";
import { kinds, kindOf, kindLabel, radioFields, batteryFields } from "../../shared/drone.js";
import { shopOf, money, total, withVariant } from "../../shared/prices.js";
import { partsOf, changesWithTime, healthOf, corners } from "../../shared/whoop.js";
import { sayingsOf, median } from "../../shared/flight.js";
import { tuneHistory, tuneLike, cliText, setLines, linesBetween, rateLines, againstFeel, diffAgrees, feelMeasures, feelValue, ratesFelt, filterWords } from "../../shared/tune.js";
import { types as rateTypeWords, shown, rateAt, settingNames, topOf, centerOf, cliLines, defaultsFor } from "../../shared/rates.js";

/** What the Garage's pages hold while the app is open: a log read and not yet kept, with the
 *  pilot's answers so far, and the flight open, with its tab. */
const kept = {
  reading: null,
  answers: [],
  /** The names of whoops new to the Garage in the log being read, by their flight controller's
   *  number: two power-ups of one new whoop are one whoop. */
  newNames: {},
  busy: null,
  problem: null,
  flight: null,
  tab: "overview",
  /** The whoop open, what was read for it, and its tab; parts typed and not yet kept, by whoop
   *  and part; and a change being noted. */
  whoop: null,
  whoopTab: "build",
  whoopProblem: null,
  drafts: {},
  change: { day: "", text: "" },
  /** On the Tune tab: what was last put on the clipboard, and the tunes with every change shown. */
  copied: null,
  tuneMore: {},
  /** A drone being added on the Garage's page: `{ name, kind, backup }`, the backup what a file
   *  chosen or dropped says; null when the form is closed. */
  adding: null,
  addProblem: null,
  /** Each shop link's price as last read, by its address; the drone whose prices were last read and
   *  when; the links being read now. */
  prices: {},
  pricesFor: null,
  pricesAt: null,
  pricesBusy: false,
  priceBusy: new Set(),
  /** A link being typed: `{ drone, key, list, item, text }`; and what's being typed in each list's
   *  add form, by drone and list. */
  linkEdit: null,
  itemDrafts: {},
};

// ---- Small things shared by the pages

const garageNow = () => app.state.garage ?? { whoops: {}, logs: {}, flights: {} };
const packsNow = () => app.state.batteries?.packs ?? {};
const packName = (id) => (id ? packsNow()[id]?.name ?? "?" : null);
const whoopName = (id) => garageNow().whoops[id]?.name ?? "A drone";
const photoOf = (id) => app.state.garagePhotos?.[id] ?? null;
const mmss = (seconds) => {
  if (!Number.isFinite(seconds)) return "–";
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
const volts = (v) => (Number.isFinite(v) ? `${v.toFixed(2)} V` : "–");
const levelColour = { warn: "var(--warn)", note: "var(--accent)", good: "var(--good)" };
const dot = (level) => h("span.garage-dot", { style: { background: levelColour[level] ?? "var(--faint)" } });
const flightName = (flight) => flight.what || "Flight";

/** The packs to choose from: by their numbers, retired ones only when already chosen. */
function packOptions(selected) {
  const packs = Object.values(packsNow()).filter((pack) => !pack.retired || pack.id === selected)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
  return [h("option", { value: "", selected: !selected }, "Which pack?"), ...packs.map((pack) => h("option", { value: pack.id, selected: pack.id === selected }, pack.name))];
}

/** A small line of throttle across an arm. */
function spark(values, width = 160, height = 30) {
  if (!values?.length) return h("span.garage-spark");
  const step = width / Math.max(1, values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - (Math.min(100, Math.max(0, v)) / 100) * (height - 4)).toFixed(1)}`).join(" ");
  return h("span.garage-spark", { html: `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${points}" style="fill: none; stroke: var(--accent); stroke-width: 1.4"/></svg>` });
}

/**
 * A chart, drawn as SVG: lines of points in their own units across `x` and up `y`, with ticks
 * along the bottom and up the side. A line with `right` is against the right-hand scale.
 */
function chart({ width = 720, height = 240, x, y, right = null, lines, xTicks = [], yTicks = [], rightTicks = [], guides = [], marks = [] }) {
  const left = 46, rightPad = right ? 46 : 14, top = 12, bottom = 28;
  const across = width - left - rightPad, down = height - top - bottom;
  const px = (v) => left + ((v - x[0]) / (x[1] - x[0])) * across;
  const py = (v, scale = y) => top + down - ((Math.min(scale[1], Math.max(scale[0], v)) - scale[0]) / (scale[1] - scale[0])) * down;
  let svg = "";
  for (const tick of yTicks) svg += `<line x1="${left}" x2="${width - rightPad}" y1="${py(tick.at)}" y2="${py(tick.at)}" style="stroke: var(--stroke)"/><text x="${left - 8}" y="${py(tick.at) + 4}" text-anchor="end">${tick.label}</text>`;
  for (const tick of rightTicks) svg += `<text x="${width - rightPad + 8}" y="${py(tick.at, right) + 4}" text-anchor="start">${tick.label}</text>`;
  for (const tick of xTicks) svg += `<line x1="${px(tick.at)}" x2="${px(tick.at)}" y1="${top}" y2="${top + down}" style="stroke: var(--stroke)"/><text x="${px(tick.at)}" y="${height - 9}" text-anchor="middle">${tick.label}</text>`;
  for (const guide of guides) svg += `<line x1="${left}" x2="${width - rightPad}" y1="${py(guide.at)}" y2="${py(guide.at)}" style="stroke: ${guide.colour}; stroke-dasharray: 4 4; opacity: 0.7"/>`;
  // A moment marked across the chart, with its name at the top: a change made to the whoop.
  const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  for (const mark of marks) svg += `<line x1="${px(mark.at)}" x2="${px(mark.at)}" y1="${top}" y2="${top + down}" style="stroke: var(--dim); stroke-dasharray: 3 4"/><text x="${px(mark.at) + 5}" y="${top + 11}" text-anchor="start" style="fill: var(--dim)">${escape(mark.label)}</text>`;
  for (const line of lines) {
    const scale = line.right ? right : y;
    const points = line.points.filter(([px0, py0]) => Number.isFinite(px0) && Number.isFinite(py0) && px0 >= x[0] && px0 <= x[1]);
    if (points.length < 2) continue;
    const d = points.map(([vx, vy], i) => `${i ? "L" : "M"}${px(vx).toFixed(1)} ${py(vy, scale).toFixed(1)}`).join("");
    svg += `<path d="${d}" style="stroke: ${line.colour}; ${line.dash ? "stroke-dasharray: 5 4;" : ""} opacity: ${line.opacity ?? 1}"/>`;
  }
  return h("div.garage-plot", { style: { aspectRatio: `${width} / ${height}` }, html: `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${svg}</svg>` });
}

const ticksEvery = (from, to, step, label = (v) => String(v)) => {
  const out = [];
  for (let v = Math.ceil(from / step) * step; v <= to + 1e-9; v += step) out.push({ at: v, label: label(Math.round(v * 100) / 100) });
  return out;
};
const niceStep = (span, wanted = 6) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((step) => span / step <= wanted) ?? 1000;

/** The key under a chart: a coloured line and its name for each. */
const keyOf = (items) => h("div.garage-key", items.map(([colour, words, dash]) => h("span.garage-key-item", h("span.garage-key-line", { style: { background: dash ? "none" : colour, borderTop: dash ? `2px dashed ${colour}` : "none" } }), words)));

/** A figure with its name over it and a few words under it. */
const tile = (title, value, detail = null, level = null) => h("div.garage-tile", h("span.label", title), h("span.garage-tile-value", level && dot(level), value), detail && h("span.small.dim", detail));

// ---- Opening a log

/** Reads a log the pilot chose, then asks which whoop and pack each power-up was. */
export async function openLog(path) {
  if (!path) return;
  kept.busy = `Reading ${path.split(/[\\/]/).pop()}…`;
  kept.problem = null;
  render();
  const reading = await ask("readBlackbox", path);
  kept.busy = null;
  if (!reading || reading.problem) {
    kept.problem = reading?.problem ?? "It couldn't be read.";
    // Said on the Garage's own page, wherever the log was opened from.
    if (app.page.name !== "garage" && app.page.name !== "garageread") go({ name: "garage" });
    return render();
  }
  kept.reading = reading;
  // A whoop already in the Garage is known by its flight controller's number; any other is new,
  // named for its craft name, until the pilot says otherwise.
  kept.newNames = {};
  kept.answers = reading.powerUps.map((part, number) => {
    const key = newKey(part, number);
    if (!part.match && !(key in kept.newNames)) kept.newNames[key] = part.suggestedName;
    return {
      whoop: part.match ?? `new:${key}`, pack: part.pack ?? "", what: "",
      keep: new Set(part.arms.filter((arm) => arm.keep).map((arm) => arm.index)),
    };
  });
  open({ name: "garageread" });
}

const chooseLog = async () => openLog(await ask("chooseBlackbox"));

/** How a whoop new to the Garage is known within one log: by its flight controller's number, or by
 *  its power-up when its log doesn't say. */
const newKey = (part, number) => part.whoop?.uid ?? `power-up ${number + 1}`;

/** A file dropped on the Garage: a Betaflight backup opens the form to add a drone from it, a log
 *  is read. */
export async function openFile(path) {
  if (!path) return;
  if ((await ask("garageFileKind", path)) === "backup") return chooseBackup(path);
  return openLog(path);
}

/** Dropping a log or a backup anywhere on the Garage's pages opens it. */
const droppable = (element) => {
  element.addEventListener("dragover", (event) => {
    event.preventDefault();
    element.classList.add("dropping");
  });
  element.addEventListener("dragleave", () => element.classList.remove("dropping"));
  element.addEventListener("drop", (event) => {
    event.preventDefault();
    element.classList.remove("dropping");
    const file = event.dataTransfer?.files?.[0];
    if (file) openFile(window.hangar.pathOf(file));
  });
  return element;
};

// ---- The Garage

function flightRows(flights, { showWhoop = true } = {}) {
  if (flights.length === 0) return h("p.dim", "No flights yet.");
  return h("div.garage-table-wrap", h("table.garage-table",
    h("thead", h("tr", h("th", "SAVED"), h("th", "WHAT"), showWhoop && h("th", "DRONE"), h("th", "PACK"), h("th.right", "IN THE AIR"), h("th.right", "LOWEST"), h("th.right", "BUZZ"), h("th", "WHAT IT SAYS"))),
    h("tbody", flights.map((flight) => {
      const s = flight.summary ?? {};
      return h("tr", { tabIndex: 0, probe: `garage flight ${flight.id}`, onclick: () => openFlight(flight.id), onkeydown: (event) => { if (event.key === "Enter") openFlight(flight.id); } },
        h("td.dim", flight.savedAt ? new Date(flight.savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "–"),
        h("td", flightName(flight), h("span.faint", ` · arm ${flight.index + 1}`)),
        showWhoop && h("td", whoopName(flight.whoop)),
        h("td.num", packName(flight.pack) ?? h("span.faint", "–")),
        h("td.num.right", mmss(s.flyingSeconds)),
        h("td.num.right", { style: { color: s.lowest != null && s.lowest < 3.2 ? "var(--warn)" : null } }, volts(s.lowest)),
        h("td.num.right", s.buzz != null ? `${s.buzz}%` : "–"),
        h("td.garage-says", dot(s.level), s.headline));
    }))));
}

/** Opens the form to add a drone, from a backup file when one is given: what it says is read first,
 *  to name the drone after its craft name. */
async function chooseBackup(path = null) {
  const file = path ?? (await ask("chooseGarageBackup"));
  kept.adding ??= { name: "", kind: "whoop", backup: null };
  kept.addProblem = null;
  if (app.page.name !== "garage") go({ name: "garage" });
  if (!file) return render();
  const read = await ask("readGarageBackup", file);
  if (!read || read.problem) {
    kept.addProblem = read?.problem ?? "It couldn't be read.";
    return render();
  }
  kept.adding.backup = read;
  if (!kept.adding.name && read.craft && !read.already) kept.adding.name = read.craft;
  render();
}

async function addDrone() {
  const adding = kept.adding;
  if (!adding) return;
  const result = await ask("addGarageDrone", { name: adding.name, kind: adding.kind, path: adding.backup?.path ?? null });
  if (!result || result.problem) {
    kept.addProblem = result?.problem ?? "It couldn't be added.";
    return render();
  }
  app.state.garage = result.garage;
  kept.adding = null;
  kept.addProblem = null;
  if (result.already) app.notice = `That backup is ${result.already}'s, so it was kept with ${result.already}.`;
  openWhoop(result.id, "build");
}

/** The form for adding a drone: its name and kind, and a Betaflight backup if there is one. */
function addCard() {
  const adding = kept.adding;
  const backup = adding.backup;
  return h("section.card.garage-card.garage-add", { "aria-label": "Add a drone", probe: "garage add" },
    label("ADD A DRONE"),
    h("div.garage-answers",
      h("label.garage-answer.wide", h("span.question", "Its name"),
        h("input.field", { type: "text", value: adding.name, placeholder: backup?.craft ?? "The race whoop, the 5-inch…", spellcheck: false, key: "garage add name", probe: "garage add name",
          oninput: (event) => { adding.name = event.target.value; }, onkeydown: (event) => { if (event.key === "Enter") addDrone(); } })),
      h("label.garage-answer", h("span.question", "Kind"),
        h("select.field", { probe: "garage add kind", onchange: (event) => { adding.kind = event.target.value; render(); } },
          kinds.map((kind) => h("option", { value: kind.key, selected: adding.kind === kind.key }, kind.label))))),
    h("p.small.dim", kinds.find((kind) => kind.key === adding.kind)?.hint),
    h("div.garage-add-backup",
      backup
        ? h("div.garage-backup-chosen", icon("chip", 16, { class: "accent" }),
          h("span", h("strong", backup.name), h("span.small.dim", ` · ${backup.words}${backup.board ? ` · ${backup.board}` : ""}${backup.craft ? ` · named ${backup.craft}` : ""}`)),
          plain("Not this one", () => { adding.backup = null; render(); }, { class: "quiet" }))
        : h("p.small.dim", "Add it from a Betaflight backup to fill in its board, Betaflight, rate profiles, switches, receiver and video for you: in Betaflight's CLI tab, type diff all, press Return, then Save to file. A dump works too. Or leave it, and type what you know."),
      backup?.already && h("p.small.accent", `That backup is from ${backup.already.name}'s flight controller, which is in the Garage already: it will be kept with ${backup.already.name}.`)),
    kept.addProblem && h("p.small.warn", { probe: "garage add problem" }, kept.addProblem),
    h("div.row.tight",
      primary(backup?.already ? `Keep it with ${backup.already.name}` : "Add it", addDrone, { probe: "garage add save" }),
      !backup && secondary("Open a Betaflight backup…", () => chooseBackup(), { icon: "folderPlus", probe: "garage add backup" }),
      plain("Cancel", () => { kept.adding = null; kept.addProblem = null; render(); }, { class: "quiet" })));
}

/** The last prices read for every drone's links, without asking the shops: for the cards' totals. */
let knownAsked = false;
async function loadKnownPrices() {
  knownAsked = true;
  const links = Object.values(garageNow().whoops).flatMap(linksOf);
  if (!links.length) return;
  Object.assign(kept.prices, (await ask("pricesKnown", links)) ?? {});
  render();
}

/** What a drone's wishlist comes to, at the prices last read. */
const wishlistTotal = (drone) => total((drone.wishlist ?? []).map((item) => ({ ...(kept.prices[item.link] ?? {}), price: kept.prices[item.link]?.price ?? null, count: item.count })));

function droneCard(card) {
  const photo = photoOf(card.id);
  const wishes = card.wishlist?.length ?? 0;
  const owed = wishes ? wishlistTotal(card) : null;
  const video = card.radio?.videoSystem;
  return h("button.card.garage-whoop", { type: "button", probe: `garage whoop ${card.id}`, onclick: () => openWhoop(card.id) },
    photo ? h("span.garage-whoop-photo", h("img", { src: photo, alt: "" })) : null,
    h("span.garage-whoop-head", !photo && icon("quad", 18, { class: "accent" }), h("span.garage-whoop-name", card.name), h("span.garage-chip.kind", kindLabel(card).toUpperCase())),
    h("span.small.dim", [video, card.board?.replace(/^\S+\s+/, ""), card.firmware?.replace(/\s*\(.*$/, "")].filter(Boolean).join(" · ") || "Nothing about it yet"),
    card.flights > 0
      ? h("span.garage-whoop-facts",
        h("span", h("span.label", "FLIGHTS"), h("strong", String(card.flights))),
        h("span", h("span.label", "IN THE AIR"), h("strong", mmss(card.flyingSeconds))),
        h("span", h("span.label", "LAST PACK"), h("strong", packName(card.latest?.pack) ?? "–")))
      : null,
    card.latest && h("span.garage-says.small", dot(card.latest.summary?.level), card.latest.summary?.headline ?? ""),
    wishes > 0 && h("span.small.dim", `Wishlist: ${wishes} thing${wishes === 1 ? "" : "s"}${owed?.words ? `, ${owed.words}` : ""}`));
}

export function garagePage() {
  const garage = garageNow();
  if (!knownAsked) loadKnownPrices();
  const cards = whoopCards(garage);
  const flights = flightsNewestFirst(garage).slice(0, 40);
  const empty = cards.length === 0;
  return droppable(h("div.scroll.garage-drop", { "data-scroll": "page" }, h("div.plain-page.garage",
    h("header.page-head",
      h("div.grow", label("YOUR DRONES"), h("h1.head-title", "Garage")),
      primary("Add a drone", () => { kept.adding ??= { name: "", kind: "whoop", backup: null }; kept.addProblem = null; render(); }, { icon: "plus", probe: "garage add open" }),
      secondary("Open a log…", chooseLog, { icon: "folderPlus", probe: "garage open" })),
    h("p.dim.rates-intro", "Every drone you own, each with a page of its own: what it's built from and where to buy each part, at today's price; its rate profiles, radio and video, and batteries; your spares and what to buy next. Blackbox logs add each flight, its tune and the drone's health. Drop a log or a Betaflight backup on this page."),
    kept.busy && h("p.small.accent", { probe: "garage busy" }, kept.busy),
    kept.problem && h("p.small.warn", { probe: "garage problem" }, kept.problem),
    kept.adding && addCard(),
    empty && !kept.adding ? h("section.card.garage-start", { "aria-label": "How it works" },
      label("START WITH ONE DRONE"),
      h("ol.font-steps",
        h("li", "Press Add a drone, name it and say what kind it is. That's enough to list its parts and where you buy them."),
        h("li", "Better: plug it in, open Betaflight, and in the CLI tab type diff all, press Return, then Save to file. Open that file when adding it, and its board, rate profiles, switches, receiver and video are filled in."),
        h("li", "After a heat or a practice, open its blackbox log here too, for each flight, its tunes and its health.")),
      h("div.row.tight", primary("Add a drone", () => { kept.adding = { name: "", kind: "whoop", backup: null }; render(); }, { icon: "plus" }), secondary("Open Betaflight", () => openFromSide("betaflight"), { icon: "chip" })))
      : [
        h("div.garage-whoops", cards.map(droneCard)),
        flights.length > 0 && h("section.card.garage-card", { "aria-label": "Recent flights" }, label("RECENT FLIGHTS"), flightRows(flights)),
      ],
  )));
}

// ---- Reading a log: which whoop and which pack

export function readPage() {
  const reading = kept.reading;
  if (!reading) {
    go({ name: "garage" });
    return garagePage();
  }
  const whoops = Object.values(garageNow().whoops);
  const count = kept.answers.reduce((sum, answer) => sum + answer.keep.size, 0);
  const keep = async () => {
    const answers = kept.answers.map((answer) => {
      const fresh = answer.whoop.startsWith("new:") ? answer.whoop.slice(4) : null;
      return { ...answer, whoop: fresh === null ? answer.whoop : "new", name: fresh === null ? "" : kept.newNames[fresh] ?? "", keep: [...answer.keep] };
    });
    const result = await ask("keepBlackbox", reading.id, answers);
    if (!result || result.problem) {
      kept.problem = result?.problem ?? "They couldn't be kept.";
      return render();
    }
    app.state.garage = result.garage;
    kept.reading = null;
    kept.problem = null;
    go({ name: "garage" });
    render();
  };
  return droppable(h("div.scroll", { "data-scroll": "page" }, h("div.plain-page.garage",
    h("div", secondary("Garage", () => { kept.reading = null; go({ name: "garage" }); render(); }, { icon: "chevronLeft", probe: "garage back" })),
    h("header.page-head",
      h("div.grow", label(`${reading.name.toUpperCase()} · ${(reading.size / 1048576).toFixed(1)} MB · READ IN ${reading.seconds} S`), h("h1.head-title", "Which drone, which pack?"))),
    reading.already && h("div.card-note", icon("warning", 14), h("span", "This log is in the Garage already. Keeping it again puts these answers in place of the ones it was kept with.")),
    kept.problem && h("p.small.warn", { probe: "garage problem" }, kept.problem),
    h("datalist", { id: "garage-what" }, ["Practice", "Heat 1", "Heat 2", "Heat 3", "Heat 4", "Qualifying", "Final"].map((word) => h("option", { value: word }))),
    reading.powerUps.map((part, number) => {
      const answer = kept.answers[number];
      const set = (key) => (event) => { answer[key] = event.target.value; render(); };
      return h("section.card.garage-card", { "aria-label": `Power-up ${number + 1}`, probe: `garage powerup ${number}` },
        h("div.garage-part-head",
          h("span.garage-part-title", reading.powerUps.length > 1 ? `Power-up ${number + 1}` : "One power-up"),
          h("span.small.dim", [`${part.arms.length} arm${part.arms.length === 1 ? "" : "s"}`, `${mmss(part.flyingSeconds)} in the air`, part.startVolts && `${volts(part.startVolts)} at the start`, part.firmware?.replace(/\s*\(.*$/, "")].filter(Boolean).join(" · "))),
        h("div.garage-answers",
          h("label.garage-answer", h("span.question", "Drone"),
            h("select.field", { probe: `garage whoop ${number}`, onchange: set("whoop") },
              whoops.map((whoop) => h("option", { value: whoop.id, selected: answer.whoop === whoop.id }, whoop.name)),
              Object.entries(kept.newNames).map(([key, name]) => h("option", { value: `new:${key}`, selected: answer.whoop === `new:${key}` }, `${name || "A drone"} (new)`)))),
          answer.whoop.startsWith("new:") && h("label.garage-answer", h("span.question", "Its name"),
            h("input.field", { type: "text", value: kept.newNames[answer.whoop.slice(4)] ?? "", key: `garage name ${number}`, probe: `garage name ${number}`, spellcheck: false,
              oninput: (event) => { kept.newNames[answer.whoop.slice(4)] = event.target.value; },
              onchange: () => render() })),
          h("label.garage-answer", h("span.question", "Pack"),
            h("select.field", { probe: `garage pack ${number}`, onchange: set("pack") }, packOptions(answer.pack))),
          h("label.garage-answer.wide", h("span.question", "What it was"),
            h("input.field", { type: "text", value: answer.what, list: "garage-what", placeholder: "Practice, Heat 2…", key: `garage what ${number}`, probe: `garage what ${number}`, spellcheck: false, oninput: (event) => { answer.what = event.target.value; } }))),
        h("div.garage-arms", part.arms.map((arm) => {
          const s = arm.summary ?? {};
          const on = answer.keep.has(arm.index);
          return h(`label.garage-arm${on ? "" : ".off"}`, { probe: `garage arm ${arm.index}` },
            h("input", { type: "checkbox", checked: on, disabled: !arm.usable, onchange: (event) => { if (event.target.checked) answer.keep.add(arm.index); else answer.keep.delete(arm.index); render(); } }),
            h("span.garage-arm-name", `Arm ${arm.index + 1}`, h("span.small.dim", arm.usable ? `${mmss(s.flyingSeconds)} in the air` : "nothing logged")),
            spark(arm.spark),
            h("span.num.small", arm.usable ? `lowest ${volts(s.lowest)}` : ""),
            h("span.garage-says.small", arm.usable && dot(s.level), arm.usable ? s.headline : ""));
        })));
    }),
    h("div.row.tight",
      primary(count === 0 ? "Keep none" : count === 1 ? "Keep 1 flight" : `Keep ${count} flights`, keep, { disabled: count === 0, probe: "garage keep" }),
      secondary("Cancel", () => { kept.reading = null; go({ name: "garage" }); render(); })),
    h("p.small.dim", "Short arms, a hop on the bench or a crash at take-off, are left unticked, unless a motor didn't spin or the whoop wouldn't take off: those are kept for its Health. Once these are kept, erase the flash in Betaflight's Blackbox tab, so the next log holds only new flights."),
  )));
}

// ---- One flight

/** Reads what was worked out from a kept flight, for its page. */
async function loadFlight(id) {
  kept.flight = { id, data: null, problem: null };
  const data = await ask("garageFlight", id);
  if (kept.flight?.id !== id) return;
  kept.flight = { id, data: data?.problem ? null : data, problem: data?.problem ?? null };
  render();
}

/** Opens a kept flight's page, on one of its tabs when it is named. */
export async function openFlight(id, tab = null) {
  if (tab && tabs.some(([one]) => one === tab)) kept.tab = tab;
  open({ name: "garageflight", flight: id });
  render();
  await loadFlight(id);
}

const tabs = [["overview", "Overview"], ["tune", "Tune"], ["rates", "Rates"], ["battery", "Battery"]];

function overviewTab(f, facts) {
  const says = sayingsOf(f);
  const buzz = median(f.motors?.hfNoisePct ?? []);
  const series = f.series ?? {};
  const length = (series.throttle?.length ?? 0) * (series.step ?? 0.25);
  const lowV = Math.min(3.2, ...(series.volts ?? []).filter(Number.isFinite));
  const highV = Math.max(4.25, ...(series.volts ?? []).filter(Number.isFinite));
  const vRange = [Math.floor(lowV * 10) / 10, Math.ceil(highV * 10) / 10];
  return [
    h("div.garage-tiles",
      tile("IN THE AIR", mmss(f.flyingSeconds), `of ${mmss(f.seconds)} armed`),
      tile("THROTTLE", f.throttle ? `${f.throttle.p50}%` : "–", f.throttle ? `most of it ${f.throttle.p10}–${f.throttle.p90}%` : null),
      tile("LOWEST", volts(f.battery?.minUnderLoad), f.battery ? `from ${volts(f.battery.beforeArm)}, ${volts(f.battery.atDisarm)} at the end` : null, f.battery?.minUnderLoad < 3.2 ? "warn" : null),
      tile("MOTOR BUZZ", Number.isFinite(buzz) ? `${buzz.toFixed(1)}%` : "–", "jitter above 100 Hz", Number.isFinite(buzz) ? (buzz >= 6 ? "warn" : buzz >= 4 ? "note" : "good") : null),
      tile("OVERSHOOT", f.step?.roll ? `${Math.max(0, Math.round((f.step.roll.peak - 1) * 100))}%` : "–", f.step?.pitch ? `roll; pitch ${Math.max(0, Math.round((f.step.pitch.peak - 1) * 100))}%` : "roll"),
      tile("YAW USED", f.rates?.axes?.yaw?.topUsedPct != null ? `${f.rates.axes.yaw.topUsedPct}%` : "–", f.rates?.axes?.yaw ? `of ${f.rates.axes.yaw.topDps} °/s` : null)),
    h("section.card.garage-card", { "aria-label": "What it says" }, label("WHAT IT SAYS"),
      h("ul.garage-sayings", says.map((one) => h("li", dot(one.level), h("span", one.text))))),
    series.throttle && h("section.card.garage-card", { "aria-label": "Throttle and the pack" },
      h("div.rates-card-head", label("THROTTLE AND THE PACK"), h("span.spacer"), keyOf([["var(--accent)", "Throttle"], ["var(--drop)", "Pack voltage"]])),
      chart({
        x: [0, Math.max(1, length)], y: [0, 100], right: series.volts ? vRange : null,
        xTicks: ticksEvery(0, length, niceStep(length, 8), (v) => `${v} s`), yTicks: ticksEvery(0, 100, 25, (v) => `${v}%`),
        rightTicks: series.volts ? ticksEvery(vRange[0], vRange[1], 0.2, (v) => `${v.toFixed(1)} V`) : [],
        lines: [
          { points: series.throttle.map((v, i) => [i * series.step, v]), colour: "var(--accent)" },
          series.volts && { points: series.volts.map((v, i) => [i * series.step, v]), colour: "var(--drop)", right: true },
        ].filter(Boolean),
      })),
    h("p.small.dim", [facts?.firmware, facts?.board, f.logHz && `logged ${f.logHz} times a second`].filter(Boolean).join(" · ")),
  ];
}

function tuneTab(f, facts) {
  const spectrum = f.charts?.spectrum;
  const step = f.charts?.step;
  const motors = f.motors ?? {};
  const lineOf = (line) => line.values.map((v, i) => [i * line.hzStep, v]);
  // From 20 Hz up: below that is the whoop being flown about, not noise.
  const top = spectrum ? Math.max(1, ...[spectrum.unfiltered, spectrum.filtered].filter(Boolean).flatMap((line) => line.values.filter((_, i) => i * line.hzStep >= 20))) : 1;
  const stepLength = step?.roll?.length ?? step?.pitch?.length ?? 0;
  const stepMs = stepLength * (step?.ms ?? 1);
  // A log kept before v0.35.0 has its filters' words from its tune, read again.
  const lpf = facts?.tune ? { ...facts, ...Object.fromEntries(Object.entries(filterWords(facts.tune)).filter(([, words]) => words)) } : facts;
  const filters = facts ? [
    ["PIDs", ["roll", "pitch", "yaw"].map((axis) => `${axis} ${facts.pids?.[axis] ?? "–"}`).join(" · ")],
    ["Gyro filters", [lpf.gyroLpf1 && `LPF1 ${lpf.gyroLpf1}`, lpf.gyroLpf2 && `LPF2 ${lpf.gyroLpf2}`].filter(Boolean).join(" · ") || "–"],
    ["D-term filters", [lpf.dtermLpf1 && `LPF1 ${lpf.dtermLpf1}`, lpf.dtermLpf2 && `LPF2 ${lpf.dtermLpf2}`].filter(Boolean).join(" · ") || "–"],
    ["Notches", [facts.dynNotch && `dynamic: ${facts.dynNotch}`, facts.rpmFilter && `RPM filter: ${facts.rpmFilter}`].filter(Boolean).join(" · ") || "–"],
    ["Sliders", Object.entries(facts.simplified ?? {}).filter(([key]) => /multiplier|gain|weight/.test(key)).map(([key, value]) => `${key.replace("simplified_", "").replace(/_/g, " ")} ${value}`).join(" · ") || "–"],
  ] : [];
  return [
    h("div.garage-tiles",
      tile("MOTOR BUZZ", (motors.hfNoisePct ?? []).length ? `${median(motors.hfNoisePct).toFixed(1)}%` : "–", (motors.hfNoisePct ?? []).length ? `motors 1 to ${motors.hfNoisePct.length}: ${motors.hfNoisePct.map((v) => (Math.round(v * 10) / 10).toFixed(1)).join(" · ")}` : null),
      tile("D TERM ABOVE 100 HZ", f.dterm ? String(f.dterm.rms_100up) : "–", f.dterm ? `${f.dterm.hfShare}% of all the D term` : null),
      tile("GYRO ABOVE 80 HZ", f.spectrum?.filtered ? `${f.spectrum.filtered.rp_rms_80up} °/s` : "–", f.spectrum?.unfiltered ? `${f.spectrum.unfiltered.rp_rms_80up} °/s before the filters` : "after the filters"),
      tile("MOTORS AT FULL", motors.saturatedPct != null ? `${motors.saturatedPct}%` : "–", "of the time in the air", motors.saturatedPct >= 3 ? "warn" : null),
      tile("PROPWASH", f.propwash?.chops ? `${f.propwash.medianDps} °/s` : "–", f.propwash?.chops ? `after ${f.propwash.chops} throttle chops; ${f.propwash.steadyDps ?? "–"} °/s steady` : "no hard throttle chops")),
    spectrum && h("section.card.garage-card", { "aria-label": "Noise" },
      h("div.rates-card-head", label("NOISE, ROLL AND PITCH"), h("span.spacer"), keyOf([["var(--faint)", "Before the filters"], ["var(--accent)", "After"]])),
      chart({
        x: [20, spectrum.nyquist], y: [0, top * 1.1],
        xTicks: ticksEvery(20, spectrum.nyquist, niceStep(spectrum.nyquist, 8), (v) => `${v} Hz`),
        yTicks: ticksEvery(0, top * 1.1, niceStep(top * 1.1, 5), (v) => String(v)),
        lines: [
          spectrum.unfiltered && { points: lineOf(spectrum.unfiltered), colour: "var(--faint)" },
          { points: lineOf(spectrum.filtered), colour: "var(--accent)" },
        ].filter(Boolean),
      }),
      h("p.small.dim", `°/s in each band, from 20 Hz to ${spectrum.nyquist} Hz, the highest this log can see at ${f.logHz} samples a second. ${(f.spectrum?.filtered?.peaks ?? []).length ? `Strongest lines after the filters: ${f.spectrum.filtered.peaks.map((p) => `${p.hz} Hz`).join(", ")}.` : "No line stands out after the filters."}`),
      (f.spectrum?.byMotor ?? []).some((band) => band.peakHz) && h("table.garage-table.small",
        h("thead", h("tr", h("th", "MOTOR OUTPUT"), h("th.right", "MOTORS SPIN AT"), h("th.right", "STRONGEST LINE"))),
        h("tbody", f.spectrum.byMotor.filter((band) => band.segments >= 2).map((band) => h("tr", h("td", band.band), h("td.num.right", band.motorHz ? `${band.motorHz} Hz` : "–"), h("td.num.right", band.peakHz ? `${band.peakHz} Hz` : "–"))))),
      (f.spectrum?.byMotor ?? []).some((band) => band.peakHz) && h("p.small.dim", "A line that moves up as the motors spin faster is the motors or props. One that stays put whatever the motors do is the frame, the flight controller's mount or the canopy.")),
    step && stepLength > 0 && h("section.card.garage-card", { "aria-label": "Step response" },
      h("div.rates-card-head", label("STEP RESPONSE"), h("span.spacer"), keyOf([["var(--accent)", "Roll"], ["var(--drop)", "Pitch"], ["var(--mark)", "Yaw"]])),
      chart({
        x: [0, stepMs], y: [0, 1.6], guides: [{ at: 1, colour: "var(--dim)" }],
        xTicks: ticksEvery(0, stepMs, 50, (v) => `${v} ms`), yTicks: ticksEvery(0, 1.6, 0.4, (v) => v.toFixed(1)),
        lines: [["roll", "var(--accent)"], ["pitch", "var(--drop)"], ["yaw", "var(--mark)"]].filter(([axis]) => step[axis]).map(([axis, colour]) => ({ points: step[axis].map((v, i) => [i * step.ms, v]), colour })),
      }),
      h("p.small.dim", ["roll", "pitch", "yaw"].filter((axis) => f.step?.[axis]).map((axis) => `${axis[0].toUpperCase()}${axis.slice(1)}: peak ${f.step[axis].peak} at ${f.step[axis].peakMs} ms, halfway in ${f.step[axis].latencyMs} ms (${f.step[axis].windows} moves)`).join(". ") + ". A peak over 1 is overshoot. With a lot of motor buzz the peaks can't be trusted.")),
    h("section.card.garage-card", { "aria-label": "Motors" }, label("MOTORS"),
      h("div.garage-motors", (motors.meanPct ?? []).map((value, k) => h("div.garage-motor",
        h("span.label", `MOTOR ${k + 1}`),
        h("div.garage-bar", h("div.garage-bar-fill", { style: { width: `${Math.min(100, value)}%` } })),
        h("span.num.small", `${value}% on average · ${motors.imbalancePct[k] > 0 ? "+" : ""}${motors.imbalancePct[k]}%`)))),
      h("p.small.dim", Math.abs(f.tracking?.yawSpMean ?? 0) >= 10
        ? `The whoop turned one way most of the time (yaw ${f.tracking.yawSpMean} °/s on average), which leans on one diagonal of motors: their difference isn't a fault.`
        : "Each motor's average output, and how far it is from the others'. One working much harder than the rest is a bent prop, a tired motor or weight off centre.")),
    filters.length > 0 && h("section.card.garage-card", { "aria-label": "Tune" }, label("THE TUNE IN THIS LOG"),
      h("dl.garage-facts", filters.map(([title, value]) => [h("dt", title), h("dd", value)]))),
  ];
}

function ratesTab(f, flight) {
  const rates = f.rates;
  if (!rates) return h("p.dim", "No rates in this log.");
  const type = rates.type;
  const axes = ["roll", "pitch", "yaw"];
  const colours = { roll: "var(--accent)", pitch: "var(--drop)", yaw: "var(--mark)" };
  const setting = (axis) => ({ ...rates.axes[axis].setting, limit: rates.axes[axis].limit ?? 1998 });
  const top = Math.max(200, ...axes.map((axis) => rates.axes[axis].topDps ?? 0));
  const lines = axes.flatMap((axis) => [
    { points: Array.from({ length: 51 }, (_, i) => [i * 2, rateAt(type, setting(axis), i / 50)]), colour: colours[axis] },
  ]);
  const used = axes.filter((axis) => rates.axes[axis].rateP99).map((axis) => ({ at: rates.axes[axis].rateP99, colour: colours[axis] }));
  return [
    h("section.card.garage-card", { "aria-label": "Rates used" },
      h("div.rates-card-head", label(`${rateTypeWords[type]?.title?.toUpperCase() ?? type} RATES IN THIS LOG`), h("span.spacer"),
        secondary("Open in Rates", () => {
          ratesFrom({ type, axes: Object.fromEntries(axes.map((axis) => [axis, setting(axis)])) }, `From ${whoopName(flight.whoop)}'s log, ${flightName(flight)}.`);
          openFromSide("rates");
        }, { icon: "curve", probe: "garage open rates" })),
      h("div.garage-table-wrap", h("table.garage-table",
        h("thead", h("tr", h("th"), settingNames.map((name) => h("th.right", (rateTypeWords[type]?.fields?.[name]?.name ?? name).toUpperCase())), h("th.right", "CENTER · TOP"), h("th.right", "TOP USED"), h("th.right", "FULL STICK"))),
        h("tbody", axes.map((axis) => {
          const one = rates.axes[axis];
          return h("tr",
            h("td", h("span.rates-dot", { style: { background: colours[axis] } }), ` ${axis.toUpperCase()}`),
            settingNames.map((name) => h("td.num.right", Number.isFinite(one.setting[name]) ? shown(type, name, one.setting[name]) : "–")),
            h("td.num.right", `${one.centerDps ?? "–"} · ${one.topDps ?? "–"} °/s`),
            h("td.num.right", { style: { color: one.topUsedPct >= 95 ? "var(--warn)" : null } }, one.topUsedPct != null ? `${one.topUsedPct}%` : "–"),
            h("td.num.right", `${one.over90Pct ?? "–"}%`));
        })))),
      chart({
        x: [0, 100], y: [0, Math.ceil(top / 100) * 100], guides: used,
        xTicks: ticksEvery(0, 100, 25, (v) => `${v}%`), yTicks: ticksEvery(0, Math.ceil(top / 100) * 100, niceStep(top, 6), (v) => String(v)),
        lines,
      }),
      h("p.small.dim", "Each axis's curve, °/s against how far the stick is pushed. The dashed line is how fast it actually turned (99 times in 100). A top used near 100%, with the stick at full often, means that axis runs out: raise its max rate.")),
  ];
}

function batteryTab(f, flight) {
  const b = f.battery;
  const pack = flight.pack ? packsNow()[flight.pack] : null;
  const facts = pack ? factsOf(app.state.batteries)[pack.id] : null;
  const status = pack ? statusOf(pack, factsOf(app.state.batteries)) : null;
  const resistance = facts?.latestReading?.resistance ?? facts?.latestCharge?.resistance ?? null;
  const others = flight.pack ? flightsNewestFirst(garageNow(), { pack: flight.pack }) : [];
  const series = f.series ?? {};
  const length = (series.volts?.length ?? 0) * (series.step ?? 0.25);
  const values = (series.volts ?? []).filter(Number.isFinite);
  const range = values.length ? [Math.floor(Math.min(...values) * 10) / 10, Math.ceil(Math.max(...values) * 10) / 10] : [3, 4.4];
  if (!b) return h("p.dim", "This log has no pack voltage.");
  return [
    h("div.garage-tiles",
      tile("BEFORE ARMING", volts(b.beforeArm)),
      tile("FIRST SECOND", volts(b.firstSecondUnderLoad), b.beforeArm && b.firstSecondUnderLoad ? `${(b.beforeArm - b.firstSecondUnderLoad).toFixed(2)} V down as it took off` : null),
      tile("LOWEST", volts(b.minUnderLoad), b.minAtMotorPct != null ? `at ${b.minAt} s, motors at ${b.minAtMotorPct}%` : null, b.minUnderLoad < 3.2 ? "warn" : null),
      tile("AT THE END", volts(b.atDisarm)),
      tile("SAG AT FULL MOTOR", b.sagFullMotorV != null ? `${b.sagFullMotorV.toFixed(2)} V` : "–", b.sagWindows ? `from ${b.sagWindows} stretches of flying` : "not enough steady flying"),
      tile("PUNCH SAG", b.punchSagV != null ? `${b.punchSagV.toFixed(2)} V` : "–", b.punches ? `${b.punches} punch-out${b.punches === 1 ? "" : "s"}, worst ${b.punchSagMaxV?.toFixed(2)} V` : "no punch-outs"),
      b.mah != null && tile("USED", `${b.mah} mAh`, "by the whoop's own current sensor, which isn't calibrated: compare flights on this whoop only")),
    series.volts && h("section.card.garage-card", { "aria-label": "Pack voltage" }, label("PACK VOLTAGE"),
      chart({
        x: [0, Math.max(1, length)], y: range,
        xTicks: ticksEvery(0, length, niceStep(length, 8), (v) => `${v} s`), yTicks: ticksEvery(range[0], range[1], 0.2, (v) => `${v.toFixed(1)} V`),
        lines: [{ points: series.volts.map((v, i) => [i * series.step, v]), colour: "var(--drop)" }],
      })),
    h("section.card.garage-card", { "aria-label": "The pack" },
      h("div.rates-card-head", label(pack ? `PACK ${pack.name}` : "WHICH PACK?"), h("span.spacer"), pack && secondary("Open Batteries", () => openFromSide("batteryTester"), { icon: "battery" })),
      pack
        ? h("p", status?.word ? h("strong", { style: { color: statusColour[status.word] } }, status.text) : h("span.dim", "Not graded yet"),
          h("span.dim", ` · ${pack.mah} mAh${pack.brand ? ` ${pack.brand}` : ""}${resistance != null ? ` · ${Math.round(resistance)} mΩ charging on the WhoopStor` : ""}`))
        : h("p.dim", "Say which pack this was, at the top of the page, to set it beside its charges on the WhoopStor and its other flights."),
      others.length > 1 && h("div.garage-table-wrap", h("table.garage-table",
        h("thead", h("tr", h("th", "SAVED"), h("th", "DRONE"), h("th", "WHAT"), h("th.right", "IN THE AIR"), h("th.right", "BEFORE"), h("th.right", "LOWEST"), h("th.right", "AT THE END"))),
        h("tbody", others.slice(0, 12).map((one) => h(`tr${one.id === flight.id ? ".here" : ""}`, { tabIndex: 0, onclick: () => openFlight(one.id) },
          h("td.dim", one.savedAt ? new Date(one.savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "–"),
          h("td", whoopName(one.whoop)), h("td", `${flightName(one)} · arm ${one.index + 1}`),
          h("td.num.right", mmss(one.summary?.flyingSeconds)), h("td.num.right", volts(one.summary?.beforeArm)),
          h("td.num.right", volts(one.summary?.lowest)), h("td.num.right", volts(one.summary?.atDisarm))))))),
      h("p.small.dim", "The sag in the air tells whoops apart more than packs: compare a pack's flights on the same whoop, and its charging resistance on the WhoopStor.")),
  ];
}

export function flightPage() {
  const id = app.page.flight;
  const flight = garageNow().flights[id];
  if (!flight) {
    go({ name: "garage" });
    return garagePage();
  }
  if (kept.flight?.id !== id) loadFlight(id);
  const data = kept.flight?.id === id ? kept.flight.data : null;
  const f = data?.flight;
  const whoopId = flight.whoop;
  const change = async (changes) => {
    const answer = await ask("changeGarageFlight", id, changes);
    if (answer?.garage) app.state.garage = answer.garage;
    render();
  };
  const remove = async () => {
    if (!(await confirm({ title: "Take this flight out of the Garage?", message: "What was worked out from it goes. Once no flight of its log is left, the log goes to the Trash.", yes: "Take it out", destructive: true }))) return;
    const answer = await ask("forgetGarageFlight", id);
    if (answer?.garage) app.state.garage = answer.garage;
    kept.flight = null;
    go({ name: "garage" });
    render();
  };
  return h("div.scroll", { "data-scroll": "page" }, h("div.plain-page.garage",
    h("div.row.tight",
      secondary("Garage", () => { go({ name: "garage" }); render(); }, { icon: "chevronLeft", probe: "garage back" }),
      plain(whoopName(whoopId), () => open({ name: "garagewhoop", whoop: whoopId }), { class: "quiet" })),
    h("header.page-head",
      h("div.grow", label([whoopName(whoopId), flight.savedAt && `SAVED ${when(flight.savedAt)}`].filter(Boolean).join(" · ").toUpperCase()), h("h1.head-title", `${flightName(flight)}, arm ${flight.index + 1}`)),
      h("label.garage-answer.inline", h("span.question", "Pack"), h("select.field", { probe: "garage flight pack", onchange: (event) => change({ pack: event.target.value }) }, packOptions(flight.pack))),
      secondary(`Show the log in ${fileBrowser}`, () => ask("showGarageLog", id), { icon: "folderPlus", help: "To open it in Betaflight's Blackbox Explorer" }),
      plain("Take out", remove, { class: "quiet", probe: "garage forget" })),
    h("div.rates-types", { role: "tablist" }, tabs.map(([tab, title]) => h(`button.choice${kept.tab === tab ? ".picked" : ""}`, {
      type: "button", role: "tab", "aria-selected": String(kept.tab === tab), probe: `garage tab ${tab}`, onclick: () => { kept.tab = tab; render(); },
    }, title))),
    kept.flight?.problem && h("p.small.warn", kept.flight.problem),
    !data && !kept.flight?.problem && h("p.dim", "Reading…"),
    f && (f.tooShort || f.missing) && h("p.dim", "This arm is too short to say anything."),
    f && !f.tooShort && !f.missing && (kept.tab === "tune" ? tuneTab(f, data.facts) : kept.tab === "rates" ? ratesTab(f, flight) : kept.tab === "battery" ? batteryTab(f, flight) : overviewTab(f, data.facts)),
  ));
}

// ---- One whoop

const whoopTabs = [["build", "Build"], ["rates", "Rates"], ["radio", "Radio and video"], ["batteries", "Batteries"], ["spares", "Spares and wishlist"], ["tune", "Tune"], ["flights", "Flights"], ["health", "Health"]];
/** Each motor's colour in the whoop's charts. */
const motorColours = ["var(--drop)", "var(--mark)", "var(--accent)", "var(--good)"];
const shortDate = (moment) => (moment ? new Date(moment).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "–");
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
/** Changes the pilot is likely to make, offered as they type one. */
const changeIdeas = ["New props, all four", ...[1, 2, 3, 4].map((n) => `Prop ${n} replaced`), ...[1, 2, 3, 4].map((n) => `Motor ${n} replaced`), "New frame", "New canopy", "Camera moved", "Pack moved in its strap", "Tune changed", "Betaflight updated"];

/** What a whoop's page has read for it: its flights as health reads them and its newest log's
 *  facts. Read again when its flights change. */
async function loadWhoop(id, key) {
  kept.whoop = { id, key, data: null, problem: null };
  const data = await ask("garageWhoop", id);
  if (kept.whoop?.id !== id || kept.whoop.key !== key) return;
  kept.whoop = { id, key, data: data?.problem ? null : data, problem: data?.problem ?? null };
  render();
}

/** Shows an answer from the main process: the Garage as it is now, or what went wrong. */
function took(answer) {
  if (answer?.garage) app.state.garage = answer.garage;
  kept.whoopProblem = answer?.problem ?? null;
  render();
  return !answer?.problem;
}

// ---- Prices and where to buy

/**
 * Reads the prices of a drone's links: those found before at once, then each shop asked again.
 * Opening a drone's page does it; so does Check prices, which asks even a shop asked a moment ago.
 */
async function loadPrices(id, { force = false } = {}) {
  const drone = garageNow().whoops[id];
  kept.pricesFor = id;
  const links = linksOf(drone);
  if (!links.length) {
    kept.pricesAt = null;
    return;
  }
  Object.assign(kept.prices, (await ask("pricesKnown", links)) ?? {});
  kept.pricesBusy = true;
  render();
  const fresh = await ask("checkPrices", links, { force });
  Object.assign(kept.prices, fresh ?? {});
  kept.pricesBusy = false;
  kept.pricesAt = new Date().toISOString();
  render();
}

/** One link's price read now, as soon as it is added or changed. */
async function checkOne(link) {
  if (!link) return;
  kept.priceBusy.add(link);
  render();
  Object.assign(kept.prices, (await ask("checkPrices", [link], { force: true })) ?? {});
  kept.priceBusy.delete(link);
  render();
}

/** A link's shop, its price and whether it's in stock, as last read; the shop opens in the browser. */
function priceTag(link, { onVariant = null } = {}) {
  const found = kept.prices[link];
  const busy = kept.priceBusy.has(link) || (kept.pricesBusy && !found);
  const last = found?.last;
  return h("span.garage-price", { probe: "garage price" },
    h("button.garage-shop", { type: "button", title: link, onclick: () => ask("openLink", link) }, shopOf(link), icon("arrowUpRight", 11)),
    found?.price != null
      ? h("strong.garage-price-value", `${found.from ? "from " : ""}${money(found.price, found.currency)}`)
      : last ? h("span.dim", `${money(last.price, last.currency)} on ${shortDate(last.at)}`) : null,
    found?.inStock === true && h("span.garage-stock.in", "In stock"),
    found?.inStock === false && h("span.garage-stock.out", "Out of stock"),
    busy && h("span.small.dim", "checking…"),
    found?.problem && !busy && h("span.small.dim.garage-price-problem", found.problem),
    found?.variants && onVariant && h("select.field.garage-variant", { probe: "garage variant", onchange: (event) => onVariant(event.target.value) },
      h("option", { value: "", selected: !found.variant }, "Which one?"),
      found.variants.map((one) => h("option", { value: one.id, selected: found.variant === one.id }, `${one.title} · ${money(one.price, found.currency)}${one.inStock === false ? " · out of stock" : ""}`))));
}

/** Saves a link typed for a part, its packs or an item on a list, then reads its price. */
async function saveLink(drone, edit, text) {
  const answer = edit.list
    ? await ask("changeGarageItem", drone.id, edit.list, edit.item, { link: text })
    : await ask("setGaragePartLink", drone.id, edit.key, text);
  if (!took(answer)) return;
  kept.linkEdit = null;
  const now = garageNow().whoops[drone.id];
  const link = edit.list ? now?.[edit.list]?.find((one) => one.id === edit.item)?.link : now?.links?.[edit.key];
  render();
  checkOne(link);
}

/**
 * Where to buy something: its shop and price, with Change and Remove; a box to paste the shop's page
 * into while it's being changed; or a quiet button to add one. `edit` says what it belongs to:
 * `{ key }` for a part or "pack", `{ list, item }` for an item on a list.
 */
function linkCell(drone, edit, link) {
  const same = (one) => one && one.drone === drone.id && one.key === (edit.key ?? null) && one.list === (edit.list ?? null) && one.item === (edit.item ?? null);
  const probe = edit.list ? `${edit.list} ${edit.item}` : edit.key;
  if (same(kept.linkEdit)) {
    const text = () => kept.linkEdit.text;
    return h("span.garage-link-edit",
      h("input.field", {
        type: "url", value: kept.linkEdit.text, placeholder: "Paste the shop's page for it", spellcheck: false, key: `link ${probe}`, probe: `garage link field ${probe}`,
        oninput: (event) => { kept.linkEdit.text = event.target.value; },
        onkeydown: (event) => {
          if (event.key === "Enter") saveLink(drone, edit, text());
          if (event.key === "Escape") { kept.linkEdit = null; render(); }
        },
      }),
      primary("Save", () => saveLink(drone, edit, text()), { probe: `garage link save ${probe}` }),
      plain("Cancel", () => { kept.linkEdit = null; kept.whoopProblem = null; render(); }, { class: "quiet" }));
  }
  const start = () => { kept.linkEdit = { drone: drone.id, key: edit.key ?? null, list: edit.list ?? null, item: edit.item ?? null, text: link ?? "" }; kept.whoopProblem = null; render(); };
  if (!link) return plain("Where to buy it…", start, { class: "quiet garage-link-add", probe: `garage link add ${probe}` });
  const onVariant = async (id) => {
    const next = withVariant(link, id);
    await saveLink(drone, edit, next);
  };
  return h("span.garage-link",
    priceTag(link, { onVariant }),
    plain("Change", start, { class: "quiet", probe: `garage link change ${probe}` }),
    plain("Remove", () => saveLink(drone, edit, ""), { class: "quiet", probe: `garage link remove ${probe}` }));
}

/** When the prices were read, and the button to read them again. */
function pricesBar(drone) {
  const links = linksOf(drone);
  if (!links.length) return null;
  return h("div.garage-prices-bar",
    h("span.small.dim", kept.pricesBusy ? `Checking ${links.length} price${links.length === 1 ? "" : "s"} at the shops…`
      : kept.pricesFor === drone.id && kept.pricesAt ? `Prices checked at ${new Date(kept.pricesAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : "Prices as last checked"),
    plain("Check prices", () => loadPrices(drone.id, { force: true }), { icon: "search", class: "quiet", disabled: kept.pricesBusy, probe: "garage check prices" }));
}

/** Prices added up for things on a drone, `{ link, count }` each. */
const priced = (items) => total(items.filter((item) => item.link).map((item) => ({ price: kept.prices[item.link]?.price ?? null, currency: kept.prices[item.link]?.currency, count: item.count ?? 1 })));

/** A drone's photo: shown big, with Change and Remove; or a place to drop one. */
function photoCard(drone) {
  const photo = photoOf(drone.id);
  const choose = async () => took(await ask("chooseGaragePhoto", drone.id));
  const card = h(`section.card.garage-card.garage-photo-card${photo ? "" : ".empty"}`, { "aria-label": "Its photo", probe: "garage photo" },
    photo ? h("img.garage-photo", { src: photo, alt: `${drone.name}` }) : h("div.garage-photo-empty", icon("picture", 28, { class: "faint" }), h("span.small.dim", "Drop a photo of it here")),
    h("div.row.tight",
      secondary(photo ? "Change photo…" : "Add a photo…", choose, { icon: "picture", probe: "garage photo choose" }),
      photo && plain("Remove", async () => took(await ask("forgetGaragePhoto", drone.id)), { class: "quiet", probe: "garage photo remove" })));
  card.addEventListener("dragover", (event) => { event.preventDefault(); event.stopPropagation(); card.classList.add("dropping"); });
  card.addEventListener("dragleave", () => card.classList.remove("dropping"));
  card.addEventListener("drop", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    card.classList.remove("dropping");
    const file = event.dataTransfer?.files?.[0];
    if (file) took(await ask("setGaragePhoto", drone.id, window.hangar.pathOf(file)));
  });
  return card;
}

/** A small form at the foot of a list: its fields, typed into kept.itemDrafts, and a button. */
function addForm(drone, list, fields, button) {
  const key = `${drone.id} ${list}`;
  const draft = (kept.itemDrafts[key] ??= {});
  const add = async () => {
    const answer = await ask("addGarageItem", drone.id, list, draft);
    if (!took(answer)) return;
    const added = garageNow().whoops[drone.id]?.[list]?.at(-1);
    kept.itemDrafts[key] = {};
    render();
    if (added?.link) checkOne(added.link);
  };
  return h("div.garage-answers.garage-add-item", { probe: `garage add ${list}` },
    fields.map(([name, title, props = {}]) => h(`label.garage-answer${props.wide ? ".wide" : ""}${props.narrow ? ".narrow" : ""}`, h("span.question", title),
      h("input.field", {
        type: props.type ?? "text", value: draft[name] ?? props.value ?? "", placeholder: props.hint ?? "", list: props.list ?? null, min: props.type === "number" ? 0 : null,
        spellcheck: false, key: `${key} ${name}`, probe: `garage ${list} ${name}`,
        oninput: (event) => { draft[name] = event.target.value; },
        onkeydown: (event) => { if (event.key === "Enter") add(); },
      }))),
    primary(button, add, { probe: `garage ${list} add` }));
}

function buildTab(whoop, data, flights) {
  const parts = partsOf(whoop, data?.facts, { backup: data?.backup, logAt: data?.logAt });
  const changes = changesWithTime(whoop, flights).reverse();
  const extras = whoop.extras ?? [];
  const savePart = async (key, value) => {
    delete kept.drafts[`${whoop.id} ${key}`];
    took(await ask("setGarageWhoopPart", whoop.id, key, value));
  };
  const note = async () => {
    if (await took(await ask("noteGarageWhoopChange", whoop.id, { day: kept.change.day || today(), text: kept.change.text }))) kept.change = { day: "", text: "" };
    render();
  };
  const sum = priced([...parts.map((part) => ({ link: part.link })), ...extras]);
  const fromWords = { log: "FROM THE LOG", backup: "FROM THE BACKUP" };
  return h("div.garage-two",
    h("div.garage-side",
      h("section.card.garage-card", { "aria-label": "What it's built from" },
        h("div.garage-part-head", label("WHAT IT'S BUILT FROM"), h("span.small.dim", "Type over any of these. Those marked come from its newest blackbox log or Betaflight backup. Add where you buy each part, and its price is read from the shop's page each time you open this.")),
        kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
        h("div.garage-part-rows", parts.map((part) => {
          const draft = kept.drafts[`${whoop.id} ${part.key}`];
          return h("div.garage-part-row", { probe: `garage part row ${part.key}` },
            h("label.garage-answer.wide",
              h("span.question", part.label, part.from && h("span.garage-chip", fromWords[part.from])),
              h("input.field", {
                type: "text", value: draft ?? part.value, placeholder: part.logValue ?? part.hint ?? "", spellcheck: false, key: `part ${part.key}`, probe: `garage part ${part.key}`,
                oninput: (event) => { kept.drafts[`${whoop.id} ${part.key}`] = event.target.value; },
                onchange: (event) => savePart(part.key, event.target.value),
              })),
            h("div.garage-part-link", linkCell(whoop, { key: part.key }, part.link)));
        })),
        sum.priced > 0 && h("p.small.dim.garage-total", { probe: "garage parts total" }, `At today's prices, the ${sum.priced} part${sum.priced === 1 ? "" : "s"} with a shop come to `, h("strong", sum.words ?? "–"), sum.missing ? ` (${sum.missing} more not read)` : "", ".")),
      h("section.card.garage-card", { "aria-label": "Other parts", probe: "garage extras" },
        label("OTHER PARTS"),
        h("p.small.dim", "Anything else on it: a GPS, an LED strip, a buzzer, a capacitor, straps."),
        extras.length > 0 && h("div.garage-part-rows", extras.map((item) => h("div.garage-part-row", { probe: `garage extra ${item.id}` },
          h("label.garage-answer.wide", h("span.question", item.name),
            h("input.field", {
              type: "text", value: kept.drafts[`${whoop.id} extra ${item.id}`] ?? item.text, placeholder: "its make and model", spellcheck: false, key: `extra ${item.id}`,
              oninput: (event) => { kept.drafts[`${whoop.id} extra ${item.id}`] = event.target.value; },
              onchange: async (event) => { delete kept.drafts[`${whoop.id} extra ${item.id}`]; took(await ask("changeGarageItem", whoop.id, "extras", item.id, { text: event.target.value })); },
            })),
          h("div.garage-part-link", linkCell(whoop, { list: "extras", item: item.id }, item.link),
            plain("Take off", async () => took(await ask("forgetGarageItem", whoop.id, "extras", item.id)), { class: "quiet" }))))),
        addForm(whoop, "extras", [["name", "Part", { hint: "GPS" }], ["text", "Its make and model", { wide: true, hint: "BN-180" }]], "Add it"))),
    h("div.garage-side",
      photoCard(whoop),
      h("section.card.garage-card", { "aria-label": "What's been changed" },
        label("WHAT'S BEEN CHANGED"),
        h("p.small.dim", "Note new props, a motor swapped or the pack moved. Health compares the flights before and after each one."),
        h("div.garage-answers",
          h("label.garage-answer", h("span.question", "Day"), h("input.field", {
            type: "date", value: kept.change.day || today(), max: today(), key: "change day", probe: "garage change day",
            onchange: (event) => { kept.change.day = event.target.value; },
          })),
          h("label.garage-answer.wide", h("span.question", "What changed"), h("input.field", {
            type: "text", value: kept.change.text, placeholder: "New props, all four", list: "garage-change-ideas", spellcheck: false, key: "change text", probe: "garage change text",
            oninput: (event) => { kept.change.text = event.target.value; },
            onkeydown: (event) => { if (event.key === "Enter") note(); },
          })),
          primary("Note it", note, { probe: "garage note change" })),
        h("datalist", { id: "garage-change-ideas" }, changeIdeas.map((idea) => h("option", { value: idea }))),
        changes.length === 0 ? h("p.small.dim", "Nothing noted yet.")
          : h("div.garage-changes", changes.map((change) => h("div.garage-change", { probe: `garage change ${change.id}` },
            h("span.num.dim", shortDate(change.at)),
            h("span.garage-change-text", change.text, h("span.small.dim", `${change.flights} flight${change.flights === 1 ? "" : "s"} and ${mmss(change.flyingSeconds)} in the air since`)),
            plain("Remove", async () => took(await ask("forgetGarageWhoopChange", whoop.id, change.id)), { class: "quiet" })))))));
}

// ---- A drone's rates, radio and video

const axisColours = { roll: "var(--accent)", pitch: "var(--drop)", yaw: "var(--mark)" };

/** The rates a tune from a log carries, as a rate profile. */
function ratesOfTune(values) {
  if (!values || values.roll_rc_rate === undefined) return null;
  const axis = (name) => ({ rc: Number(values[`${name}_rc_rate`]), srate: Number(values[`${name}_srate`]), expo: Number(values[`${name}_expo`]), limit: Number(values[`${name}_rate_limit`]) || 1998 });
  return { index: null, name: "", type: rateTypeWords[values.rates_type] ? values.rates_type : "BETAFLIGHT", quickExpo: false, axes: { roll: axis("roll"), pitch: axis("pitch"), yaw: axis("yaw") } };
}
const sameRates = (a, b) => a && b && a.type === b.type && ["roll", "pitch", "yaw"].every((axis) => ["rc", "srate", "expo"].every((field) => Number(a.axes[axis][field]) === Number(b.axes[axis][field])));

/** A rate profile's three curves, °/s against how far the stick is pushed. */
function rateCurve(profile) {
  const axes = ["roll", "pitch", "yaw"];
  const top = Math.max(200, ...axes.map((axis) => topOf(profile.type, profile.axes[axis], profile.quickExpo)));
  const step = niceStep(top, 5);
  return chart({
    width: 520, height: 210, x: [0, 100], y: [0, Math.ceil(top / step) * step],
    lines: axes.map((axis) => ({ colour: axisColours[axis], points: Array.from({ length: 51 }, (_, i) => [i * 2, Math.min(profile.axes[axis].limit ?? 1998, rateAt(profile.type, profile.axes[axis], i / 50, profile.quickExpo))]) })),
    xTicks: ticksEvery(0, 100, 25, (v) => `${v}%`), yTicks: ticksEvery(0, Math.ceil(top / step) * step, step, (v) => `${v}`),
  });
}

function rateProfileCard(drone, profile, { title, chips = [], note = null }) {
  const id = `rates ${profile.index ?? "log"}`;
  const typeWords = rateTypeWords[profile.type];
  const lines = cliLines(profile, profile.index);
  return h("section.card.garage-card", { "aria-label": title, probe: `garage rate profile ${profile.index ?? "log"}` },
    h("div.garage-tune-head", h("span.garage-tune-name", title), h("span.small.dim", `${typeWords?.title ?? profile.type} rates`), chips),
    note && h("p.small.dim", note),
    rateCurve(profile),
    keyOf(["roll", "pitch", "yaw"].map((axis) => [axisColours[axis], `${axis[0].toUpperCase()}${axis.slice(1)}`])),
    h("div.garage-table-wrap", h("table.garage-table.small",
      h("thead", h("tr", h("th"), settingNames.map((name) => h("th.right", (typeWords?.fields?.[name]?.name ?? name).toUpperCase())), h("th.right", "CENTER"), h("th.right", "FULL STICK"))),
      h("tbody", ["roll", "pitch", "yaw"].map((axis) => h("tr",
        h("td", h("span.rates-dot", { style: { background: axisColours[axis] } }), ` ${axis.toUpperCase()}`),
        settingNames.map((name) => h("td.right", shown(profile.type, name, profile.axes[axis][name]))),
        h("td.right", `${Math.round(centerOf(profile.type, profile.axes[axis], profile.quickExpo))} °/s`),
        h("td.right", `${Math.round(Math.min(profile.axes[axis].limit ?? 1998, topOf(profile.type, profile.axes[axis], profile.quickExpo)))} °/s`)))))),
    h("div.row.tight",
      secondary("Copy for the CLI", () => copyFor(id, [`# ${drone.name}: ${title}`, ...lines, ""].join("\n"), profile.index === null ? cliSay : `${cliSay} Its first line chooses rate profile ${profile.index + 1}, so it goes there whichever profile the drone is on.`), { icon: "copies", probe: `garage rates copy ${profile.index ?? "log"}` }),
      plain("Open in Rates", () => {
        ratesFrom({ type: profile.type, axes: structuredClone(profile.axes) }, `${drone.name}'s ${title}.`);
        openFromSide("rates");
      }, { icon: "curve", probe: `garage rates open ${profile.index ?? "log"}` })),
    copiedNote(id));
}

/** Somewhere to add a Betaflight backup, on a tab that has nothing until there is one. */
function needsBackup(drone, why) {
  const keep = async (how) => {
    kept.copied = null;
    took(await ask(how, drone.id));
  };
  return h("section.card.garage-card.garage-start", { "aria-label": "A Betaflight backup", probe: "garage needs backup" },
    label("FROM ITS BETAFLIGHT BACKUP"),
    h("p.small.dim", why),
    h("ol.font-steps.small",
      h("li", "Plug it in, open Betaflight and connect, and go to the CLI tab."),
      h("li", "Type diff all and press Return."),
      h("li", "Press Save to file and open that file here, or copy everything it printed and paste it here.")),
    kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
    h("div.row.tight",
      primary("Open a saved backup…", () => keep("chooseGarageDiff"), { icon: "folderPlus", probe: "garage open diff" }),
      secondary("Paste a diff all", () => pasteDiff(drone.id), { probe: "garage paste diff" }),
      plain("Open Betaflight", () => openFromSide("betaflight"), { icon: "chip" })));
}

function droneRatesTab(drone, data) {
  if (!data) return h("p.dim", kept.whoop?.problem ?? "Reading…");
  const backup = data.backup;
  const history = tuneHistory(tuneRows(data.rows, data.tunes));
  const flown = ratesOfTune(history.find((tune) => tune.current)?.values);
  const profiles = backup?.rates?.profiles ?? [];
  const defaults = defaultsFor(backup?.rates?.version);
  const untouched = (profile) => (!profile.name || profile.name === "-") && sameRates(profile, defaults);
  const titleOf = (profile) => `Rate profile ${profile.index + 1}${profile.name && profile.name !== "-" ? `, ${profile.name}` : ""}`;
  const shownProfiles = profiles.filter((profile) => !untouched(profile) || profile.index === backup.rates.active);
  const plainOnes = profiles.filter((profile) => !shownProfiles.includes(profile));
  const flownMatch = flown && profiles.find((profile) => sameRates(profile, flown));
  const cards = [];
  if (flown && !flownMatch) {
    cards.push(rateProfileCard(drone, flown, { title: "Flown in its newest log", chips: [h("span.garage-chip.now", "FLYING NOW")], note: backup ? `These aren't any of the rate profiles in its backup of ${shortDate(backup.at)}: keep a new backup to have them all.` : "A log carries the rates it flew on. Add its Betaflight backup to see every rate profile." }));
  }
  for (const profile of shownProfiles) {
    const chips = [
      profile.index === backup.rates.active && h("span.garage-chip", "CHOSEN IN THE BACKUP"),
      flownMatch === profile && h("span.garage-chip.now", "FLOWN IN ITS NEWEST LOG"),
    ].filter(Boolean);
    cards.push(rateProfileCard(drone, profile, { title: titleOf(profile), chips }));
  }
  return [
    backup && h("p.small.dim", { probe: "garage rates from" }, `From its ${backup.words} of ${shortDate(backup.at)}${backup.diff ? "" : ". A dump holds only the rate profile it was on; a diff all holds all four"}.${plainOnes.length ? ` ${listed(plainOnes.map((profile) => `Rate profile ${profile.index + 1}`))} ${plainOnes.length === 1 ? "is" : "are"} as Betaflight sets ${plainOnes.length === 1 ? "it" : "them"}.` : ""}`),
    cards.length ? h("div.garage-rate-cards", cards) : null,
    !backup && needsBackup(drone, flown ? "Its log carries only the rate profile it flew on. A backup has all four, with their names." : "Its rate profiles come from a Betaflight backup, or the one flown from a blackbox log."),
  ];
}

/** One of the fields the pilot types on the Radio and video or Batteries tab. */
function typedField(drone, area, field, ideas = field.ideas ?? []) {
  const key = `${drone.id} ${area} ${field.key}`;
  const list = ideas.length ? `garage-ideas-${area}-${field.key}` : null;
  return h("label.garage-answer.wide",
    h("span.question", field.label),
    h("input.field", {
      type: "text", value: kept.drafts[key] ?? drone[area]?.[field.key] ?? "", placeholder: field.hint ?? "", list, spellcheck: false, key, probe: `garage ${area} ${field.key}`,
      oninput: (event) => { kept.drafts[key] = event.target.value; },
      onchange: async (event) => { delete kept.drafts[key]; took(await ask("setGarageDroneField", drone.id, area, field.key, event.target.value)); },
    }),
    list && h("datalist", { id: list }, ideas.map((idea) => h("option", { value: idea }))));
}

/** Where a mode's range sits on its switch, from 900 to 2100. */
const rangeBar = (low, high) => h("span.garage-range", h("span.garage-range-on", { style: { left: `${((low - 900) / 1200) * 100}%`, width: `${((high - low) / 1200) * 100}%` } }));

function radioTab(drone, data) {
  if (!data) return h("p.dim", kept.whoop?.problem ?? "Reading…");
  const backup = data.backup;
  const facts = backup?.radio ?? [];
  const switches = backup?.switches ?? [];
  return h("div.garage-two",
    h("section.card.garage-card", { "aria-label": "Your setup", probe: "garage radio setup" },
      label("YOUR SETUP"),
      h("p.small.dim", "What it flies with. The model names come from your radio's newest backup, when the Radio backups tool has one."),
      kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
      h("div.garage-parts", radioFields.map((field) => typedField(drone, "radio", field, field.key === "radioModel" ? data.radioModels ?? [] : field.ideas)))),
    h("div.garage-side",
      backup ? [
        h("section.card.garage-card", { "aria-label": "From its Betaflight backup", probe: "garage radio facts" },
          h("div.garage-part-head", label("FROM ITS BETAFLIGHT BACKUP"), h("span.small.dim", `${backup.words}, ${shortDate(backup.at)}`)),
          h("dl.garage-facts", facts.flatMap((fact) => [h("dt", fact.label), h("dd", fact.value)]))),
        h("section.card.garage-card", { "aria-label": "Its switches", probe: "garage switches" },
          label("ITS SWITCHES"),
          switches.length === 0 ? h("p.small.dim", "No modes are on a switch in its backup.")
            : h("div.garage-table-wrap", h("table.garage-table.small.garage-switches",
              h("thead", h("tr", h("th", "MODE"), h("th", "SWITCH"), h("th", "WHERE ON IT"), h("th", ""))),
              h("tbody", switches.map((one) => h("tr",
                h("td", h("strong", one.mode), one.also && h("span.small.dim", ` · ${one.also}`)),
                h("td", one.aux), h("td.dim", one.where), h("td", rangeBar(one.low, one.high))))))),
          h("p.small.dim", "Channel 5 is AUX 1. Low is the switch towards you on most radios; check in Betaflight's Modes tab that each lights up as you flick it.")),
      ] : needsBackup(drone, "Its receiver, its video port and channel, its failsafe and which switch does what come from its Betaflight backup.")));
}

// ---- A drone's batteries, spares and wishlist

function batteriesTab(drone, data, flights) {
  const backup = data?.backup;
  const batteries = app.state.batteries ?? { packs: {} };
  const facts = factsOf(batteries);
  const limits = batteries.limits ?? defaultLimits;
  const flownOn = new Set(flights.map((one) => one.pack).filter(Boolean));
  const mine = new Set(drone.packs ?? []);
  const all = Object.values(batteries.packs ?? {}).filter((pack) => !pack.retired || mine.has(pack.id) || flownOn.has(pack.id))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
  const size = Number(String(drone.battery?.size ?? "").replace(/[^\d]/g, "")) || null;
  // Its own and those flown on it first; then the rest of that size, to tick.
  const its = all.filter((pack) => mine.has(pack.id) || flownOn.has(pack.id));
  const others = all.filter((pack) => !its.includes(pack) && (!size || Number(pack.mah) === size));
  const packRow = (pack) => {
    const verdict = facts[pack.id] ? verdictOf(facts[pack.id], facts, limits) : { word: null };
    const flown = flights.filter((one) => one.pack === pack.id).length;
    return h("label.garage-pack", { probe: `garage pack ${pack.name}` },
      h("input", { type: "checkbox", checked: mine.has(pack.id), onchange: async (event) => took(await ask("setGarageDronePack", drone.id, pack.id, event.target.checked)) }),
      h("strong.num", pack.name),
      h("span.small.dim", [pack.mah && `${pack.mah} mAh`, pack.brand].filter(Boolean).join(" · ")),
      h(`span.verdict${verdict.word ? `.${verdict.word}` : ""}`, verdict.word ? statusWords[verdict.word] : "–"),
      h("span.small.dim", flown ? `${flown} flight${flown === 1 ? "" : "s"} on it` : ""));
  };
  return h("div.garage-two",
    h("section.card.garage-card", { "aria-label": "What it flies", probe: "garage battery setup" },
      label("WHAT IT FLIES"),
      kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
      h("div.garage-parts", batteryFields.map((field) => typedField(drone, "battery", field))),
      h("div.garage-part-row", h("span.question", "Where you buy them"), h("div.garage-part-link", linkCell(drone, { key: "pack" }, drone.links?.pack ?? null)))),
    h("div.garage-side",
      backup && backup.battery.length > 0 && h("section.card.garage-card", { "aria-label": "Betaflight's battery settings", probe: "garage battery facts" },
        h("div.garage-part-head", label("BETAFLIGHT'S BATTERY SETTINGS"), h("span.small.dim", `${backup.words}, ${shortDate(backup.at)}`)),
        h("dl.garage-facts", backup.battery.flatMap((fact) => [h("dt", fact.label), h("dd", fact.value)])),
        size && backup.battery.some((fact) => fact.label.startsWith("Pack size") && fact.value !== `${size} mAh`)
          && h("p.small.accent", `Betaflight counts against a different pack size from the ${size} mAh you fly: set bat_capacity = ${size} in its CLI (save after), so its OSD and alarms go by your packs.`)),
      h("section.card.garage-card", { "aria-label": "Its packs in Batteries", probe: "garage packs" },
        label("ITS PACKS IN BATTERIES"),
        all.length === 0 ? h("p.small.dim", "No packs in Batteries yet. Number your packs there, and tick here the ones this drone flies.")
          : [
            h("p.small.dim", "Tick the packs that are this drone's. Those flown on it in its logs are listed too, with each one's status from Batteries."),
            its.length ? h("div.garage-packs", its.map(packRow)) : h("p.small.dim", "None ticked or flown yet."),
            others.length > 0 && [label(size ? `OTHER ${size} MAH PACKS` : "YOUR OTHER PACKS"), h("div.garage-packs", others.map(packRow))],
          ])));
}

function sparesTab(drone) {
  const spares = drone.spares ?? [];
  const wishlist = drone.wishlist ?? [];
  const partNames = partsOf(drone, null).map((part) => part.value || part.label).filter(Boolean);
  const count = async (item, by) => took(await ask("changeGarageItem", drone.id, "spares", item.id, { count: Math.max(0, item.count + by) }));
  const owed = priced(wishlist);
  return h("div.garage-two",
    h("section.card.garage-card", { "aria-label": "Spares on the shelf", probe: "garage spares" },
      label("SPARES ON THE SHELF"),
      h("p.small.dim", "What you have ready for it. Use one with −, and the count goes down; at none, it's time to buy more."),
      kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
      h("datalist", { id: "garage-part-names" }, [...new Set([...partNames, "Props, a set of 4", "Motor", "Canopy", "Frame", "Battery strap", "Antenna"])].map((name) => h("option", { value: name }))),
      spares.length === 0 ? h("p.small.dim", "No spares listed yet.")
        : h("div.garage-items", spares.map((item) => h(`div.garage-item${item.count === 0 ? ".out" : ""}`, { probe: `garage spare ${item.id}` },
          h("span.garage-item-name", h("strong", item.name), item.count === 0 && h("span.garage-chip.warn", "NONE LEFT")),
          h("span.garage-count",
            plain("−", () => count(item, -1), { class: "quiet", disabled: item.count === 0, probe: `garage spare less ${item.id}`, "aria-label": "One fewer" }),
            h("strong.num", String(item.count)),
            plain("+", () => count(item, 1), { class: "quiet", probe: `garage spare more ${item.id}`, "aria-label": "One more" })),
          h("div.garage-part-link", linkCell(drone, { list: "spares", item: item.id }, item.link)),
          plain("Remove", async () => took(await ask("forgetGarageItem", drone.id, "spares", item.id)), { class: "quiet" })))),
      addForm(drone, "spares", [["name", "Spare", { hint: "Props, a set of 4", list: "garage-part-names", wide: true }], ["count", "How many", { type: "number", value: "1", narrow: true }]], "Add it")),
    h("section.card.garage-card", { "aria-label": "Wishlist", probe: "garage wishlist" },
      h("div.garage-part-head", label("WISHLIST"), owed.priced > 0 && h("span.small", { probe: "garage wishlist total" }, "All of it: ", h("strong", owed.words), owed.missing ? h("span.dim", ` and ${owed.missing} without a price`) : null)),
      h("p.small.dim", "What to buy for it next, with the shop's page: the price and stock are read again each time you open this. Got it puts it on the shelf with the spares."),
      wishlist.length === 0 ? h("p.small.dim", "Nothing on it yet.")
        : h("div.garage-items", wishlist.map((item) => h("div.garage-item", { probe: `garage wish ${item.id}` },
          h("span.garage-item-name", h("strong", item.name), item.count > 1 && h("span.dim", ` × ${item.count}`), item.note && h("span.small.dim", item.note)),
          h("div.garage-part-link", linkCell(drone, { list: "wishlist", item: item.id }, item.link)),
          h("span.row.tight",
            secondary("Got it", async () => took(await ask("gotGarageItem", drone.id, item.id)), { icon: "check", probe: `garage wish got ${item.id}` }),
            plain("Remove", async () => took(await ask("forgetGarageItem", drone.id, "wishlist", item.id)), { class: "quiet" }))))),
      addForm(drone, "wishlist", [
        ["name", "What", { hint: "Gemfan 1210 props", list: "garage-part-names", wide: true }],
        ["count", "How many", { type: "number", value: "1", narrow: true }],
        ["link", "The shop's page", { hint: "https://…", wide: true }],
        ["note", "Note", { hint: "the 1 mm shaft ones" }],
      ], "Add it")));
}

// ---- A whoop's tunes

/** A whoop's flights as its tunes read them: each with its tune's settings. */
const tuneRows = (rows, tunes) => (rows ?? []).map((row) => ({
  at: row.at, index: row.index, tune: Number.isInteger(row.tune) ? tunes[row.tune]?.values ?? null : null, firmware: row.firmware, flyingSeconds: row.flyingSeconds, feel: row.feel,
}));
const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const version = (firmware) => /(\d{1,4}\.\d+\.\d+(?:-[\w.]+)?)/.exec(firmware ?? "")?.[1] ?? null;

/** Text put on the clipboard, with what to do with it and the lines themselves shown. */
async function copyFor(id, text, say) {
  await ask("copyText", text);
  kept.copied = { id, text, say };
  render();
}
function copiedNote(id) {
  if (kept.copied?.id !== id) return null;
  return h("div.garage-copied", { probe: "garage copied" },
    h("p.small", h("strong", "On the clipboard. "), kept.copied.say),
    kept.copied.text && h("pre.rates-cli.garage-cli", kept.copied.text.trimEnd()));
}
const cliSay = "In Betaflight's CLI tab, paste it and press Return. It goes into the PID and rate profiles the whoop is on, and save at the end keeps it and restarts the flight controller.";

/** How a tune answers the sticks, as rows for a table: how it flew, then its rates. */
function feelTable(columns) {
  const rows = feelMeasures.map((measure) => [measure.label, ...columns.map((column) => feelValue(measure.key, column.tune?.feel?.[measure.key]))]);
  for (const axis of ["roll", "pitch", "yaw"]) {
    rows.push([`${axis[0].toUpperCase()}${axis.slice(1)} rate`, ...columns.map((column) => {
      const rate = column.tune ? ratesFelt(column.tune.values)[axis] : null;
      return rate ? `${rate.top} °/s` : "–";
    })]);
  }
  return h("div.garage-table-wrap", h("table.garage-table.small",
    columns.length > 1 && h("thead", h("tr", h("th", ""), columns.map((column) => h("th.right", column.title.toUpperCase())))),
    h("tbody", rows.map(([title, ...values]) => h("tr", h("td", title), values.map((value) => h("td.right.num", value)))))));
}

function whoopTuneTab(whoop, data) {
  if (!data) return h("p.dim", kept.whoop?.problem ?? "Reading…");
  const history = tuneHistory(tuneRows(data.rows, data.tunes));
  const current = history.find((tune) => tune.current) ?? null;
  const feel = garageNow().feel;
  const ownFeel = feel?.whoop === whoop.id ? tuneLike(history, feel.values) : null;
  const theirName = feel && feel.whoop !== whoop.id ? whoopName(feel.whoop) : null;
  const theirs = data.feel ? tuneLike(tuneHistory(tuneRows(data.feel.rows, data.tunes)), feel?.values) : null;
  const setFeelTo = async (values) => took(await ask("setGarageFeel", values ? whoop.id : null, values));

  const tuneRow = (tune) => {
    const isFeel = ownFeel?.id === tune.id;
    const more = Boolean(kept.tuneMore[tune.id]);
    const dates = shortDate(tune.first) === shortDate(tune.last) ? shortDate(tune.first) : `${shortDate(tune.first)} to ${shortDate(tune.last)}`;
    const otherFirmware = current && !tune.current && version(tune.firmware) && version(current.firmware) && version(tune.firmware) !== version(current.firmware);
    const goBack = () => copyFor(`tune ${tune.id}`, cliText(`${whoop.name}: back to ${tune.name}`, linesBetween(current.values, tune.values)),
      `${cliSay}${otherFirmware ? ` ${tune.name} was flown on Betaflight ${version(tune.firmware)} and the whoop runs ${version(current.firmware)} now, so a setting renamed since will say it isn't known.` : ""}`);
    return h("div.garage-tune", { probe: `garage tune ${tune.number}` },
      h("div.garage-tune-head",
        h("span.garage-tune-name", tune.name),
        h("span.small.dim", `${dates} · ${tune.flights} flight${tune.flights === 1 ? "" : "s"} · ${mmss(tune.flyingSeconds)} in the air`),
        tune.current && h("span.garage-chip.now", "FLYING NOW"),
        isFeel && h("span.garage-chip", "THE FEEL TO MATCH")),
      h("p.garage-tune-change", !tune.before ? "The first tune in its logs."
        : tune.change ? `From ${tune.before}: ${tune.change}.` : `From ${tune.before}, on another Betaflight with settings it doesn't share.`),
      tune.back && h("p.small.dim", `Gone back to on ${shortDate(tune.back.at)}, from ${tune.back.from}.`),
      h("p.small.garage-tune-result", dot(tune.result.level), h("span", tune.result.text)),
      more && h("ul.garage-tune-all.small", tune.changes.map((change) => h("li", change.text, change.derived && h("span.dim", ", with its slider")))),
      h("div.row.tight",
        tune.current
          ? primary("Copy for the CLI", () => copyFor(`tune ${tune.id}`, cliText(`${whoop.name}: ${tune.name}, every setting its log carries`, setLines(tune.values)), cliSay), { icon: "copies", probe: `garage tune copy ${tune.number}` })
          : current && secondary("Go back to this one", goBack, { icon: "copies", probe: `garage tune back ${tune.number}` }),
        tune.changes.length > 0 && plain(more ? "Fewer" : `Every change (${tune.changes.length})`, () => { kept.tuneMore[tune.id] = !more; render(); }, { probe: `garage tune more ${tune.number}` }),
        !isFeel && plain("Make this the feel to match", () => setFeelTo(tune.values), { probe: `garage tune feel ${tune.number}` })),
      copiedNote(`tune ${tune.id}`));
  };

  // The feel to match: this whoop's, another's, or none yet.
  let feelCard;
  if (!feel) {
    feelCard = h("section.card.garage-card", { "aria-label": "The feel to match", probe: "garage feel" },
      label("THE FEEL TO MATCH"),
      h("p.small.dim", "Choose the tune your other whoops should answer the sticks like: the race whoop's, usually. Each whoop's Tune tab then sets itself beside it."),
      current ? secondary(`Match ${current.name}`, () => setFeelTo(current.values), { probe: "garage feel set" }) : h("p.small.dim", "Keep a log of this whoop first."));
  } else if (feel.whoop === whoop.id) {
    feelCard = h("section.card.garage-card.garage-feel", { "aria-label": "The feel to match", probe: "garage feel" },
      label(`THE FEEL TO MATCH: ${ownFeel ? ownFeel.name.toUpperCase() : "A TUNE NO LONGER FLOWN"}`),
      h("p.small.dim", ownFeel ? `Your other whoops are tuned until they answer the sticks like this.${ownFeel.feel.flights < 2 ? " Fly it a little more for these to settle." : ""}` : "None of its flights in the Garage are on it any more."),
      ownFeel && feelTable([{ title: ownFeel.name, tune: ownFeel }]),
      plain("Stop matching it", () => setFeelTo(null), { probe: "garage feel clear" }));
  } else {
    const mine = current;
    const against = theirs && mine ? againstFeel(mine, theirs, `${theirName}'s ${theirs.name}`) : null;
    const shown = against?.changes.filter((change) => !change.derived) ?? [];
    feelCard = h("section.card.garage-card.garage-feel", { "aria-label": "The feel to match", probe: "garage feel" },
      label("THE FEEL TO MATCH"),
      h("p.garage-tune-name", theirs ? `${theirName}'s ${theirs.name}` : theirName),
      !theirs ? h("p.small.dim", `None of ${theirName}'s flights in the Garage are on that tune any more.`)
        : !mine ? h("p.small.dim", "Keep a log of this whoop to set it beside it.")
          : [
            feelTable([{ title: theirName, tune: theirs }, { title: "This one", tune: mine }]),
            h("ul.garage-checks", against.advice.map((line) => h("li", h("div.garage-check-title", dot(line.level), line.text)))),
            against.changes.length === 0 ? h("p.small.dim", `Its settings are ${theirName}'s, every one its logs carry.`)
              : h("p.small.dim", `${against.onlyRates ? `Its PIDs, sliders and filters are ${theirName}'s; only the rates differ` : "Its settings that differ"}: ${shown.slice(0, 6).map((change) => change.text).join(", ")}${shown.length > 6 ? `, and ${shown.length - 6} more` : ""}.`),
            h("div.row.tight",
              against.ratesDiffer && secondary(`Copy ${theirName}'s rates`, () => copyFor("feel rates", cliText(`${theirName}'s rates, for ${whoop.name}`, rateLines(theirs.values)), cliSay), { icon: "copies", probe: "garage feel rates" }),
              against.changes.length > 0 && !against.onlyRates && plain("Copy all of its tune", () => copyFor("feel all", cliText(`${theirName}'s ${theirs.name}, for ${whoop.name}`, linesBetween(mine.values, theirs.values)),
                `${cliSay} A whole tune suits a whoop built like ${theirName}: the same frame, motors and props.`), { probe: "garage feel all" })),
            copiedNote("feel rates"), copiedNote("feel all"),
          ],
      plain("Stop matching it", () => setFeelTo(null), { probe: "garage feel clear" }));
  }

  // A full backup: the pilot's diff alls, newest first.
  const backups = [...(data.backups ?? [])].reverse();
  const tuneOfBackup = (backup) => history.find((tune) => tune.signatures.includes(backup.tune) || tune.id === backup.tune) ?? null;
  const agreeing = (backup) => {
    if (backup.missing) return { level: "warn", text: "Its file isn't in your library's Garage folder (Whoop Garage) any more." };
    if (!current) return null;
    const { checked, differ } = diffAgrees(backup.settings, current.values);
    const made = tuneOfBackup(backup);
    if (checked === 0) return { level: "note", text: "It doesn't name any of the tune's settings, so which tune it holds can't be told." };
    if (differ.length === 0) return { level: "good", text: `It holds ${current.name}, the tune it flies now.` };
    return { level: "note", text: `${made && !made.current ? `Made with ${made.name}. ` : ""}${listed(differ.slice(0, 3))}${differ.length > 3 ? ` and ${differ.length - 3} more` : ""} differ${differ.length === 1 ? "s" : ""} from ${current.name}, the tune it flies now: paste a new one to keep it.` };
  };
  const keepDiff = async (how) => {
    kept.copied = null;
    took(await ask(how, whoop.id));
  };
  const backupCard = h("section.card.garage-card", { "aria-label": "A full backup", probe: "garage backups" },
    label("A FULL BACKUP"),
    h("p.small.dim", "Its logs carry the PIDs, rates and filters, but not the modes, ports, OSD or receiver. Keep Betaflight's diff all here for all of it: in the CLI tab, type diff all, press Return, and copy what it prints."),
    h("div.row.tight",
      primary("Paste a diff all", () => pasteDiff(whoop.id), { probe: "garage paste diff" }),
      secondary("Open a saved file…", () => keepDiff("chooseGarageDiff"), { probe: "garage open diff" })),
    kept.whoopProblem && h("p.small.warn", { probe: "garage whoop problem" }, kept.whoopProblem),
    backups.length === 0 ? h("p.small.dim", "None kept yet.")
      : h("div.garage-backups", backups.map((backup) => {
        const agree = agreeing(backup);
        return h("div.garage-backup", { probe: `garage backup ${backup.id}` },
          h("div", h("strong", shortDate(backup.at)), h("span.small.dim", ` · ${backup.version ? `Betaflight ${backup.version}` : "Betaflight"} · ${backup.lines} lines`)),
          agree && h("p.small.garage-tune-result", dot(agree.level), h("span", agree.text)),
          h("div.row.tight",
            plain("Copy", async () => {
              const answer = await ask("copyGarageDiff", whoop.id, backup.id);
              if (answer?.problem) return took(answer);
              kept.copied = { id: `backup ${backup.id}`, text: null, say: "It ends with save. Paste it into the CLI tab of this whoop only: a diff all carries its receiver's binding and its board's own settings." };
              render();
            }, { probe: `garage backup copy ${backup.id}` }),
            plain(`Show in ${fileBrowser}`, () => ask("showGarageDiff", whoop.id, backup.id)),
            plain("Remove", async () => took(await ask("forgetGarageDiff", whoop.id, backup.id)), { class: "quiet", probe: `garage backup forget ${backup.id}` })),
          copiedNote(`backup ${backup.id}`));
      })));

  return h("div.garage-two.garage-tune-page",
    h("section.card.garage-card", { "aria-label": "Its tunes", probe: "garage tunes" },
      h("div.garage-part-head", label("ITS TUNES"), h("span.small.dim", "Each log carries the tune it flew, so a change of tune is noticed by itself.")),
      history.length === 0 ? h("p.small.dim", "None of its logs says its tune. Logs from Betaflight 4.3 and newer do.")
        : h("div.garage-tunes", history.map(tuneRow))),
    h("div.garage-side", feelCard, backupCard));
}

/** A diff all kept for a whoop from the clipboard, or from `text` when the app's checks give it. */
export async function pasteDiff(whoopId, text = null) {
  kept.copied = null;
  return took(await ask("pasteGarageDiff", whoopId, text));
}

/** The flights health counts, as a chart of one figure per motor, with a line at each change. */
function motorChart(health, changes, pick, { y, yTicks, guide = null }) {
  const flights = health.flights.slice(-40);
  const count = flights.length;
  const every = Math.max(1, Math.ceil(count / 7));
  const marks = changes.map((change) => {
    const first = flights.findIndex((row) => row.at >= change.at);
    return { at: first === -1 ? count + 0.5 : first + 0.5, label: change.text.length > 26 ? `${change.text.slice(0, 25)}…` : change.text };
  }).filter((mark) => mark.at > 0.5 && mark.at < count + 0.5);
  return chart({
    width: 720, height: 220, x: [0.5, count + 0.5], y,
    lines: [0, 1, 2, 3].map((k) => ({ colour: motorColours[k], points: flights.map((row, i) => [i + 1, pick(row)?.[k]]) })),
    // A day's date under its first flight; flights on the same day after it go unnamed.
    xTicks: flights.map((row, i) => ({ at: i + 1, label: i === 0 || shortDate(row.at) !== shortDate(flights[i - 1].at) ? shortDate(row.at) : "" })).filter((tick, i) => tick.label || i % every === 0),
    yTicks, guides: guide === null ? [] : [{ at: guide, colour: "var(--faint)" }], marks,
  });
}

function healthTab(whoop, data) {
  if (!data) return h("p.dim", kept.whoop?.problem ?? "Reading…");
  const changes = [...(whoop.changes ?? [])].sort((a, b) => a.at.localeCompare(b.at));
  const health = healthOf(data.rows, changes);
  const { compare } = health;
  const count = health.flights.slice(-40).length;
  const shares = health.flights.flatMap((row) => row.share);
  const low = Math.min(22, Math.floor(Math.min(...shares) - 0.5)), high = Math.max(28, Math.ceil(Math.max(...shares) + 0.5));
  const buzzes = health.flights.flatMap((row) => row.buzz ?? []).filter(Number.isFinite);
  const buzzTop = Math.max(5, Math.ceil(Math.max(0, ...buzzes)));
  const comparing = !compare ? null
    : compare.kind === "lately" ? `The last ${compare.now.length} flights against the ${compare.then.length} before them${compare.change ? `, since “${compare.change.text}”` : ""}.`
      : `The ${compare.now.length} flight${compare.now.length === 1 ? "" : "s"} since “${compare.change.text}” against the ${compare.then.length} before it.`;
  const cell = (values, k, unit = "%") => (values?.[k] != null ? `${values[k].toFixed(1)}${unit}` : "–");
  return [
    h("section.card.garage-card", { "aria-label": "What to check", probe: "garage health checks" },
      label("WHAT TO CHECK"),
      comparing && h("p.small.dim", comparing),
      h("ul.garage-checks", health.checks.map((check) => h("li",
        h("div.garage-check-title", dot(check.level), check.title),
        check.why && h("p.small.dim", check.why),
        check.steps.length > 0 && h("ol.font-steps.small", check.steps.map((step) => h("li", step))))))),
    count >= 2 && h("section.card.garage-card", { "aria-label": "How hard each motor works" },
      label("HOW HARD EACH MOTOR WORKS"),
      h("p.small.dim", "Each motor's share of the work, flight by flight, the oldest on the left: even is 25% each. One that climbs is making up for something; a dashed line is a change you noted."),
      motorChart(health, changes, (row) => row.share, { y: [low, high], yTicks: ticksEvery(low, high, high - low > 12 ? 4 : 2, (v) => `${v}%`), guide: 25 }),
      keyOf([0, 1, 2, 3].map((k) => [motorColours[k], `Motor ${k + 1}, ${corners[k]}`]))),
    count >= 2 && buzzes.length > 0 && h("section.card.garage-card", { "aria-label": "How much each motor buzzes" },
      label("HOW MUCH EACH MOTOR BUZZES"),
      h("p.small.dim", "How much each motor jitters above 100 Hz, as a share of its range. Under 4% is smooth; one rising on its own is its prop or a bearing."),
      motorChart(health, changes, (row) => row.buzz, { y: [0, buzzTop], yTicks: ticksEvery(0, buzzTop, niceStep(buzzTop, 5), (v) => `${v}%`), guide: 4 }),
      keyOf([0, 1, 2, 3].map((k) => [motorColours[k], `Motor ${k + 1}`]))),
    health.nowShare && h("section.card.garage-card", { "aria-label": "Each motor" },
      label("EACH MOTOR"),
      h("div.garage-table-wrap", h("table.garage-table.small",
        h("thead", h("tr", h("th", "MOTOR"), h("th", "WHERE"), compare && h("th.right", "WORK BEFORE"), h("th.right", compare ? "NOW" : "WORK"), compare && h("th.right", "BUZZ BEFORE"), h("th.right", compare ? "NOW" : "BUZZ"))),
        h("tbody", [0, 1, 2, 3].map((k) => h("tr",
          h("td", h("span.garage-key-line", { style: { background: motorColours[k], marginRight: "8px", verticalAlign: "middle" } }), `Motor ${k + 1}`),
          h("td.dim", corners[k]),
          compare && h("td.right", cell(health.thenShare, k)),
          h("td.right", cell(health.nowShare, k)),
          compare && h("td.right", cell(health.thenBuzz, k)),
          h("td.right", cell(health.nowBuzz, k)))))))),
  ];
}

export function whoopPage() {
  const id = app.page.whoop;
  const whoop = garageNow().whoops[id];
  if (!whoop) {
    go({ name: "garage" });
    return garagePage();
  }
  const flights = flightsNewestFirst(garageNow(), { whoop: id });
  // Read again when its flights, its kept backups or the feel to match's whoop change.
  const key = `${flights.map((one) => `${one.id}@${one.keptAt}`).join(",")}|${(whoop.backups ?? []).map((one) => one.id).join(",")}|${garageNow().feel?.whoop ?? ""}`;
  if (kept.whoop?.id !== id || kept.whoop.key !== key) loadWhoop(id, key);
  // Each shop is asked for its price as the page opens.
  if (kept.pricesFor !== id) loadPrices(id);
  const data = kept.whoop?.id === id && kept.whoop.key === key ? kept.whoop.data : null;
  const seconds = flights.reduce((sum, one) => sum + (one.summary?.flyingSeconds ?? 0), 0);
  const packs = new Set(flights.map((one) => one.pack).filter(Boolean));
  const tab = whoopTabs.some(([one]) => one === kept.whoopTab) ? kept.whoopTab : "build";
  const photo = photoOf(id);
  const rename = async () => {
    const answer = await question({ title: "Rename this drone", field: { value: whoop.name }, buttons: [{ title: "Cancel", value: false, kind: "secondary", cancel: true }, { title: "Rename", value: true, default: true }] });
    if (!answer?.value) return;
    const result = await ask("renameGarageWhoop", id, answer.text);
    if (result?.problem) app.notice = result.problem;
    if (result?.garage) app.state.garage = result.garage;
    render();
  };
  const remove = async () => {
    const what = [flights.length && `its ${flights.length} flight${flights.length === 1 ? "" : "s"}`, (whoop.backups ?? []).length && "its Betaflight backups", whoop.photo && "its photo"].filter(Boolean);
    if (!(await confirm({ title: `Take ${whoop.name} out of the Garage?`, message: `Everything kept about it goes${what.length ? `, with ${listed(what)}, to the Trash` : ""}. A log another drone flew in stays.`, yes: "Take it out", destructive: true }))) return;
    const answer = await ask("forgetGarageDrone", id);
    if (answer?.garage) app.state.garage = answer.garage;
    kept.whoop = null;
    go({ name: "garage" });
    render();
  };
  const subtitle = [whoop.radio?.videoSystem, whoop.board, whoop.firmware?.replace(/\s*\(.*$/, "")].filter(Boolean).join(" · ").toUpperCase();
  return h("div.scroll", { "data-scroll": "page" }, h("div.plain-page.garage",
    h("div", secondary("Garage", () => { go({ name: "garage" }); render(); }, { icon: "chevronLeft", probe: "garage back" })),
    h("header.page-head.garage-drone-head",
      photo && h("img.garage-head-photo", { src: photo, alt: "" }),
      h("div.grow", label(subtitle || kindLabel(whoop).toUpperCase()), h("h1.head-title", whoop.name)),
      h("label.garage-answer.inline", h("span.question", "Kind"),
        h("select.field", { probe: "garage kind", onchange: async (event) => took(await ask("setGarageDroneKind", id, event.target.value)) },
          kinds.map((kind) => h("option", { value: kind.key, selected: kindOf(whoop) === kind.key }, kind.label)))),
      secondary("Rename…", rename, { probe: "garage rename" }),
      plain("Take out", remove, { class: "quiet", probe: "garage forget drone" })),
    h("div.rates-types", { role: "tablist" }, whoopTabs.map(([one, title]) => h(`button.choice${tab === one ? ".picked" : ""}`, {
      type: "button", role: "tab", "aria-selected": String(tab === one), probe: `garage whoop tab ${one}`,
      onclick: () => { kept.whoopTab = one; kept.whoopProblem = null; kept.copied = null; kept.linkEdit = null; render(); },
    }, title))),
    ["build", "batteries", "spares"].includes(tab) && pricesBar(whoop),
    tab === "build" ? buildTab(whoop, data, flights)
      : tab === "rates" ? droneRatesTab(whoop, data)
        : tab === "radio" ? radioTab(whoop, data)
          : tab === "batteries" ? batteriesTab(whoop, data, flights)
            : tab === "spares" ? sparesTab(whoop)
              : tab === "tune" ? whoopTuneTab(whoop, data)
                : tab === "health" ? healthTab(whoop, data)
                  : [
                    h("div.garage-tiles",
                      tile("FLIGHTS", String(flights.length)),
                      tile("IN THE AIR", mmss(seconds)),
                      tile("PACKS FLOWN", String(packs.size)),
                      tile("FLIGHT CONTROLLER", whoop.uid ? `…${whoop.uid.slice(-6)}` : "–", "its own number, how its logs are known")),
                    h("section.card.garage-card", { "aria-label": "Flights" }, label("FLIGHTS"),
                      flights.length ? flightRows(flights, { showWhoop: false }) : h("p.dim", "No flights yet. After a heat or a practice, save its blackbox in Betaflight and open the log on the Garage's page.")),
                  ],
  ));
}

/** Opens a drone's page, on one of its tabs when it is named. */
export function openWhoop(id, tab = null) {
  if (tab && whoopTabs.some(([one]) => one === tab)) kept.whoopTab = tab;
  open({ name: "garagewhoop", whoop: id });
  render();
}
