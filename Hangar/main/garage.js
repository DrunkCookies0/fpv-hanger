// The Garage's files: a blackbox log the pilot opens is read and worked out in a worker, shown on
// the page power-up by power-up, and kept once the pilot says which drone and pack each was. Kept,
// the log is copied into the library's Garage folder (called Whoop Garage, as it started), in a
// folder of its own named for the start of its SHA-256, with what was worked out from each flight
// kept in it (analysis.json). The index of drones, logs and flights is in hangar.json
// (shared/garage.js). A drone's Betaflight backups (diff all or dump) are text files in the Garage
// folder's Backups folder, one folder to a drone, and its photo is in its Photos folder.

import { app, clipboard, dialog, nativeImage, shell } from "electron";
import { Worker } from "node:worker_threads";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { keepLog, matchWhoop, newWhoopName, packGuess, forgetFlight, changeFlight, renameWhoop, flightsNewestFirst,
  addDrone, setKind, setField, setLink, addItem, changeItem, forgetItem, gotIt, setPack, setPhoto, forgetDrone } from "../shared/garage.js";
import { readBackup, looksLikeBackup, partsFromBackup, radioFacts, switchesOf, batteryFacts, backupWords } from "../shared/drone.js";
import { readRates } from "../shared/rates.js";
import { checkedLink } from "../shared/prices.js";
import { backupsFolder as radioBackupsFolder } from "./radio.js";
import { healthRow, setPart, noteChange, forgetChange, changeTime, setFeel, keepBackup, forgetBackup } from "../shared/whoop.js";
import { summaryOf, shortFlight, showsTrouble } from "../shared/flight.js";
import { readHeaders } from "../shared/blackbox.js";
import { tuneOf, feelRow, signatureOf, readDiffAll } from "../shared/tune.js";

/** A line of throttle across an arm, for the small picture beside it: about 60 points. */
function sparkOf(flight) {
  const values = flight?.series?.throttle ?? [];
  if (values.length === 0) return [];
  const per = Math.max(1, Math.ceil(values.length / 60));
  const out = [];
  for (let i = 0; i < values.length; i += per) out.push(Math.max(...values.slice(i, i + per).map((v) => v ?? 0)));
  return out;
}

/**
 * The pages ask for `chooseBlackbox`, `readBlackbox`, `keepBlackbox`, `garageFlight`,
 * `changeGarageFlight`, `forgetGarageFlight`, `renameGarageWhoop`, `showGarageLog`, and for one
 * whoop `garageWhoop`, `setGarageWhoopPart`, `noteGarageWhoopChange`, `forgetGarageWhoopChange`,
 * `setGarageFeel`, `pasteGarageDiff`, `chooseGarageDiff`, `copyGarageDiff`, `showGarageDiff` and
 * `forgetGarageDiff`.
 */
