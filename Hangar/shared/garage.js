// The Garage's index: the pilot's drones, the blackbox logs kept, and each flight in them with the
// drone and the pack it was flown on. It lives in the library's hangar.json beside the batteries;
// each log's file and everything worked out from it live in a folder of their own in the library
// (main/garage.js). Nothing here touches a page or a file, so it can be tested by itself. The Garage
// started as the Whoop Garage, so its drones are kept as `whoops`, and a drone with no kind is a whoop.
//
//   whoops   { id, name, kind, uid, craft, board, firmware, added, from }: uid is the flight
//            controller's own number (a log's DeviceUID, a backup's mcu_id), which is how a log or
//            backup is known to be from a drone already in the Garage; from is how it came in ("log",
//            "backup" or "hand"). Each also keeps what the pilot typed and chose:
//              parts {key: text}, links {key: address} (a part's, or "pack" for its batteries'),
//              extras [{ id, name, text, link }] (parts beyond the usual ones),
//              changes [{ id, at, text }], backups [...] (shared/whoop.js),
//              radio {key: text}, battery {key: text}, packs [pack id] (from Batteries),
//              photo { file, at } (in the Garage folder's Photos folder),
//              spares [{ id, name, count, link }], wishlist [{ id, name, count, link, note }]
//   logs     { id, file, size, savedAt, keptAt }: id is the start of the file's SHA-256
//   flights  { id, log, index, powerUp, whoop, pack, what, savedAt, keptAt, firmware, summary }:
//            one arm of a log; pack is the id of the pack in Batteries (its name is the number
//            written on it), or null when not known
//   feel     { whoop, values, at }: the tune the pilot's other whoops are tuned to answer like, by
//            its settings (shared/tune.js), or null

import { kinds, allPartKeys, radioFields, batteryFields } from "./drone.js";

export function garageDefaults(found) {
  const object = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
  const garage = object(found);
  const feel = garage.feel && typeof garage.feel.whoop === "string" && garage.feel.values && typeof garage.feel.values === "object" ? garage.feel : null;
  return { whoops: { ...object(garage.whoops) }, logs: { ...object(garage.logs) }, flights: { ...object(garage.flights) }, feel };
}

/** The drone in the Garage a log's header is from: by its flight controller's number, or else a
 *  drone that has no number yet (added by hand, or from a dump) by its craft name. */
export function matchWhoop(garage, whoop) {
  const byUid = whoop?.uid ? Object.values(garage.whoops).find((one) => one.uid && one.uid === whoop.uid) : null;
  if (byUid) return byUid.id;
  const craft = String(whoop?.craft ?? "").trim().toLowerCase();
  if (!craft) return null;
  const named = Object.values(garage.whoops).filter((one) => !one.uid && [one.craft, one.name].some((name) => String(name ?? "").trim().toLowerCase() === craft));
  return named.length === 1 ? named[0].id : null;
}

/** A name for a drone new to the Garage: its craft name, unless another drone has it. */
export function newWhoopName(garage, whoop, word = "Whoop") {
  const taken = new Set(Object.values(garage.whoops).map((one) => one.name.toLowerCase()));
  const craft = String(whoop?.craft ?? "").trim();
  if (craft && !taken.has(craft.toLowerCase())) return craft;
  for (let n = 1; ; n += 1) if (!taken.has(`${word.toLowerCase()} ${n}`)) return `${word} ${n}`;
}

/** The pack a file's name says, when it has one three-digit number that is the name of one of the
 *  pilot's packs ("practice2-014.BBL" is pack 014). `packs` are `{ id, name }`; gives the
 *  pack's id, or null. */
export function packGuess(fileName, packs) {
  const byName = new Map(packs.filter((pack) => !pack.retired).map((pack) => [String(pack.name).trim(), pack.id]));
  const found = [...String(fileName ?? "").replace(/\.[^.]+$/, "").matchAll(/(?<!\d)(\d{3})(?!\d)/g)].map((m) => m[1]).filter((name) => byName.has(name));
  return new Set(found).size === 1 ? byName.get(found[0]) : null;
}

const flightId = (log, index) => `${log}-${index}`;

/**
 * The Garage with a log kept: `log` is `{ id, file, size, savedAt }`, and `powerUps` each
 * `{ whoop, pack, what, logs }`, where `whoop` is the id of one in the Garage or
 * `{ id, name, uid, craft, board, firmware }` for a new one, and `logs` the arms kept from that
 * power-up, `{ index, firmware, summary }`. Keeping a log again replaces what was kept of it.
 */