export function makeGarage({ library, window, tell }) {
  /** Logs read and not yet kept, by their id: the file, and everything worked out from it. */
  const readings = new Map();
  /** The last log's analysis read back from the library, by its id. */
  let opened = null;
  /** What health needs of each kept log's flights, by the log's id: read once, as a log's analysis
   *  doesn't change once it is kept (keeping it again gives it a new keptAt). */
  const healthRows = new Map();

  const folderOf = (logId) => join(library.garageFolder, logId);
  const backupsOf = (whoopId) => join(library.garageFolder, "Backups", whoopId);
  /** What each kept diff all says, by its file and size, as it doesn't change once kept. */
  const diffs = new Map();

  const analyse = (path) => new Promise((done) => {
    const worker = new Worker(new URL("./garageworker.js", import.meta.url), { workerData: { path } });
    worker.once("message", (answer) => {
      done(answer);
      worker.terminate();
    });
    worker.once("error", (error) => done({ problem: `It couldn't be read: ${error.message}` }));
  });

  const analysisOf = (logId) => {
    if (opened?.id === logId) return opened.analysis;
    try {
      const analysis = JSON.parse(readFileSync(join(folderOf(logId), "analysis.json"), "utf8"));
      opened = { id: logId, analysis };
      return analysis;
    } catch {
      return null;
    }
  };

  /**
   * A whoop's flights as its page reads them, newest first, from each kept log's analysis (read once
   * per log). A log kept before tunes were read has its headers read from its file, once.
   * Each distinct tune goes into `tunes`, and a row names it by its place there.
   */
  const whoopRows = (garage, id, tunes) => {
    const flights = flightsNewestFirst(garage, { whoop: id });
    const rows = [];
    let facts = null;
    for (const flight of flights) {
      const log = garage.logs[flight.log];
      const key = `${flight.log} ${log?.keptAt ?? ""}`;
      if (!healthRows.has(key)) healthRows.set(key, readRows(flight.log, log));
      const found = healthRows.get(key).get(flight.index);
      if (!found) continue;
      facts ??= found.facts;
      if (!found.flight) continue;
      let tune = null;
      if (found.tune) {
        const mark = signatureOf(found.tune);
        tune = tunes.findIndex((one) => one.mark === mark);
        if (tune === -1) tune = tunes.push({ mark, values: found.tune }) - 1;
      }
      rows.push({ ...found.flight, id: flight.id, log: flight.log, at: flight.savedAt ?? flight.keptAt, what: flight.what, pack: flight.pack, tune, firmware: found.facts?.firmware ?? null, feel: found.feel });
    }
    return { rows, facts };
  };

  /** One kept log's flights as a whoop's page reads them, by their index in the log. */
  const readRows = (logId, log) => {
    const analysis = analysisOf(logId);
    const logs = analysis?.logs ?? [];
    let headers = null;
    if (logs.some((one) => one.facts && !one.facts.tune) && log?.file) {
      try {
        headers = new Map(readHeaders(new Uint8Array(readFileSync(join(folderOf(logId), log.file)))).map((one) => [one.index, one.hdr]));
      } catch {
        headers = null;
      }
    }
    return new Map(logs.map((one) => {
      const tune = one.facts?.tune ?? (headers?.has(one.index) ? tuneOf(headers.get(one.index)) : null);
      return [one.index, {
        flight: one.flight ? healthRow({ id: "", index: one.index }, one.flight) : null,
        facts: one.facts ? { ...one.facts, tune } : null, tune, feel: feelRow(one.flight),
      }];
    }));
  };

  /** What a kept backup says, read from its file once: the settings its tune is checked against,
   *  and everything else the drone's tabs show. Nothing when the file has gone. */
  const readKept = (whoopId, backup) => {
    const file = join(backupsOf(whoopId), backup.file);
    try {
      const size = statSync(file).size;
      const key = `${file} ${size}`;
      if (!diffs.has(key)) {
        const text = readFileSync(file, "utf8");
        diffs.set(key, { diff: readDiffAll(text), full: readBackup(text), rates: readRates(text) });
      }
      return { ...diffs.get(key), missing: false };
    } catch {
      return { diff: { settings: {} }, full: null, rates: null, missing: true };
    }
  };
  const diffOf = (whoopId, backup) => {
    const read = readKept(whoopId, backup);
    return { settings: read.diff.settings ?? {}, missing: read.missing };
  };

  /** What a drone's newest backup says, for its Build, Rates, Radio and video and Batteries tabs. */
  const newestBackup = (whoopId) => {
    const backups = library.garage.whoops[whoopId]?.backups ?? [];
    for (const backup of [...backups].reverse()) {
      const read = readKept(whoopId, backup);
      if (read.missing || !read.full || read.full.problem) continue;
      return {
        id: backup.id, at: backup.at, words: backupWords(read.full), version: read.full.version, diff: read.full.diff,
        parts: partsFromBackup(read.full), radio: radioFacts(read.full), switches: switchesOf(read.full), battery: batteryFacts(read.full),
        rates: read.rates, chosenRate: read.full.chosen?.rate ?? null,
      };
    }
    return null;
  };

  /** A backup kept for a drone, from text pasted or a file. A backup from another drone's flight
   *  controller is refused; a drone with no number yet takes this one's. */
  const keepDiff = (whoopId, text, from = "pasted") => {
    const whoop = library.garage.whoops[whoopId];
    if (!whoop) return { problem: "That drone isn't in the Garage any more." };
    const read = readDiffAll(text);
    if (read.problem) return { problem: read.problem };
    const full = readBackup(text);
    const other = full.mcuId && Object.values(library.garage.whoops).find((one) => one.id !== whoopId && one.uid === full.mcuId);
    if (other) return { problem: `That backup is from ${other.name}'s flight controller, not ${whoop.name}'s.` };
    if (full.mcuId && whoop.uid && whoop.uid !== full.mcuId) return { problem: `That backup is from another flight controller, not ${whoop.name}'s. A new board? Add it as a drone of its own.` };
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stem = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}.${pad(now.getMinutes())} ${full.diff ? "diff all" : "dump"}`;
    let file = `${stem}.txt`;
    for (let n = 2; existsSync(join(backupsOf(whoopId), file)); n += 1) file = `${stem} ${n}.txt`;
    try {
      mkdirSync(backupsOf(whoopId), { recursive: true });
      writeFileSync(join(backupsOf(whoopId), file), String(text).replace(/\r\n/g, "\n"));
    } catch (error) {
      return { problem: `It couldn't be put in your library: ${error.message}` };
    }
    // The tune it flies now, for saying which tune a backup was made with.
    const tunes = [];
    const newest = whoopRows(library.garage, whoopId, tunes).rows.find((row) => row.tune !== null);
    let garage = keepBackup(library.garage, whoopId, {
      id: `b${now.getTime().toString(36)}`, at: now.toISOString(), file, from, version: read.version, craft: full.craft ?? read.craft, lines: read.lines,
      kind: full.diff ? "diff" : "dump", tune: newest ? signatureOf(tunes[newest.tune].values) : null,
    });
    const facts = {};
    if (full.mcuId && !whoop.uid) facts.uid = full.mcuId;
    if (full.craft && !whoop.craft) facts.craft = full.craft;
    if (Object.keys(facts).length) garage = { ...garage, whoops: { ...garage.whoops, [whoopId]: { ...garage.whoops[whoopId], ...facts } } };
    library.keepGarage(garage);
    tell("changed");
    return { garage: library.garage };
  };

  const photosFolder = () => join(library.garageFolder, "Photos");
  const photoUrl = (drone) => {
    const file = drone?.photo?.file && join(photosFolder(), drone.photo.file);
    if (!file || !existsSync(file)) return null;
    return `${pathToFileURL(file).href}?${Math.round(statSync(file).mtimeMs)}`;
  };

  /** A picture made the drone's photo: no wider or taller than 1600 pixels, as a JPEG, so a phone's
   *  photo doesn't fill the library in Google Drive. */
  const keepPhoto = async (id, path) => {
    const drone = library.garage.whoops[id];
    if (!drone) return { problem: "That drone isn't in the Garage any more." };
    let picture = nativeImage.createFromPath(String(path ?? ""));
    if (picture.isEmpty()) return { problem: "That picture couldn't be read. A JPEG, PNG or HEIC from a phone or camera works." };
    const { width, height } = picture.getSize();
    const scale = Math.min(1, 1600 / Math.max(width, height));
    if (scale < 1) picture = picture.resize({ width: Math.round(width * scale), height: Math.round(height * scale), quality: "best" });
    const file = `${id}-${Date.now().toString(36)}.jpg`;
    try {
      mkdirSync(photosFolder(), { recursive: true });
      writeFileSync(join(photosFolder(), file), picture.toJPEG(85));
    } catch (error) {
      return { problem: `It couldn't be put in your library: ${error.message}` };
    }
    const old = drone.photo?.file && join(photosFolder(), drone.photo.file);
    library.keepGarage(setPhoto(library.garage, id, file));
    if (old && existsSync(old)) await library.trash(old).catch(() => {});
    tell("changed");
    return { garage: library.garage };
  };

  /** The names of the models on the pilot's radio, from its newest backup on this computer (the
   *  Radio backups tool's), for the Radio and video tab to offer. */
  const radioModels = () => {
    try {
      const root = radioBackupsFolder();
      const folders = readdirSync(root, { withFileTypes: true }).filter((one) => one.isDirectory() && !one.name.includes("(not finished)"))
        .map((one) => join(root, one.name, "MODELS")).filter((one) => existsSync(one))
        .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
      for (const folder of folders) {
        const labels = join(folder, "labels.yml");
        let names = [];
        if (existsSync(labels)) names = [...readFileSync(labels, "utf8").matchAll(/^\s+name:\s*"?(.*?)"?\s*$/gm)].map((m) => m[1]);
        else {
          names = readdirSync(folder).filter((name) => /^model\d+\.yml$/i.test(name))
            .map((name) => /^\s*name:\s*"?(.*?)"?\s*$/m.exec(readFileSync(join(folder, name), "utf8").split(/\n\S/)[0] ?? "")?.[1]).filter(Boolean);
        }
        names = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
        if (names.length) return names;
      }
    } catch {
      // No radio backups on this computer.
    }
    return [];
  };

  /** Whether a file is a Betaflight backup or a blackbox log, from its first few kilobytes. */
  const kindOfFile = (path) => {
    try {
      const handle = openSync(path, "r");
      const start = Buffer.alloc(8192);
      const size = readSync(handle, start, 0, start.length, 0);
      closeSync(handle);
      return looksLikeBackup(start.subarray(0, size).toString("latin1")) ? "backup" : "log";
    } catch {
      return null;
    }
  };

  /** A backup's text from a file the pilot chose or dropped, or a problem. */
  const backupText = (path) => {
    try {
      if (statSync(path).size > 2 * 1024 * 1024) return { problem: "That file is far bigger than a Betaflight backup." };
      return { text: readFileSync(path, "utf8") };
    } catch (error) {
      return { problem: `It couldn't be read: ${error.message}` };
    }
  };

  const done = (garage) => {
    library.keepGarage(garage);
    tell("changed");
    return { garage: library.garage };
  };

  return {
    /** The pilot picks a log; it starts in Downloads, where Betaflight's app saves one. */
    async chooseBlackbox() {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Open a blackbox log",
        message: "Choose a log Betaflight saved: Blackbox tab, Save flash to file.",
        buttonLabel: "Open",
        defaultPath: app.getPath("downloads"),
        properties: ["openFile"],
        filters: [{ name: "Blackbox logs", extensions: ["bbl", "bfl", "BBL", "BFL", "txt"] }, { name: "All files", extensions: ["*"] }],
      });
      return picked.canceled ? null : picked.filePaths[0];
    },

    /**
     * Reads a log and says what is in it, for the page that asks which whoop and pack: each
     * power-up, with the whoop it seems to be and the pack the file's name suggests, and its arms.
     */
    async readBlackbox(path) {
      if (typeof path !== "string" || !existsSync(path)) return { problem: "That file isn't there." };
      const started = Date.now();
      const answer = await analyse(path);
      if (answer.problem) return { problem: answer.problem };
      const name = basename(path);
      readings.set(answer.id, { path, name, ...answer });
      const garage = library.garage;
      const packs = Object.values(library.batteries.packs ?? {});
      const parts = answer.reading.powerUps.map((indexes) => answer.reading.logs.filter((log) => indexes.includes(log.index)));
      const guess = parts.length === 1 ? packGuess(name, packs) : null;
      return {
        id: answer.id, name, size: answer.size, savedAt: answer.savedAt, seconds: Math.round((Date.now() - started) / 100) / 10,
        already: Boolean(garage.logs[answer.id]),
        powerUps: parts.map((logs) => {
          const whoop = logs.find((log) => log.whoop?.uid || log.whoop?.craft)?.whoop ?? logs[0].whoop;
          const flown = logs.filter((log) => log.flight && !log.flight.tooShort && !log.flight.missing);
          return {
            whoop, match: matchWhoop(garage, whoop), suggestedName: newWhoopName(garage, whoop), pack: guess,
            startVolts: flown[0]?.flight.battery?.beforeArm ?? null,
            flyingSeconds: Math.round(flown.reduce((sum, log) => sum + (log.flight.flyingSeconds ?? 0), 0)),
            firmware: logs.at(-1)?.facts?.firmware ?? null,
            arms: logs.map((log) => {
              const summary = log.flight ? summaryOf(log.flight) : null;
              const usable = Boolean(log.flight) && !log.flight.tooShort && !log.flight.missing;
              return {
                index: log.index, frames: log.frames, usable, summary, spark: sparkOf(log.flight),
                // A short arm is left out, unless a motor didn't spin or it wouldn't take off.
                keep: usable && ((log.flight.flyingSeconds ?? 0) >= shortFlight || showsTrouble(log.flight)),
              };
            }),
          };
        }),
      };
    },

    /**
     * Keeps a log read just now, with the pilot's answers for each power-up: `{ whoop, name, pack,
     * what, keep }`, where `whoop` is the id of one in the Garage or "new" (named `name`), and
     * `keep` the arms to keep.
     */
    keepBlackbox(id, answers) {
      const held = readings.get(id);
      if (!held) return { problem: "Open the log again: it was read too long ago." };
      if (!Array.isArray(answers) || answers.length !== held.reading.powerUps.length) return { problem: "Say which drone each power-up was." };
      const byIndex = new Map(held.reading.logs.map((log) => [log.index, log]));
      const powerUps = [];
      held.reading.powerUps.forEach((indexes, number) => {
        const said = answers[number] ?? {};
        const keep = (said.keep ?? []).filter((index) => indexes.includes(index) && byIndex.get(index)?.flight && !byIndex.get(index).flight.tooShort);
        if (keep.length === 0) return;
        const first = byIndex.get(indexes.find((index) => byIndex.get(index)?.whoop?.uid) ?? indexes[0]);
        let whoop = said.whoop && said.whoop !== "new" ? said.whoop : null;
        if (!whoop) {
          // A whoop new to the Garage goes by its flight controller's number, made unique if a whoop
          // in the Garage has it already and the pilot said this is another.
          let fresh = `w-${first.whoop.uid ?? randomUUID().slice(0, 8)}`;
          if (library.garage.whoops[fresh] || powerUps.some((part) => part.whoop?.id === fresh && part.whoop.name !== said.name)) fresh = `${fresh}-${randomUUID().slice(0, 4)}`;
          whoop = { ...first.whoop, id: fresh, name: said.name };
        }
        powerUps.push({
          whoop, uid: first.whoop?.uid ?? null, pack: said.pack || null, what: said.what ?? "",
          logs: keep.map((index) => ({ index, firmware: byIndex.get(index).facts?.firmware ?? null, summary: summaryOf(byIndex.get(index).flight) })),
        });
      });
      if (powerUps.length === 0) return { problem: "Tick at least one flight to keep." };
      let garage;
      try {
        garage = keepLog(library.garage, { log: { id, file: held.name, size: held.size, savedAt: held.savedAt }, powerUps });
      } catch (error) {
        return { problem: error.message };
      }
      try {
        const folder = folderOf(id);
        mkdirSync(folder, { recursive: true });
        if (!existsSync(join(folder, held.name))) copyFileSync(held.path, join(folder, held.name));
        const kept = new Set(powerUps.flatMap((part) => part.logs.map((log) => log.index)));
        writeFileSync(join(folder, "analysis.json"), JSON.stringify({ file: held.name, logs: held.reading.logs.filter((log) => kept.has(log.index)), powerUps: held.reading.powerUps }));
      } catch (error) {
        return { problem: `The log couldn't be put in your library: ${error.message}` };
      }
      if (opened?.id === id) opened = null;
      library.keepGarage(garage);
      readings.delete(id);
      tell("changed");
      return { garage: library.garage, flights: powerUps.flatMap((part) => part.logs.map((log) => `${id}-${log.index}`)) };
    },

    /** One kept flight: everything worked out from it, the header facts, and the whoop it came from. */
    garageFlight(flightId) {
      const flight = library.garage.flights[flightId];
      if (!flight) return { problem: "That flight isn't in the Garage any more." };
      const analysis = analysisOf(flight.log);
      const log = analysis?.logs.find((one) => one.index === flight.index);
      if (!log) return { problem: "That flight's log isn't in your library's Garage folder (Whoop Garage) any more." };
      // A log kept before tunes were read has its tune read from its header now.
      const key = `${flight.log} ${library.garage.logs[flight.log]?.keptAt ?? ""}`;
      if (!healthRows.has(key)) healthRows.set(key, readRows(flight.log, library.garage.logs[flight.log]));
      return { flight: log.flight, facts: healthRows.get(key).get(flight.index)?.facts ?? log.facts, whoop: log.whoop };
    },

    /** A flight's pack, what it was, or whoop, changed; for its whole power-up. */
    changeGarageFlight(flightId, changes) {
      library.keepGarage(changeFlight(library.garage, flightId, changes ?? {}));
      tell("changed");
      return { garage: library.garage };
    },

    /** A flight taken out of the Garage. Its log goes to the Trash once none of its flights is left. */
    async forgetGarageFlight(flightId) {
      const { garage, logGone } = forgetFlight(library.garage, flightId);
      library.keepGarage(garage);
      if (logGone && existsSync(folderOf(logGone))) await library.trash(folderOf(logGone)).catch(() => {});
      if (opened?.id === logGone) opened = null;
      tell("changed");
      return { garage: library.garage };
    },

    /**
     * What a whoop's page needs beyond the Garage's index: each of its flights as health and its
     * tunes read them, each distinct tune once (a row names its tune by its place in `tunes`), the
     * header facts of its newest flight for the parts its log fills in, what each of its kept
     * diff alls says, and the feel to match's whoop's flights when it is another whoop.
     */
    garageWhoop(id) {
      const garage = library.garage;
      if (!garage.whoops[id]) return { problem: "That drone isn't in the Garage any more." };
      const tunes = [];
      const { rows, facts } = whoopRows(garage, id, tunes);
      const backups = (garage.whoops[id].backups ?? []).map((backup) => ({ ...backup, ...diffOf(id, backup) }));
      const feelWhoop = garage.feel?.whoop;
      const feel = feelWhoop && feelWhoop !== id && garage.whoops[feelWhoop] ? { whoop: feelWhoop, rows: whoopRows(garage, feelWhoop, tunes).rows } : null;
      const newest = flightsNewestFirst(garage, { whoop: id })[0];
      return { rows, facts, tunes, backups, feel, backup: newestBackup(id), logAt: newest ? newest.savedAt ?? newest.keptAt : null, radioModels: radioModels() };
    },

    /** Each drone's photo as an address its page can show, by the drone's id. */
    garagePhotos() {
      return Object.fromEntries(Object.values(library.garage.whoops).map((drone) => [drone.id, photoUrl(drone)]).filter(([, url]) => url));
    },

    /** Whether a file dropped on the Garage is a Betaflight backup or a blackbox log. */
    garageFileKind(path) {
      return typeof path === "string" && existsSync(path) ? kindOfFile(path) : null;
    },

    /** The pilot picks a Betaflight backup: what Save to file in the CLI tab saved, or a dump. */
    async chooseGarageBackup() {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Open a Betaflight backup", message: "Choose what Betaflight's CLI tab saved (diff all or dump).", buttonLabel: "Open",
        defaultPath: app.getPath("downloads"), properties: ["openFile"],
        filters: [{ name: "Text", extensions: ["txt"] }, { name: "All files", extensions: ["*"] }],
      });
      return picked.canceled ? null : picked.filePaths[0];
    },

    /** What a backup file says, before a drone is added from it: its craft name and board. */
    readGarageBackup(path) {
      const got = backupText(path);
      if (got.problem) return got;
      const read = readBackup(got.text);
      if (read.problem) return read;
      const already = read.mcuId ? Object.values(library.garage.whoops).find((one) => one.uid === read.mcuId) : null;
      return { path, name: basename(path), craft: read.craft, board: read.board, version: read.version, words: backupWords(read), already: already ? { id: already.id, name: already.name } : null };
    },

    /**
     * A drone added to the Garage: `{ name, kind }`, and a backup to add it from (`path`, or `text`
     * from the app's own checks). A backup from a drone already in the Garage is kept with that one.
     */
    addGarageDrone({ name = "", kind = "whoop", path = null, text = null } = {}) {
      let full = null, given = null;
      if (path || text) {
        const got = text !== null ? { text: String(text) } : backupText(path);
        if (got.problem) return got;
        full = readBackup(got.text);
        if (full.problem) return { problem: full.problem };
        given = got.text;
      }
      const { garage, id, already, problem } = addDrone(library.garage, {
        name, kind, uid: full?.mcuId ?? null, craft: full?.craft ?? null, board: full?.board ?? null,
        firmware: full?.version ? `Betaflight ${full.version}` : null, from: full ? "backup" : "hand",
      });
      if (problem) return { problem };
      if (!already) library.keepGarage(garage);
      if (given) {
        const kept = keepDiff(id, given, path ? basename(path) : "pasted");
        if (kept.problem) return kept;
      }
      tell("changed");
      return { garage: library.garage, id, already: already ? library.garage.whoops[already]?.name ?? null : null };
    },

    /** A drone and all of it taken out of the Garage: its flights, their logs once no other drone's
     *  flight is in them, its backups and its photo go to the Trash. */
    async forgetGarageDrone(id) {
      const { garage, logsGone, drone } = forgetDrone(library.garage, id);
      if (!drone) return { garage: library.garage };
      library.keepGarage(garage);
      for (const log of logsGone) if (existsSync(folderOf(log))) await library.trash(folderOf(log)).catch(() => {});
      if (existsSync(backupsOf(id))) await library.trash(backupsOf(id)).catch(() => {});
      const photo = drone.photo?.file && join(photosFolder(), drone.photo.file);
      if (photo && existsSync(photo)) await library.trash(photo).catch(() => {});
      if (opened && logsGone.includes(opened.id)) opened = null;
      tell("changed");
      return { garage: library.garage };
    },

    setGarageDroneKind(id, kind) {
      return done(setKind(library.garage, id, kind));
    },

    /** One of the fields on a drone's Radio and video or Batteries tab. */
    setGarageDroneField(id, area, key, value) {
      return done(setField(library.garage, id, area, key, value));
    },

    /** Where to buy a drone's part (or its packs: "pack"), as the pilot pasted it; empty takes it away. */
    setGaragePartLink(id, key, text) {
      const { url, problem } = checkedLink(text);
      if (problem) return { problem };
      return done(setLink(library.garage, id, key, url));
    },

    /** Something added to a drone's other parts, spares or wishlist, its link checked first. */
    addGarageItem(id, list, item = {}) {
      const { url, problem: wrong } = checkedLink(item.link);
      if (wrong) return { problem: wrong };
      const { garage, problem } = addItem(library.garage, id, list, { ...item, link: url });
      if (problem) return { problem };
      return done(garage);
    },

    changeGarageItem(id, list, itemId, changes = {}) {
      const next = { ...changes };
      if ("link" in next) {
        const { url, problem } = checkedLink(next.link);
        if (problem) return { problem };
        next.link = url;
      }
      return done(changeItem(library.garage, id, list, itemId, next));
    },

    forgetGarageItem(id, list, itemId) {
      return done(forgetItem(library.garage, id, list, itemId));
    },

    /** Something on the wishlist bought: it goes on the shelf with the spares. */
    gotGarageItem(id, itemId) {
      return done(gotIt(library.garage, id, itemId));
    },

    setGarageDronePack(id, packId, mine) {
      if (!library.batteries.packs?.[packId]) return { problem: "That pack isn't in Batteries any more." };
      return done(setPack(library.garage, id, packId, Boolean(mine)));
    },

    /** The pilot picks a photo of a drone. */
    async chooseGaragePhoto(id) {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Choose a photo", buttonLabel: "Choose", defaultPath: app.getPath("pictures"), properties: ["openFile"],
        filters: [{ name: "Pictures", extensions: ["jpg", "jpeg", "png", "heic", "webp", "gif", "bmp"] }, { name: "All files", extensions: ["*"] }],
      });
      if (picked.canceled) return { garage: library.garage };
      return keepPhoto(id, picked.filePaths[0]);
    },

    /** A picture dropped on a drone's photo, or handed in by the app's own checks. */
    setGaragePhoto(id, path) {
      return keepPhoto(id, path);
    },

    async forgetGaragePhoto(id) {
      const drone = library.garage.whoops[id];
      const old = drone?.photo?.file && join(photosFolder(), drone.photo.file);
      library.keepGarage(setPhoto(library.garage, id, null));
      if (old && existsSync(old)) await library.trash(old).catch(() => {});
      tell("changed");
      return { garage: library.garage };
    },

    /** One of a whoop's parts typed; an empty one goes back to what its log says. */
    setGarageWhoopPart(id, key, value) {
      library.keepGarage(setPart(library.garage, id, key, value));
      tell("changed");
      return { garage: library.garage };
    },

    /** A change to a whoop noted, made on `day` ("YYYY-MM-DD"). */
    noteGarageWhoopChange(id, { day, text } = {}) {
      const when = changeTime(day);
      if (when.problem) return { problem: when.problem };
      const { garage, problem } = noteChange(library.garage, id, { at: when.at, text });
      if (problem) return { problem };
      library.keepGarage(garage);
      tell("changed");
      return { garage: library.garage };
    },

    forgetGarageWhoopChange(id, changeId) {
      library.keepGarage(forgetChange(library.garage, id, changeId));
      tell("changed");
      return { garage: library.garage };
    },

    /** The feel to match set to one of a whoop's tunes, by its settings; or none, with no whoop. */
    setGarageFeel(whoopId, values) {
      library.keepGarage(setFeel(library.garage, whoopId, values));
      tell("changed");
      return { garage: library.garage };
    },

    /** A diff all on the clipboard, kept for a whoop: the pilot copies it from Betaflight's CLI.
     *  The app's own checks hand the text in, where the clipboard can't be read. */
    pasteGarageDiff(whoopId, given = null) {
      const text = typeof given === "string" ? given : String(clipboard.readText() ?? "");
      if (!text.trim()) return { problem: "The clipboard is empty. In Betaflight's CLI tab, type diff all, press Return, and copy what it printed first." };
      return keepDiff(whoopId, text, "pasted");
    },

    /** A backup saved to a file from Betaflight's CLI tab (Save to file), kept for a drone; or one
     *  dropped on its page (`path`). */
    async chooseGarageDiff(whoopId, path = null) {
      if (typeof path === "string") {
        const got = backupText(path);
        return got.problem ? got : keepDiff(whoopId, got.text, basename(path));
      }
      const picked = await dialog.showOpenDialog(window(), {
        title: "Open a saved Betaflight backup", message: "Choose the file Betaflight's CLI tab saved (diff all or dump).", buttonLabel: "Open",
        defaultPath: app.getPath("downloads"), properties: ["openFile"],
        filters: [{ name: "Text", extensions: ["txt"] }, { name: "All files", extensions: ["*"] }],
      });
      if (picked.canceled) return { garage: library.garage };
      const got = backupText(picked.filePaths[0]);
      if (got.problem) return got;
      return keepDiff(whoopId, got.text, basename(picked.filePaths[0]));
    },

    /** A kept diff all put on the clipboard, ending with save, to paste into the CLI. */
    copyGarageDiff(whoopId, backupId) {
      const backup = library.garage.whoops[whoopId]?.backups?.find((one) => one.id === backupId);
      if (!backup) return { problem: "That backup isn't kept any more." };
      try {
        const text = readFileSync(join(backupsOf(whoopId), backup.file), "utf8").replace(/\s+$/, "");
        clipboard.writeText(`${text}${/(^|\n)save\s*$/.test(text) ? "" : "\nsave"}\n`);
        return { copied: true };
      } catch {
        return { problem: "Its file isn't in your library's Garage folder (Whoop Garage) any more." };
      }
    },

    showGarageDiff(whoopId, backupId) {
      const backup = library.garage.whoops[whoopId]?.backups?.find((one) => one.id === backupId);
      const file = backup && join(backupsOf(whoopId), backup.file);
      if (file && existsSync(file)) shell.showItemInFolder(file);
    },

    /** A kept diff all taken out; its file goes to the Trash. */
    async forgetGarageDiff(whoopId, backupId) {
      const { garage, gone } = forgetBackup(library.garage, whoopId, backupId);
      library.keepGarage(garage);
      const file = gone && join(backupsOf(whoopId), gone.file);
      if (file && existsSync(file)) await library.trash(file).catch(() => {});
      tell("changed");
      return { garage: library.garage };
    },

    renameGarageWhoop(id, name) {
      const { garage, problem } = renameWhoop(library.garage, id, name);
      if (problem) return { problem };
      library.keepGarage(garage);
      tell("changed");
      return { garage: library.garage };
    },

    /** Shows a kept flight's log file, to open in Betaflight's Blackbox Explorer. */
    showGarageLog(flightId) {
      const flight = library.garage.flights[flightId];
      const log = flight && library.garage.logs[flight.log];
      if (!log) return;
      const file = join(folderOf(log.id), log.file);
      if (existsSync(file)) shell.showItemInFolder(file);
    },
  };
}