export function keepLog(found, { log, powerUps }, now = new Date().toISOString()) {
  const garage = forgetLog(found, log.id);
  garage.logs[log.id] = { id: log.id, file: log.file, size: log.size, savedAt: log.savedAt ?? null, keptAt: now };
  powerUps.forEach((part, number) => {
    let whoop = typeof part.whoop === "string" ? part.whoop : null;
    if (part.whoop && typeof part.whoop === "object") {
      const fresh = part.whoop;
      whoop = fresh.id;
      garage.whoops[whoop] = {
        id: whoop, name: String(fresh.name ?? "").trim() || newWhoopName(garage, fresh), uid: fresh.uid ?? null,
        craft: fresh.craft ?? null, board: fresh.board ?? null, firmware: fresh.firmware ?? null, added: now,
      };
    }
    if (!whoop || !garage.whoops[whoop]) throw new Error("A power-up has no drone.");
    // A drone added by hand or from a dump is known by its flight controller's number from now on.
    if (part.uid && !garage.whoops[whoop].uid) garage.whoops[whoop] = { ...garage.whoops[whoop], uid: part.uid };
    for (const arm of part.logs) {
      const id = flightId(log.id, arm.index);
      garage.flights[id] = {
        id, log: log.id, index: arm.index, powerUp: number, whoop, pack: part.pack || null, what: String(part.what ?? "").trim(),
        savedAt: log.savedAt ?? null, keptAt: now, firmware: arm.firmware ?? null, summary: arm.summary ?? null,
      };
    }
    // The whoop's firmware as its newest log says.
    const firmware = part.logs.at(-1)?.firmware;
    if (firmware) garage.whoops[whoop] = { ...garage.whoops[whoop], firmware };
  });
  return garage;
}

/** The Garage without a log and its flights. */
export function forgetLog(found, logId) {
  const garage = garageDefaults(found);
  delete garage.logs[logId];
  for (const [id, flight] of Object.entries(garage.flights)) if (flight.log === logId) delete garage.flights[id];
  return garage;
}

/** The Garage without one flight; a log with no flight left goes too. `{ garage, logGone }`, with
 *  logGone the log's id when its folder can go. */
export function forgetFlight(found, id) {
  const garage = garageDefaults(found);
  const flight = garage.flights[id];
  if (!flight) return { garage, logGone: null };
  delete garage.flights[id];
  const left = Object.values(garage.flights).some((one) => one.log === flight.log);
  if (!left) delete garage.logs[flight.log];
  return { garage, logGone: left ? null : flight.log };
}

/** A flight's pack, what it was or whoop changed. A change of pack or of what it was goes for the
 *  whole power-up, as one pack flew all of it. */
export function changeFlight(found, id, changes) {
  const garage = garageDefaults(found);
  const flight = garage.flights[id];
  if (!flight) return garage;
  const together = Object.values(garage.flights).filter((one) => one.log === flight.log && one.powerUp === flight.powerUp);
  for (const one of together) {
    const changed = { ...one };
    if ("pack" in changes) changed.pack = changes.pack || null;
    if ("what" in changes) changed.what = String(changes.what ?? "").trim();
    if ("whoop" in changes && garage.whoops[changes.whoop]) changed.whoop = changes.whoop;
    garage.flights[one.id] = changed;
  }
  return garage;
}

/** A drone renamed; a name another drone has is refused. */
export function renameWhoop(found, id, name) {
  const garage = garageDefaults(found);
  const tidy = String(name ?? "").trim().slice(0, 40);
  if (!garage.whoops[id] || !tidy) return { garage, problem: "Give the drone a name." };
  if (Object.values(garage.whoops).some((one) => one.id !== id && one.name.toLowerCase() === tidy.toLowerCase())) return { garage, problem: `Another drone is called ${tidy}.` };
  garage.whoops[id] = { ...garage.whoops[id], name: tidy };
  return { garage, problem: null };
}

/** Flights newest first: by when their log was saved, then the latest arm first. */
export function flightsNewestFirst(garage, { whoop = null, pack = null } = {}) {
  return Object.values(garage.flights)
    .filter((one) => (whoop === null || one.whoop === whoop) && (pack === null || one.pack === pack))
    .sort((a, b) => String(b.savedAt ?? b.keptAt).localeCompare(String(a.savedAt ?? a.keptAt)) || b.index - a.index);
}

/** Each drone with its flights counted, its newest flight, and how long it has flown. */
export function whoopCards(garage) {
  return Object.values(garage.whoops).map((whoop) => {
    const flights = flightsNewestFirst(garage, { whoop: whoop.id });
    const seconds = flights.reduce((sum, one) => sum + (one.summary?.flyingSeconds ?? 0), 0);
    return { ...whoop, flights: flights.length, latest: flights[0] ?? null, flyingSeconds: Math.round(seconds) };
  }).sort((a, b) => String(b.latest?.savedAt ?? b.added).localeCompare(String(a.latest?.savedAt ?? a.added)));
}

// ---- A drone's own things

const tidyText = (value, most) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const newId = (letter) => `${letter}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
/** The Garage with one drone changed by `change(drone)`, which gives the drone as it is to be. */
function changed(found, id, change) {
  const garage = garageDefaults(found);
  if (garage.whoops[id]) garage.whoops[id] = change(garage.whoops[id]);
  return garage;
}

/**
 * The Garage with a drone added: by hand, with a name and kind, or from a Betaflight backup, with
 * what it says (`uid`, `craft`, `board`, `firmware`). `{ garage, id, problem }`; a name another drone
 * has is refused, and a backup from a drone already in the Garage gives that drone's id as `already`.
 */
export function addDrone(found, { name, kind = "whoop", uid = null, craft = null, board = null, firmware = null, from = "hand" } = {}, now = new Date().toISOString()) {
  const garage = garageDefaults(found);
  const known = uid ? Object.values(garage.whoops).find((one) => one.uid === uid) : null;
  if (known) return { garage, id: known.id, already: known.id, problem: null };
  const word = kinds.find((one) => one.key === kind)?.label ?? "Drone";
  const tidy = tidyText(name, 40) || newWhoopName(garage, { craft }, /^\d/.test(word) ? "Drone" : word);
  if (Object.values(garage.whoops).some((one) => one.name.toLowerCase() === tidy.toLowerCase())) return { garage, id: null, problem: `Another drone is called ${tidy}.` };
  let id = uid ? `w-${uid}` : `d-${newId("")}`;
  while (garage.whoops[id]) id = `${id}-${Math.random().toString(36).slice(2, 6)}`;
  garage.whoops[id] = {
    id, name: tidy, kind: kinds.some((one) => one.key === kind) ? kind : "other", uid: uid || null, craft: craft || null, board: board || null,
    firmware: firmware || null, added: now, from,
  };
  return { garage, id, problem: null };
}

export const setKind = (found, id, kind) => changed(found, id, (drone) => ({ ...drone, kind: kinds.some((one) => one.key === kind) ? kind : drone.kind ?? "whoop" }));

/** The typed fields of a drone's Radio and video and Batteries tabs, by area. */
const fieldsOf = { radio: new Set(radioFields.map((field) => field.key)), battery: new Set(batteryFields.map((field) => field.key)) };

/** One of a drone's typed fields on its Radio and video or Batteries tab; empty takes it away. */
export function setField(found, id, area, key, value) {
  if (!fieldsOf[area]?.has(key)) return garageDefaults(found);
  return changed(found, id, (drone) => {
    const kept = { ...(drone[area] ?? {}) };
    const tidy = tidyText(value, 120);
    if (tidy) kept[key] = tidy;
    else delete kept[key];
    return { ...drone, [area]: kept };
  });
}

/** Where to buy one of a drone's parts, or its packs ("pack"); null takes it away. `link` is
 *  checked already (shared/prices.js checkedLink). */
export function setLink(found, id, key, link) {
  if (!allPartKeys.has(key) && key !== "pack") return garageDefaults(found);
  return changed(found, id, (drone) => {
    const links = { ...(drone.links ?? {}) };
    if (link) links[key] = link;
    else delete links[key];
    return { ...drone, links };
  });
}

/** The lists a drone keeps of its own: parts beyond the usual, spares on the shelf, and what to buy. */
const lists = {
  extras: (item) => ({ name: tidyText(item.name, 60), text: tidyText(item.text, 120), link: item.link ?? null }),
  spares: (item) => ({ name: tidyText(item.name, 80), count: Math.max(0, Math.min(999, Math.round(Number(item.count ?? 1)) || 0)), link: item.link ?? null }),
  wishlist: (item) => ({ name: tidyText(item.name, 80), count: Math.max(1, Math.min(999, Math.round(Number(item.count ?? 1)) || 1)), link: item.link ?? null, note: tidyText(item.note, 120) }),
};

/** The Garage with an item added to one of a drone's lists. `{ garage, problem }`. */
export function addItem(found, id, list, item) {
  const garage = garageDefaults(found);
  if (!lists[list] || !garage.whoops[id]) return { garage, problem: "That drone isn't in the Garage any more." };
  const tidy = lists[list]({ ...item });
  if (!tidy.name) return { garage, problem: list === "extras" ? "Say what the part is." : "Say what it is." };
  const drone = garage.whoops[id];
  garage.whoops[id] = { ...drone, [list]: [...(drone[list] ?? []), { id: newId(list[0]), ...tidy }] };
  return { garage, problem: null };
}

/** One item on a drone's list changed: its name, text, count, link or note. */
export function changeItem(found, id, list, itemId, changes) {
  if (!lists[list]) return garageDefaults(found);
  return changed(found, id, (drone) => ({
    ...drone,
    [list]: (drone[list] ?? []).map((item) => {
      if (item.id !== itemId) return item;
      const next = lists[list]({ ...item, ...changes });
      return { ...item, ...next, name: next.name || item.name };
    }),
  }));
}

export const forgetItem = (found, id, list, itemId) => (lists[list] ? changed(found, id, (drone) => ({ ...drone, [list]: (drone[list] ?? []).filter((item) => item.id !== itemId) })) : garageDefaults(found));

/** Something on a drone's wishlist bought: it goes on the shelf with the spares, added to one of the
 *  same name if there is one. */
export function gotIt(found, id, itemId) {
  return changed(found, id, (drone) => {
    const item = (drone.wishlist ?? []).find((one) => one.id === itemId);
    if (!item) return drone;
    const spares = [...(drone.spares ?? [])];
    const same = spares.findIndex((one) => one.name.toLowerCase() === item.name.toLowerCase());
    if (same >= 0) spares[same] = { ...spares[same], count: spares[same].count + (item.count ?? 1), link: spares[same].link ?? item.link ?? null };
    else spares.push({ id: newId("s"), name: item.name, count: item.count ?? 1, link: item.link ?? null });
    return { ...drone, spares, wishlist: drone.wishlist.filter((one) => one.id !== itemId) };
  });
}

/** One of the pilot's packs in Batteries said to be one of a drone's own, or not. */
export function setPack(found, id, packId, mine) {
  return changed(found, id, (drone) => {
    const packs = new Set(drone.packs ?? []);
    if (mine) packs.add(packId);
    else packs.delete(packId);
    return { ...drone, packs: [...packs] };
  });
}

/** A drone's photo: the file's name in the Garage folder's Photos folder, or none. */
export const setPhoto = (found, id, file, at = new Date().toISOString()) => changed(found, id, (drone) => {
  const next = { ...drone };
  if (file) next.photo = { file, at };
  else delete next.photo;
  return next;
});

/** The Garage without a drone and its flights; gives the logs left with no flight, whose folders can
 *  go, and the drone as it was, for its backups and photo. */
export function forgetDrone(found, id) {
  const garage = garageDefaults(found);
  const drone = garage.whoops[id] ?? null;
  if (!drone) return { garage, logsGone: [], drone: null };
  delete garage.whoops[id];
  const touched = new Set();
  for (const [flightId, flight] of Object.entries(garage.flights)) {
    if (flight.whoop !== id) continue;
    touched.add(flight.log);
    delete garage.flights[flightId];
  }
  const logsGone = [...touched].filter((log) => !Object.values(garage.flights).some((flight) => flight.log === log));
  for (const log of logsGone) delete garage.logs[log];
  if (garage.feel?.whoop === id) garage.feel = null;
  return { garage, logsGone, drone };
}

/** Every shop link a drone has, each once: its parts', its other parts', its packs', its spares' and
 *  its wishlist's. */
export function linksOf(drone) {
  const out = [
    ...Object.values(drone?.links ?? {}),
    ...[drone?.extras, drone?.spares, drone?.wishlist].flatMap((list) => (list ?? []).map((item) => item.link)),
  ].filter(Boolean);
  return [...new Set(out)];
}
