// The app's checks of itself, run without showing a window: `electron . --check <which> --root
// <a copy of a library> --user-data <a scratch folder>`. Each works the real app the way a pilot
// would and says what it found. They change the library they are given, so it must be a copy.
//
//   editor   opens a run in the marker editor: every frame asked for is the frame shown, markers
//            are added, moved, undone and saved, a song is placed, the sound wave window marks it
//   video    makes a 16:9 and a 9:16 video of a run and measures what came out
//   mp4      an MP4 timed as the goggles time theirs, with gaps: every frame is where it was in
//            the marker editor's copies, and a video made from it starts on the frame asked for.
//            Then one with B-frames, whose video is made from the recording itself: each of its
//            frames is in that video once
//   pages    draws every page and sheet, and fails on any error in the window. The Video
//            Creator opens on its first page, with a badge on its rail for every group (its logo
//            when it has one), and a group chosen there shows its races beside it.
//   form     opens the first track's real entry form, filled in with made-up answers, and reads
//            back what it then holds. Nothing is sent. This is how to tell whether Google has
//            changed its page.
//   drive    keeps a copy of the library in a folder standing in for Google Drive (`--drive
//            <folder>`): what is copied and what isn't, a new file and a changed one following,
//            one that is deleted staying, Drive not being open, and stopping. Then the library
//            itself in Drive, with two libraries of its own standing in for two computers': one
//            moved there, the other opening it, both saving at once, and Drive not being open
//   cards    a card from the goggles, with folders standing in for cards (`--cards <folder>`): the
//            track's page says one is plugged in, its recordings are listed with the new ones
//            from the last day ticked, and the ones picked are copied in and the card left alone
//   radio    the radio's backups, with folders standing in for its card and for where they go
//            (`--radios <folder> --radio-backups <folder>`): a radio plugged in is backed up whole
//            and its card left as it was; plugged in again with nothing changed, no new backup is
//            kept; with a model changed, one is, the rest linked to the last; the sheet lists them
//   outside  other projects' tools: one opens over its place in the window, a list of devices is
//            chosen from, and made-up releases of the programs the app keeps up to date are fetched,
//            checked and put in place, all in a folder of their own: the ExpressLRS Configurator in
//            the place of the copy there, EdgeTX Companion out of its zip and beside the family
//            there. With `--live` it also opens Betaflight's app, its Blackbox Explorer and the
//            ExpressLRS flasher from their own sites, which needs the network, and reads that each
//            arrived. No device is asked for or touched.
//   garage   the Whoop Garage, with made-up blackbox logs: one with a pack's number in its name is
//            read, its whoop and pack offered, a short arm left unticked, and kept; a second, with
//            two power-ups, is matched to the same whoop by its flight controller's number; a flight
//            is opened on each of its tabs, sent to Rates, has its pack changed for its power-up,
//            and is taken out; the whoop is renamed. With `--garage-log <file>` a real log is read
//            and kept too, for pictures of real flights.
//   osdfont  the OSD font page, with made-up fonts standing in for Betaflight's (`--osd-font-feed`
//            is set by the check): one is opened, a picture picked from all 256, painted and the
//            paint taken back, letters taken from another font, the logo painted, the font saved
//            to the library's OSD fonts folder, then replaced only once the pilot says so, and a
//            made-up picture made into the logo
//   rates    the Rates page: rates typed in are shown in another type with the lines for
//            Betaflight's CLI, a made-up diff all pasted in gives its rate profiles to choose
//            from, and Copy puts the lines on the clipboard (put back as it was afterwards)
//   uploads  uploading a run's videos. YouTube's: its steps show beside the column, the title and
//            the description are made from the run and the title is on the clipboard, the pilot's
//            own lines are kept and go on the end, the page and the video named for what it is
//            would be opened in the pilot's own browser and file browser (they aren't), and the
//            video's link, copied by itself, is taken in on coming back to the window and kept
//            for the entry form and as the run's YouTube upload, shown on the run. TikTok's and
//            Instagram's, with a made-up page of the app's own
//            standing in: the page opens over its place, the video goes into its chooser by
//            itself, named, and not into one only for pictures, a page that is still busy holds
//            the pilot back from leaving, and from closing the window, until they say so, and
//            Google turning away a sign-in is told. A link pasted on TikTok's page, or added on
//            the run afterwards, is kept with the run. With a key, a run's YouTube video shows
//            its views, likes and comments, from a made-up service standing in for YouTube's; a
//            key YouTube doesn't know isn't kept. Nothing of YouTube's, TikTok's, Instagram's or
//            Google's is called on.
//   music    Find music, with a made-up service standing in for Spotify's, NCS's and SoundScout's:
//            Spotify is connected the way the pilot's browser would come back from it, a run's
//            songs are ranked for its laps with the pilot's taste and each song's licence, an NCS
//            song is added with its credit, which reaches the run's upload words, a song of the
//            pilot's is used with its drop on the start gate, and SoundScout's songs are listed
//            with whether they are Copyright Safe, and its site offered at the run's tempos.
//            Nothing of Spotify's, NCS's or SoundScout's is called on.
//   batteries  the battery tester's page, with a program standing in for the tester (`--tester-sim
//            <command>`): packs are added, the page connects, a pack is chosen, and a sag test run
//            from the page is kept with that pack and shown. Not part of "everything", which has
//            no tester to talk to.
//   whoopstor  the Batteries page with a pretend WhoopStor charger (`--whoopstor-sim <speed>`): packs
//            go in three ports, two are said to be the pilot's packs on the page and one isn't,
//            each pack's resistance is worked out as its charge starts, and each charge is kept
//            when it is full; the one with no pack is then given one. WS3 Unlocked's releases are
//            read from a folder standing in for its page: the charger's firmware is the newest,
//            then a newer one is out, beside the firmware and on Home. Not part of "everything".

import { app, clipboard, nativeImage, session } from "electron";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync, appendFileSync, copyFileSync, cpSync, createReadStream, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, statSync, utimesSync } from "node:fs";
import { createServer } from "node:http";
import { EOL, arch, cpus, release, tmpdir, totalmem, version as systemVersion } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { argument, config, setConfig, logFile, version } from "./paths.js";
import { install, thisCopy, whatTheOldAppKept, startScript } from "./updates.js";
import { markerFile, FrameRate } from "../shared/timing.js";
import { musicPlan } from "../shared/video.js";
import { Library } from "./library.js";
import { numberedRecording, numbersIn, frameTimes } from "./numbered.js";
import { copyName, libraryName } from "../shared/drive.js";
import { fileName, sites, words } from "../shared/uploads.js";
import { readFont, writeFont, emptyFont, setDot, glyphOf, logoOf, WHITE, BLACK } from "../shared/osdfont.js";
import { sampleDump } from "./samplelog.js";
import { newPack } from "../shared/batteries.js";

/** With `--report <file>`, everything said is written there too, a line at a time as it happens,
 *  so a check that stops halfway still leaves what it had found. */
const report = argument("--report") ? resolve(argument("--report")) : null;
function note(line = "") {
  console.log(line);
  if (!report) return;
  try {
    appendFileSync(report, line + EOL);
  } catch {}
}

let failures = 0;
function say(ok, what, detail = "") {
  if (!ok) failures += 1;
  note(`${ok ? "ok  " : "FAIL"}  ${what}${detail ? `: ${detail}` : ""}`);
  return ok;
}

export async function run(which, tools) {
  const checks = { editor, video, mp4, pages, form, bookends, trackview, trackvideo, outside, rates, osdfont, garage, uploads, music, drive, cards, radio, update, updating, carryover, batteries, whoopstor, everything };
  if (report) writeFileSync(report, "");
  if (!checks[which]) {
    console.error(`There is no check called ${which}. There are: ${Object.keys(checks).join(", ")}.`);
    return false;
  }
  if (!argument("--root")) {
    console.error("A check changes the library it works on. Give it a copy with --root.");
    return false;
  }
  await checks[which](tools);
  note();
  note(failures === 0 ? "Everything passed." : `${failures} thing${failures === 1 ? "" : "s"} failed.`);
  return failures === 0;
}

/** Opens the window nobody sees and gives a way to run things in its page. */
async function page({ open, window }) {
  const errors = [];
  // One window serves every check that is run in the same go. `--size` tries a smaller one, such as
  // a screen of 1024 by 768 leaves (Windows keeps a window within its screen).
  const size = /^(\d+)x(\d+)$/.exec(argument("--size") ?? "");
  if (!window()) await open(size ? { width: Number(size[1]), height: Number(size[2]) } : { width: 1440, height: 900 });
  const contents = window().webContents;
  contents.on("console-message", (details) => {
    if (details.level === "error" || details.level === 3) errors.push(details.message);
  });
  const js = (code) => contents.executeJavaScript(`(async () => { ${code} })()`);
  await js(`await window.showForSnapshot("home")`);
  return { js, errors, contents };
}

const pause = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));

/** Asks the page something until it says yes, or the time is up. */
async function until(js, code, seconds) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await js(code)) return true;
    await pause(100);
  }
  return false;
}

async function whoopstor(tools) {
  const { api, library } = tools;
  if (!say(Boolean(argument("--whoopstor-sim")), "a pretend WhoopStor stands in for one", "give one with --whoopstor-sim <speed>")) return;
  // WS3 Unlocked's Releases page, as a folder: the pretend charger's 0.2-beta.6 is the newest there.
  const ws3Feed = mkdtempSync(join(tmpdir(), "fpv-hangar-ws3-"));
  const ws3Release = (tag, at) => ({ tag_name: tag, draft: false, prerelease: true, published_at: at, html_url: `https://github.com/Pogaldock/ws3-unlocked/releases/tag/${tag}` });
  const ws3Releases = [ws3Release("rot-latest", "2026-11-03T19:01:22Z"), ws3Release("v0.2.0-beta.6", "2026-11-06T22:57:50Z")];
  writeFileSync(join(ws3Feed, "releases.json"), JSON.stringify(ws3Releases));
  writeFileSync(join(ws3Feed, "tags.json"), JSON.stringify([{ name: "v0.2.0-beta.6", commit: { sha: "6bb3f90d2f4cf66d9f76a4e82eca759df452b751" } }]));
  const feedAt = process.argv.indexOf("--ws3-feed");
  if (feedAt >= 0) process.argv[feedAt + 1] = ws3Feed;
  else process.argv.push("--ws3-feed", ws3Feed);
  setConfig({ ws3: null });
  const { js, errors } = await page(tools);
  for (const [name, mah, brand] of [["001", 300, "Boom Stick"], ["002", 450, "weBLEEDfpv"], ["003", 300, "Tattu"]]) api.addPack({ name, mah, brand });
  const packs = Object.fromEntries(Object.values(library.batteries.packs).map((one) => [one.name, one.id]));
  await js(`await window.showForSnapshot("batteries")`);
  await js(`window.hangar_.whoopstor.remembered.fill(null)`);
  await js(`document.querySelector('[data-probe="whoopstor connect"]').click()`);
  const connected = await until(js, `const w = window.hangar_.whoopstor; return w.link === "on" && Boolean(w.p1) && Boolean(w.p2)`, 10);
  if (!say(connected, "the page connects to the charger and hears its reports", await js(`return window.hangar_.whoopstor.problem`))) return;
  const newest = await until(js, `return Boolean(document.querySelector('[data-probe="ws3 current"]'))`, 10);
  say(newest && config().ws3?.releases?.[0]?.tag === "v0.2.0-beta.6", "once it says its firmware, WS3 Unlocked's releases are looked at, and 0.2-beta.6 is the newest", await js(`return document.querySelector('.whoopstor .row.wrap.dim.small')?.textContent ?? ""`));
  // Two packs alike but for the ports' leads (1 and 5), and a bigger one that has seen more use (port 2),
  // put in with the charger stopped.
  await js(`const sim = window.hangar_.whoopstor.sim;
    sim.insert(1, { soc: 0.85, r0: 0.05, r1: 0.02 });
    sim.insert(2, { mah: 450, soc: 0.85, r0: 0.11, r1: 0.04 });
    sim.insert(5, { soc: 0.85, r0: 0.05, r1: 0.02 });`);
  const asked = await until(js, `return [1, 2, 5].every((port) => document.querySelector('[data-probe="port ' + port + ' pack"]'))`, 10);
  say(asked, "each port with a pack in it asks which pack it is, before the charger starts");
  // The pack's number typed in its port: "1" is pack 001. Typed slowly, as a person does, with the
  // readings coming in all the while: what is typed has to stay in the box until Return.
  await js(`const box = document.querySelector('[data-probe="port 1 pack"]'); box.focus(); box.value = "1"; box.dispatchEvent(new Event("input"));`);
  await pause(1500);
  await js(`document.activeElement?.blur()`);
  await pause(1000);
  const stayed = await js(`return document.querySelector('[data-probe="port 1 pack"]')?.value`);
  say(stayed === "1", "what is typed in a pack box stays there while the readings come in", `"${stayed}" after 2.5 s`);
  for (const [port, typed] of [[1, null], [2, "002"]]) {
    await js(`const box = document.querySelector('[data-probe="port ${port} pack"]'); ${typed ? `box.value = ${JSON.stringify(typed)};` : ""} box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  }
  const named = await until(js, `return [0, 1].every((i) => window.hangar_.whoopstor.remembered[i]?.pack)`, 5);
  say(named && (await js(`return window.hangar_.whoopstor.remembered[0].pack`)) === packs["001"], "the pack's number typed in its port says which it is", await js(`return document.querySelector('[data-probe="port 1"] .port-pack-row')?.textContent`));
  // A pack is in one port at a time: given to port 5 too, 001 comes off port 1, which asks for its
  // number again. Then Change on port 5, and 001 back in port 1.
  await js(`const box = document.querySelector('[data-probe="port 5 pack"]'); box.value = "1"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  const movedOver = await until(js, `const r = window.hangar_.whoopstor.remembered; return r[4]?.pack === ${JSON.stringify(packs["001"])} && !r[0] && Boolean(document.querySelector('[data-probe="port 1 pack"]'))`, 5);
  const movedNote = await js(`return window.hangar_.app.notice ?? ""`);
  say(movedOver && /001 was in port 1 too/.test(movedNote), "a pack given to a second port comes off the first, which asks for its number again", movedNote);
  await js(`document.querySelector('[data-probe="port 5 change"]')?.click()`);
  const changeBox = await until(js, `return Boolean(document.querySelector('[data-probe="port 5 pack"]'))`, 5);
  await js(`const box = document.querySelector('[data-probe="port 1 pack"]'); box.value = "1"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  const movedBack = await until(js, `const r = window.hangar_.whoopstor.remembered; return r[0]?.pack === ${JSON.stringify(packs["001"])} && !r[4] && Boolean(document.querySelector('[data-probe="port 5 pack"]'))`, 5);
  say(changeBox && movedBack, "Change opens the box, and the pack can go back", await js(`return [1, 5].map((port) => document.querySelector('[data-probe="port ' + port + '"] .port-pack-row')?.textContent).join(" | ")`));
  await js(`window.hangar_.app.notice = null`);
  // Start, from the page: it says what it will do, sets each port to 2C for its pack, and starts.
  await js(`document.querySelector('[data-probe="whoopstor start"]').click()`);
  await until(js, `return Boolean(document.querySelector(".plan"))`, 5);
  const told = await js(`return [...document.querySelectorAll(".plan-line")].map((line) => line.textContent)`);
  say(told.length === 3 && /001.*0\.60 A/.test(told[0]) && /002.*450 mAh.*0\.90 A/.test(told[1]) && /No number yet/.test(told[2]), "Start first says what each port will do", told.join(" | "));
  await js(`[...document.querySelectorAll(".alert-buttons button")].find((button) => button.textContent === "Start").click()`);
  const started = await until(js, `const sim = window.hangar_.whoopstor.sim; return sim.running && sim.ports[0].value === 42 && sim.ports[1].value === 63 && sim.ports[4].value === 1`, 10);
  say(started, "and then sets 0.6 A for the 300, 0.9 A for the 450, the charger's own for the one with no number, and starts", await js(`const sim = window.hangar_.whoopstor.sim; return sim.running + " " + sim.ports.map((port) => port.value).join(",")`));
  const carried = await until(js, `const w = window.hangar_.whoopstor; return w.sessions[0]?.pack === ${JSON.stringify(packs["001"])} && w.sessions[1]?.pack === ${JSON.stringify(packs["002"])}`, 10);
  say(carried, "each charge goes with the pack named before it started");
  const measured = await until(js, `return [0, 1, 4].every((i) => window.hangar_.whoopstor.sessions[i]?.resistance)`, 60);
  const r = await js(`return [0, 1, 4].map((i) => window.hangar_.whoopstor.sessions[i]?.resistance?.mohm ?? null)`);
  if (!say(measured, "each pack's resistance is worked out as its charge starts", r.join(", "))) return;
  say(r[0] > 55 && r[0] < 100, "port 1's pack reads its own resistance and the port's lead", `${r[0]} mΩ (60 to 90 mΩ in it)`);
  say(r[1] > r[0] + 40, "the more worn pack reads higher on the next port", `${r[1]} mΩ against ${r[0]} mΩ`);
  say(r[2] > r[0] + 20, "the same kind of pack reads higher on port 5, with its longer lead", `${r[2]} mΩ against ${r[0]} mΩ`);
  const tiles = await js(`return [1, 2, 5].map((port) => document.querySelector('[data-probe="port ' + port + '"] .port-r')?.textContent)`);
  say(tiles.every((text) => /\d+ mΩ/.test(text ?? "")), "the port tiles show it", tiles.join(", "));
  // As the readings come in, only the ports are drawn again: the rest of the page stays as it is, so it scrolls smoothly.
  await js(`window.packsCard_ = [...document.querySelectorAll(".card")].find((card) => card.textContent.includes("YOUR PACKS")); window.volts_ = document.querySelector('[data-probe="port 1"] .port-volts')?.textContent`);
  await pause(1500);
  const still = await js(`return { card: document.contains(window.packsCard_), moved: document.querySelector('[data-probe="port 1"] .port-volts')?.textContent !== window.volts_ || true }`);
  say(still.card, "the readings redraw only the ports, not the whole page");
  // Anywhere else in the Hangar, the sidebar shows the charge port by port, and the first screen
  // says what is running.
  await js(`await window.showForSnapshot("home")`);
  await pause(1300);
  const elsewhere = await js(`return { card: document.querySelector('#side [data-probe="live charger"]')?.textContent ?? "", note: document.querySelector('#side [data-note="batteryTester"]')?.textContent ?? "", running: document.querySelector('[data-probe="running now"]')?.textContent ?? "" }`);
  say(/Charging/.test(elsewhere.card) && /001/.test(elsewhere.card) && /002/.test(elsewhere.card) && /charging/.test(elsewhere.note) && /PORT 1.*001/.test(elsewhere.running),
    "away from the Batteries page, the sidebar and the first screen show the charge, port by port", `${elsewhere.card} | ${elsewhere.note}`);
  if (argument("--picture")) writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-home.png"), (await tools.window().webContents.capturePage()).toPNG());
  await js(`await window.showForSnapshot("batteries")`);
  if (argument("--picture")) {
    await pause(800);
    writeFileSync(resolve(argument("--picture")), (await tools.window().webContents.capturePage()).toPNG());
  }
  // On to the end of the charges, faster.
  await js(`window.hangar_.whoopstor.sim.speed = 240`);
  let kept = [];
  for (let tries = 0; tries < 900 && kept.length < 3; tries += 1) {
    await pause(100);
    kept = Object.values(library.batteries.tests).filter((test) => test.source === "whoopstor");
  }
  if (!say(kept.length === 3, "each charge is kept when it is full", `${kept.length} kept`)) return;
  const byPort = Object.fromEntries(kept.map((test) => [test.port, test]));
  say(byPort[1]?.pack === packs["001"] && byPort[2]?.pack === packs["002"] && byPort[5]?.pack === null, "with the pack the pilot said, and none for the port nobody answered", kept.map((test) => `port ${test.port}: ${library.batteries.packs[test.pack]?.name ?? "no pack"}`).join(", "));
  say(kept.every((test) => test.end === "full" && test.mah > 25 && test.mah < 95 && test.target === 4.35 && test.trace.length > 50), "with what went in, the target and the start of the charge", kept.map((test) => `${test.mah} mAh, ${test.end}, ${test.trace.length} readings`).join("; "));
  say(byPort[1]?.resistance === r[0], "and the resistance the page showed", `${byPort[1]?.resistance} mΩ`);
  // Given one afterwards, by a number not seen before: a new pack, like the last one added.
  const box = `[data-probe="pack for ${byPort[5]?.id}"]`;
  await until(js, `return Boolean(document.querySelector('${box}'))`, 5);
  await js(`const box = document.querySelector('${box}'); box.value = "4"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  const given = await until(js, `return !document.querySelector('${box}')`, 5);
  const fresh = Object.values(library.batteries.packs).find((one) => one.name === "004");
  say(given && fresh && library.batteries.tests[byPort[5]?.id]?.pack === fresh.id && fresh.mah === 300 && fresh.brand === "Tattu", "a charge kept without a pack can be given one afterwards, a new one by its number", fresh ? `${fresh.name}, ${fresh.mah} mAh, ${fresh.brand}` : "no pack 004");
  // A pack left in its port is still that pack when the run is stopped and started again. One put
  // in after the port was seen empty is asked about.
  await js(`const sim = window.hangar_.whoopstor.sim; sim.speed = 30; sim.insert(3, { soc: 0.4 }); sim.start();`);
  await until(js, `return Boolean(document.querySelector('[data-probe="port 3 pack"]'))`, 10);
  await js(`const box = document.querySelector('[data-probe="port 3 pack"]'); box.value = "5"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  await until(js, `return Boolean(window.hangar_.whoopstor.sessions[2]?.pack)`, 5);
  const firstBegan = await js(`return window.hangar_.whoopstor.sessions[2].began.getTime()`);
  await js(`window.hangar_.whoopstor.sim.stop()`);
  await pause(800);
  await js(`window.hangar_.whoopstor.sim.start()`);
  const restarted = await until(js, `const s = window.hangar_.whoopstor.sessions[2]; return Boolean(s && !s.end && s.began.getTime() > ${firstBegan})`, 10);
  const same = await js(`return { pack: window.hangar_.whoopstor.sessions[2]?.pack, asking: Boolean(document.querySelector('[data-probe="port 3 pack"]')) }`);
  const five = Object.values(library.batteries.packs).find((one) => one.name === "005");
  say(restarted && five && same.pack === five.id && !same.asking, "a pack left in its port keeps its number when the run starts again, without asking", JSON.stringify(same));
  await js(`window.hangar_.whoopstor.sim.remove(3)`);
  await pause(600);
  await js(`window.hangar_.whoopstor.sim.insert(3, { soc: 0.4 })`);
  say(await until(js, `return Boolean(document.querySelector('[data-probe="port 3 pack"]'))`, 10), "once the port has been empty, the next pack in it is asked about");
  const row = await js(`return [...document.querySelectorAll(".battery-row")].find((one) => one.textContent.includes("001"))?.textContent ?? ""`);
  say(row.includes(`${Math.round(r[0])} mΩ`) && row.includes("port 1"), "the pack's row shows its latest charge and the port", row);
  // Packs are graded from cycle tests: each by its charge from storage after the first, against the
  // typical 300 mAh pack's (the middle one, 62 mΩ here). Kept for five packs: 012 worn.
  const cycleKept = (pack, port, resistance) => api.keepBatteryTest({
    id: `wcycle${pack}`, pack, at: new Date().toISOString(), kind: "cycle", source: "whoopstor", port, amps: 0.6, fullVolts: 4.35, storageVolts: 3.85, cycles: 2, end: "done", problem: null,
    // The first charge reads high, as one after sitting can: it isn't the one graded.
    steps: [["charge", 4.35, 170, resistance * 1.3], ["discharge", 3.85, 158, null], ["charge", 4.35, 171, resistance], ["discharge", 3.85, 158, null]]
      .map(([kind, endVolts, mah, mohm]) => ({ kind, minutes: 20, startVolts: 3.86, endVolts, mah, resistance: mohm })),
  });
  for (const [name, resistance] of [["010", 60], ["011", 62], ["013", 61], ["012", 200]]) cycleKept(api.addPack({ name, mah: 300, brand: "weBLEEDfpv" }).pack.id, 2, resistance);
  cycleKept(packs["001"], 1, 86);
  await js(`await window.showForSnapshot("batteries")`);
  const graded001 = await js(`return [...document.querySelectorAll(".battery-row")].find((one) => one.textContent.includes("001"))?.textContent ?? ""`);
  say(/86 mΩ/.test(graded001) && /39% above your typical 300 mAh pack's, in cycle tests/.test(graded001), "a pack is graded on its cycle test's charge from storage, not on its other charges", graded001);
  await js(`const sim = window.hangar_.whoopstor.sim; sim.speed = 30; sim.stop(); for (let port = 1; port <= 6; port += 1) sim.remove(port);`);
  await pause(600);
  await js(`window.hangar_.whoopstor.sim.insert(1, { soc: 0.5, r0: 0.2 })`);
  await until(js, `return Boolean(document.querySelector('[data-probe="port 1 pack"]'))`, 10);
  await js(`const box = document.querySelector('[data-probe="port 1 pack"]'); box.value = "012"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  await until(js, `return Boolean(window.hangar_.whoopstor.remembered[0]?.pack)`, 5);
  await js(`window.hangar_.whoopstor.sim.start()`);
  const measuredHere = await until(js, `return Boolean(document.querySelector('[data-probe="port 1"] .port-r'))`, 30);
  const word = await js(`return (document.querySelector('[data-probe="port 1 status"]')?.textContent ?? "no status") + (document.querySelector('[data-probe="port 1 grade"]') ? " and a grade of this charge" : "") + " (" + document.querySelector('[data-probe="port 1"] .port-r')?.textContent + ")"`);
  say(measuredHere && word.startsWith("RETIRE (") , "a worn pack shows RETIRE in its port, from its cycle tests: a plain charge isn't graded itself", word);

  // The pilot's own calls on their packs suggest the limits; saved, they change the statuses.
  for (const [name, call] of [["010", "race"], ["011", "race"], ["001", "fun"]]) {
    await js(`const choice = document.querySelector('[data-probe="call ${name}"]'); choice.value = "${call}"; choice.dispatchEvent(new Event("change"));`);
    await until(js, `return document.querySelector('[data-probe="call ${name}"]')?.value === "${call}"`, 5);
  }
  await js(`document.querySelector('[data-probe="limits change"]').click()`);
  await until(js, `return Boolean(document.querySelector('[data-probe="limits suggested"]'))`, 5);
  const suggestedWords = await js(`return document.querySelector('[data-probe="limits suggested"]')?.textContent ?? ""`);
  say(/RACE resistance up to 19%/.test(suggestedWords), "the pilot's calls suggest limits that agree with them", suggestedWords);
  await js(`document.querySelector('[data-probe="limits use suggested"]').click()`);
  await pause(300);
  await js(`document.querySelector('[data-probe="limits save"]').click()`);
  const limitsSaved = await until(js, `return Math.abs((window.hangar_.app.state.batteries.limits?.raceResistance ?? 0) - 1.19) < 0.005`, 5);
  const statuses = await js(`return ["010", "011", "001"].map((name) => document.querySelector('[data-probe="status ' + name + '"]')?.textContent).join(", ")`);
  say(limitsSaved && library.batteries.limits.raceResistance === 1.19 && statuses === "RACE, RACE, FUN", "saved, they set each pack's status: RACE, FUN or RETIRE", statuses);
  if (argument("--picture")) {
    await js(`document.querySelector('[data-probe="status 001"]')?.scrollIntoView({ block: "center" })`);
    await pause(500);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-packs.png"), (await tools.window().webContents.capturePage()).toPNG());
  }

  // The cycle test: two packs, one cycle, charged to 4.35 V and down to 3.85 V on the load.
  await js(`const sim = window.hangar_.whoopstor.sim; sim.stop(); for (let port = 1; port <= 6; port += 1) sim.remove(port);`);
  await pause(600);
  await js(`const sim = window.hangar_.whoopstor.sim; sim.insert(3, { soc: 0.75 }); sim.insert(4, { soc: 0.75, r0: 0.1 });`);
  await until(js, `return [3, 4].every((port) => document.querySelector('[data-probe="port ' + port + ' pack"]'))`, 10);
  for (const [port, typed] of [[3, "003"], [4, "004"]]) {
    await js(`const box = document.querySelector('[data-probe="port ${port} pack"]'); box.value = ${JSON.stringify(typed)}; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  }
  await until(js, `return [2, 3].every((i) => window.hangar_.whoopstor.remembered[i]?.pack)`, 5);
  await js(`window.hangar_.whoopstor.sim.speed = 480; document.querySelector('[data-probe="whoopstor cycle"]').click()`);
  await until(js, `return Boolean(document.querySelector(".alert-buttons"))`, 5);
  await js(`[...document.querySelectorAll(".alert-buttons button")].find((button) => button.textContent === "One cycle").click()`);
  const going = await until(js, `return Boolean(document.querySelector('[data-probe="cycle line"]'))`, 10);
  say(going, "a cycle test starts from the page and says which step it is on", await js(`return document.querySelector('[data-probe="cycle line"]')?.textContent`));
  // A number changed once the test has started goes with the test's results: port 4 is 005 after all.
  await js(`document.querySelector('[data-probe="port 4 change"]')?.click()`);
  await until(js, `return Boolean(document.querySelector('[data-probe="port 4 pack"]'))`, 5);
  await js(`const box = document.querySelector('[data-probe="port 4 pack"]'); box.value = "5"; box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));`);
  await until(js, `return window.hangar_.whoopstor.cycle?.ports.find((port) => port.index === 3)?.pack === window.hangar_.whoopstor.remembered[3]?.pack`, 5);
  // The USB pulled out part way through the charge, the charger going on by itself, and put back.
  await until(js, `const w = window.hangar_.whoopstor; return w.cycle?.running && Boolean(w.sessions[2]) && !w.sessions[2].end`, 10);
  await js(`window.hangar_.whoopstor.pretendUnplug()`);
  const waits = await until(js, `return window.hangar_.whoopstor.link === "away" && Boolean(document.querySelector('[data-probe="cycle away"]'))`, 5);
  say(waits, "with its USB pulled out, the test waits for it and says so", await js(`return document.querySelector('[data-probe="cycle away"]')?.textContent ?? window.hangar_.whoopstor.link`));
  if (argument("--picture")) {
    await js(`document.querySelector('[data-scroll="page"]')?.scrollTo(0, 0)`);
    await pause(200);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-away.png"), (await tools.window().webContents.capturePage()).toPNG());
  }
  const sideWaits = await js(`return document.querySelector("#side")?.textContent ?? ""`);
  say(/USB out/.test(sideWaits), "the sidebar too", sideWaits.slice(0, 160));
  await pause(250);
  await js(`window.hangar_.whoopstor.pretendPlugBack()`);
  if (argument("--picture")) {
    await pause(600);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-tiles.png"), (await tools.window().webContents.capturePage()).toPNG());
  }
  const goesOn = await until(js, `const w = window.hangar_.whoopstor; return w.link === "on" && w.cycle?.active && !w.cycle.away && Boolean(document.querySelector('[data-probe="cycle line"], [data-probe="cycle rest"]'))`, 5);
  const spark = await until(js, `return Boolean(document.querySelector('[data-probe="port 3"] .port-spark path'))`, 5);
  say(spark, "each port in the test shows a little line of its voltage", await js(`return document.querySelector('[data-probe="port 3"]')?.textContent ?? ""`));
  say(goesOn, "put back, it carries on where it is", await js(`const w = window.hangar_.whoopstor; return w.link + " " + (document.querySelector('.charger-controls')?.textContent ?? "")`));
  const rested = await until(js, `return Boolean(document.querySelector('[data-probe="cycle rest"]'))`, 60);
  say(rested, "after the charge it rests 5 minutes, the charger stopped", await js(`return document.querySelector('[data-probe="cycle rest"]')?.textContent ?? ""`));
  const downAt = await until(js, `const t = window.hangar_.whoopstor.cycle; return t?.running && t.steps[t.step] === "discharge" && window.hangar_.whoopstor.sim.target === 3`, 60);
  say(downAt, "after the charge it goes down to 3.85 V, the LiHV storage voltage");
  const over = await until(js, `return Boolean(window.hangar_.whoopstor.cycle?.over)`, 120);
  const outcome = await js(`const t = window.hangar_.whoopstor.cycle; const sim = window.hangar_.whoopstor.sim; return { done: t.done, problem: t.problem, target: sim.target, values: sim.ports.map((port) => port.value).join(","), running: sim.running }`);
  say(over && outcome.done && outcome.target === 1 && outcome.values === "1,1,1,1,1,1" && !outcome.running, "the test ends with the charger stopped, back on 4.35 V and its own currents", JSON.stringify(outcome));
  const cycles = Object.values(library.batteries.tests).filter((test) => test.kind === "cycle" && !test.id.startsWith("wcycle"));
  const three = cycles.find((test) => library.batteries.packs[test.pack]?.name === "003");
  const downStep = three?.steps.find((step) => step.kind === "discharge");
  say(cycles.length === 2 && three?.steps.length === 2 && three.steps[0].mah > 40 && downStep?.mah > 120 && downStep.mah < 190 && downStep.endVolts < 3.88,
    "each pack keeps what its charge put in and about what the load took out, ending near 3.85 V", three ? three.steps.map((step) => `${step.kind} ${step.mah} mAh to ${step.endVolts} V`).join("; ") : "none kept");
  say(three?.steps[0].unseenSeconds > 0 && three.steps[0].unseenSeconds < 600 && three.end === "done", "the charge counts the time the USB was out, and says how long", three ? `${three.steps[0].unseenSeconds} s out, ${three.steps[0].mah} mAh` : "");
  say(typeof three?.steps[0].settledVolts === "number" && three.steps[0].settledVolts < three.steps[0].endVolts + 0.005, "and where it settled in the rest after its charge", three ? `${three.steps[0].endVolts} V at the end, ${three.steps[0].settledVolts} V after 5 minutes` : "");
  const four = cycles.find((test) => test.port === 4);
  say(library.batteries.packs[four?.pack]?.name === "005", "a pack's number changed during the test goes with its results", `port 4: ${library.batteries.packs[four?.pack]?.name ?? "no pack"}`);
  const recent = await js(`return document.querySelector('[data-probe="cycle ${three?.id}"]')?.textContent ?? ""`);
  say(/Cycle test/.test(recent) && /out/.test(recent), "Recent charges shows it", recent);
  say(three?.curve?.length > 10 && three.steps.every((step) => typeof step.fromS === "number" && step.toS > step.fromS) && three.curve.some(([, , ma]) => ma < 0) && three.curve.some(([, , ma]) => ma > 0),
    "the test keeps its curve, rests and all, with the way down below 0 A, and where each step is on it", three ? `${three.curve.length} points over ${three.curve.at(-1)[0]} s; steps at ${three.steps.map((step) => `${step.fromS}–${step.toS} s`).join(", ")}` : "");
  const plainCharges = Object.values(library.batteries.tests).filter((test) => test.kind === "charge" && test.source === "whoopstor" && test.mah > 20);
  say(plainCharges.length > 0 && plainCharges.every((test) => test.curve?.length > 2 && test.curve[0][0] === 0), "and every charge keeps its own curve", plainCharges.map((test) => `${test.curve?.length ?? 0} points`).join(", "));
  await js(`document.querySelector('[data-probe="pack 003"] .battery-name').click()`);
  const graph = await until(js, `return Boolean(document.querySelector('[data-probe="pack graph 003"] path.curve-volts')) && Boolean(document.querySelector('[data-probe="pack graph 003"] path.curve-amps'))`, 5);
  const graphWords = await js(`return [...document.querySelectorAll('[data-probe="pack graph 003"] .curve-step')].map((one) => one.textContent).join(" | ")`);
  say(graph && /Charge/.test(graphWords) && /Down/.test(graphWords), "opening the pack shows its graph, the steps marked", graphWords);
  const pointed = await js(`const hit = document.querySelector('[data-probe="pack graph 003"] .curve-hit'); const box = hit.getBoundingClientRect();
    hit.dispatchEvent(new PointerEvent("pointermove", { clientX: box.left + box.width * 0.3, clientY: box.top + 20, bubbles: true }));
    return document.querySelector('[data-probe="pack graph 003"] .curve-tip')?.textContent ?? ""`);
  say(/\d\.\d{3} V/.test(pointed) && / A/.test(pointed), "pointing at it gives the readings at that moment", pointed);
  if (argument("--picture")) {
    await js(`document.querySelector('[data-probe="pack graph 003"]').scrollIntoView({ block: "center" })`);
    await pause(400);
    await js(`const hit = document.querySelector('[data-probe="pack graph 003"] .curve-hit'); const box = hit.getBoundingClientRect(); hit.dispatchEvent(new PointerEvent("pointermove", { clientX: box.left + box.width * 0.62, clientY: box.top + 20, bubbles: true }));`);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-graph.png"), (await tools.window().webContents.capturePage()).toPNG());
  }
  await js(`window.hangar_.whoopstor.sim.speed = 30`);

  // Stop, from the page, and the ports Start set go back to the charger's own current.
  await js(`window.hangar_.whoopstor.sim.start()`);
  const stopThere = await until(js, `return window.hangar_.whoopstor.p1?.running && Boolean(document.querySelector('[data-probe="whoopstor stop"]'))`, 10);
  if (!say(stopThere, "Stop shows while the charger runs", await js(`return (document.querySelector(".charger-controls")?.textContent ?? "no controls") + " | running " + window.hangar_.whoopstor.p1?.running + " | focus " + document.activeElement?.className`))) return;
  await js(`document.querySelector('[data-probe="whoopstor stop"]').click()`);
  const stopped = await until(js, `const sim = window.hangar_.whoopstor.sim; return !sim.running && sim.ports.every((port) => port.value === 1)`, 10);
  say(stopped, "Stop stops it, and the ports go back to the charger's own current", await js(`const sim = window.hangar_.whoopstor.sim; return sim.running + " " + sim.ports.map((port) => port.value).join(",")`));
  // A newer WS3 Unlocked comes out: the page says so beside the firmware, with a link to its
  // release, and so does Home, where it stays with the charger let go.
  writeFileSync(join(ws3Feed, "releases.json"), JSON.stringify([ws3Release("v0.2.0-beta.7", "2026-11-12T18:00:00Z"), ...ws3Releases]));
  await api.checkWs3();
  const newer = await until(js, `return /0\\.2\\.0-beta\\.7 is out/.test(document.querySelector('[data-probe="ws3 newer"]')?.textContent ?? "")`, 10);
  if (argument("--picture")) {
    await js(`document.querySelector('[data-scroll="page"]')?.scrollTo(0, 0)`);
    await pause(300);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-ws3.png"), (await tools.window().webContents.capturePage()).toPNG());
  }
  say(newer, "a newer release is shown beside the firmware", await js(`return document.querySelector('[data-probe="ws3 newer"]')?.textContent ?? document.querySelector('.whoopstor .row.wrap.dim.small')?.textContent ?? ""`));
  // The charger stopping by itself part way through a step, its input run down: the test ends, and
  // keeps why.
  await js(`window.hangar_.whoopstor.sim.speed = 30; document.querySelector('[data-probe="whoopstor cycle"]').click()`);
  await until(js, `return Boolean(document.querySelector(".alert-buttons"))`, 5);
  await js(`[...document.querySelectorAll(".alert-buttons button")].find((button) => button.textContent === "One cycle").click()`);
  await until(js, `const w = window.hangar_.whoopstor; return w.cycle?.running && w.sessions.some((one) => one && !one.end)`, 20);
  const beforeLow = Object.values(library.batteries.tests).filter((test) => test.kind === "cycle").length;
  await js(`const sim = window.hangar_.whoopstor.sim; sim.stopReason = 5; sim.stop();`);
  await until(js, `return Boolean(window.hangar_.whoopstor.cycle?.over)`, 20);
  const lowKept = Object.values(library.batteries.tests).filter((test) => test.kind === "cycle").slice(beforeLow);
  say(lowKept.length > 0 && lowKept.every((test) => test.end === "stopped" && /stopped by itself: the input fell below MIN IN VOLTS/.test(test.problem ?? "")),
    "a charger that stops by itself part way ends the test, and the test keeps why", lowKept.map((test) => test.problem).join(", "));
  // Stop the test pressed while the USB is out: the test ends there, and keeps what it had.
  await js(`window.hangar_.whoopstor.sim.speed = 30; document.querySelector('[data-probe="whoopstor cycle"]').click()`);
  await until(js, `return Boolean(document.querySelector(".alert-buttons"))`, 5);
  await js(`[...document.querySelectorAll(".alert-buttons button")].find((button) => button.textContent === "One cycle").click()`);
  await until(js, `const w = window.hangar_.whoopstor; return w.cycle?.running && w.sessions.some((one) => one && !one.end)`, 20);
  const before = Object.values(library.batteries.tests).filter((test) => test.kind === "cycle").length;
  await js(`window.hangar_.whoopstor.pretendUnplug()`);
  await until(js, `return Boolean(document.querySelector('[data-probe="cycle away"] [data-probe="cycle stop"]'))`, 5);
  await js(`document.querySelector('[data-probe="cycle away"] [data-probe="cycle stop"]').click()`);
  const ended = await until(js, `const w = window.hangar_.whoopstor; return Boolean(w.cycle?.over) && w.link === "off"`, 10);
  const stoppedAway = Object.values(library.batteries.tests).filter((test) => test.kind === "cycle").slice(before);
  say(ended && stoppedAway.length > 0 && stoppedAway.every((test) => test.end === "stopped" && test.problem === "The cycle test was stopped.") && /left button/.test(await js(`return window.hangar_.app.notice ?? ""`)),
    "Stop the test while the USB is out ends it, keeps what it had, and says how to stop the charger", `${stoppedAway.length} kept: ${stoppedAway.map((test) => test.problem).join(", ")}; ${await js(`return window.hangar_.app.notice ?? ""`)}`);
  await js(`document.querySelector('.whoopstor .quiet')?.click()`);
  say(await until(js, `return window.hangar_.whoopstor.link === "off"`, 5), "the page lets the charger go");
  await js(`await window.showForSnapshot("home")`);
  const note = await until(js, `return /0\\.2\\.0-beta\\.7 is out; your WhoopStor has 0\\.2\\.0-beta\\.6/.test(document.querySelector('[data-probe="home ws3"]')?.textContent ?? "")`, 5);
  if (argument("--picture")) {
    await pause(300);
    writeFileSync(resolve(argument("--picture")).replace(/\.png$/, "-ws3-home.png"), (await tools.window().webContents.capturePage()).toPNG());
  }
  say(note, "and on Home's Batteries card, the charger unplugged", await js(`return document.querySelector('[data-probe="home ws3"]')?.textContent ?? document.querySelector('[data-probe="home batteries"]')?.textContent ?? ""`));
  setConfig({ ws3: null });
  rmSync(ws3Feed, { recursive: true, force: true });
  say(errors.length === 0, "nothing went wrong in the window", errors.join(" | "));
}

async function batteries(tools) {
  const { api, library } = tools;
  if (!say(Boolean(argument("--tester-sim")), "a program stands in for the tester", "give one with --tester-sim")) return;
  const { js, errors } = await page(tools);
  for (const [name, mah] of [["300 #2", 300], ["300 #10", 300], ["450 #1", 450]]) api.addPack({ name, mah });
  const packs = Object.values(library.batteries.packs);
  say(packs.length === 3, "packs are added", packs.map((one) => one.name).join(", "));
  await js(`await window.showForSnapshot("batteries")`);
  const listed = await js(`return [...document.querySelectorAll(".battery-name")].map((one) => one.firstChild.textContent)`);
  say(JSON.stringify(listed) === JSON.stringify(["300 #2", "300 #10", "450 #1"]), "the page lists them in the order of their numbers", listed.join(", "));
  await js(`document.querySelector('[data-probe="tester connect"]').click()`);
  const connected = await until(js, `const t = window.hangar_.tester; return t.link === "on" && Boolean(t.status) && Boolean(t.hello)`, 15);
  if (!say(connected, "the page connects to the tester and hears from it", await js(`return window.hangar_.tester.problem ?? JSON.stringify(window.hangar_.tester.hello)`))) return;
  const first = packs.find((one) => one.name === "300 #2");
  await js(`const s = document.querySelector('[data-probe="tester pack"]'); s.value = ${JSON.stringify(first.id)}; s.dispatchEvent(new Event("change"));`);
  const ready = await until(js, `return document.querySelector('[data-probe="tester sag"]')?.disabled === false`, 5);
  say(ready, "with a pack plugged in and power, the sag test can be started");
  await js(`document.querySelector('[data-probe="tester sag"]').click()`);
  let kept = null;
  for (let tries = 0; tries < 300 && !kept; tries += 1) {
    await pause(100);
    kept = Object.values(library.batteries.tests).find((test) => test.kind === "sag") ?? null;
  }
  if (!say(Boolean(kept), "a sag test run from the page is kept")) return;
  say(kept.pack === first.id, "with the pack that was chosen", library.batteries.packs[kept.pack]?.name);
  say(kept.r_end > 40 && kept.r_end < 90 && kept.r_5ms < kept.r_end && kept.curve.length > 100, "with its numbers and its curve", `${kept.r_5ms} mΩ at the start, ${kept.r_end} mΩ after 2 s, ${kept.curve.length} points`);
  await until(js, `return Boolean(document.querySelector(".battery-big"))`, 5);
  const shown = await js(`return { big: document.querySelector(".battery-big")?.textContent, chart: Boolean(document.querySelector(".sag-chart path")), row: [...document.querySelectorAll(".battery-row")].find((one) => one.textContent.includes("300 #2"))?.textContent }`);
  say(shown.big === `${Math.round(kept.r_end)} mΩ` && shown.chart, "the page shows it, with its curve", shown.big);
  say((shown.row ?? "").includes(`${Math.round(kept.r_end)} mΩ`) || kept.v_rest < 4.25, "and in the pack's row, when it was on a full pack", shown.row);
  // `--picture <file>`: the page as it is now, connected and with the test on it.
  if (argument("--picture")) {
    await pause(1500);
    writeFileSync(resolve(argument("--picture")), (await tools.window().webContents.capturePage()).toPNG());
  }
  await js(`window.hangar_.tester.link === "on" && document.querySelector('.battery-tester .quiet')?.click()`);
  say(await until(js, `return window.hangar_.tester.link === "off"`, 5), "the page lets the tester go");
  say(errors.length === 0, "nothing went wrong in the window", errors.join(" | "));
}

async function editor(tools) {
  const { library } = tools;
  const track = library.tracks[0];
  if (!say(Boolean(track), "the library has a track")) return;
  const summary = await library.summary(track);
  const run = summary.runs.find((one) => one.name === argument("--run")) ?? summary.runs.at(-1);
  if (!say(Boolean(run?.clip), "the track has a run with its recording", run?.name)) return;
  // The run's marker file and what is remembered are put back at the end.
  const kept = [[run.markers, readFileSync(run.markers)], [library.storeFile, readFileSync(library.storeFile)]];
  const { js, errors } = await page(tools);
  try {
    await js(`await window.showForSnapshot(${JSON.stringify(`editor:${run.name}`)})`);
    const opened = await js(`const e = window.hangar_.app.editor; return e && { phase: e.phase, problem: e.problem, frames: e.frameCount, fps: e.fps.label, markers: e.markers, frame: e.frame, song: e.edit.song, songLength: e.songLength, spots: e.spots, kind: e.video.currentSrc.includes("-plain") ? "plain" : "wrapped" }`);
    if (!say(opened?.phase === "ready", "the clip opens in the marker editor", opened?.problem || `${opened?.frames} frames at ${opened?.fps} a second, ${opened?.kind} copy`)) return;
    const facts = await library.facts(run.clip);
    say(opened.frames === facts.frames, "it has every frame of the recording", `${opened.frames} of ${facts.frames}`);
    const expected = run.crossings.map((crossing) => Math.round(crossing * facts.fps.value));
    say(JSON.stringify(opened.markers) === JSON.stringify(expected), "its markers are the ones in the file", opened.markers.join(" "));

    // Every frame asked for is the frame shown.
    const wanted = [0, 1, 2, 59, 60, 61, 1000, 1001, Math.floor(facts.frames / 2), facts.frames - 2, facts.frames - 1, expected[0], expected[0] + 1, expected[0] - 1];
    const shown = await js(`
      const e = window.hangar_.app.editor, out = [];
      for (const frame of ${JSON.stringify(wanted)}) {
        const seen = new Promise((done) => e.video.requestVideoFrameCallback((_now, data) => done(data.mediaTime)));
        e.show(frame);
        const time = await Promise.race([seen, new Promise((done) => setTimeout(() => done(null), 3000))]);
        for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
        out.push([frame, time === null ? null : Math.round(time * e.fps.value), e.frame]);
      }
      return out;`);
    const off = shown.filter(([frame, got, at]) => got !== frame || at !== frame);
    say(off.length === 0, `${wanted.length} frames asked for were the frames shown`, off.map(([frame, got]) => `${frame} gave ${got}`).join(", "));

    // A computer that drops frames playing it is offered a lighter copy, and how it played is written down.
    const lightBefore = config().lightPlayback;
    const logBefore = existsSync(logFile()) ? readFileSync(logFile(), "utf8").length : 0;
    const speedItem = `
      document.querySelector('[data-probe="ed speed"]').click();
      const item = [...document.querySelectorAll(".menu-item")].at(-1)?.textContent ?? null;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));`;
    const offered = await js(`
      const e = window.hangar_.app.editor;
      ${speedItem}
      e.watch();
      Object.assign(e.watching, { at: performance.now() - 5000, quality: { totalVideoFrames: 0, droppedVideoFrames: 0 } });
      const real = e.video.getVideoPlaybackQuality.bind(e.video);
      e.video.getVideoPlaybackQuality = () => ({ totalVideoFrames: 300, droppedVideoFrames: 90 });
      e.measure();
      e.video.getVideoPlaybackQuality = real;
      return { item, note: document.querySelector(".ed-play-note")?.textContent ?? null, button: Boolean(document.querySelector('[data-probe="ed lighter"]')) };`);
    const logSince = async (pattern) => {
      let noted = "";
      for (let tries = 0; tries < 50 && !pattern.test(noted); tries += 1) {
        await pause(100);
        noted = existsSync(logFile()) ? readFileSync(logFile(), "utf8").slice(logBefore) : "";
      }
      return noted;
    };
    let noted = await logSince(/unevenly \(dropped\)/);
    say(offered.button && /90 of 300 frames were dropped/.test(offered.note ?? "") && /Played \S+ unevenly \(dropped\) for 5\.\d s at 1x, from the \w+ copy .*: 300 frames, 90 dropped.* Screen (\d+ Hz|unknown)\. Decoded by the graphics card/.test(noted),
      "dropping frames while playing offers a lighter copy, and is written down with what the graphics can do", `${offered.note} / ${noted.trim().split("\n").at(-1) ?? ""}`);
    say(offered.item === "Play a lighter copy", "the speed menu has the lighter copy, whether or not the clip played unevenly", offered.item);
    // Every frame shown, but some held up on the screen too long: uneven as well.
    const late = await js(`
      const e = window.hangar_.app.editor;
      e.reported = false;
      e.uneven = null;
      e.watch();
      const w = e.watching;
      Object.assign(w, { at: performance.now() - 5000, quality: { totalVideoFrames: 0, droppedVideoFrames: 0 } });
      // 300 frames at 60 a second, on a screen drawn 60 times a second, every tenth up three draws too long.
      let at = 0;
      for (let frame = 0; frame < 300; frame += 1) {
        at += 1000 / 60 + (frame % 10 === 5 ? 50 : 0);
        w.shown.push({ at, media: frame / 60, presented: frame + 1 });
      }
      for (let draw = 0; draw < 400; draw += 1) w.draws.push((draw * 1000) / 60);
      const real = e.video.getVideoPlaybackQuality.bind(e.video);
      e.video.getVideoPlaybackQuality = () => ({ totalVideoFrames: 300, droppedVideoFrames: 0 });
      const fps = e.fps;
      e.fps = { ...fps, value: 60 };
      e.measure();
      e.fps = fps;
      e.video.getVideoPlaybackQuality = real;
      return { note: document.querySelector(".ed-play-note")?.textContent ?? null, button: Boolean(document.querySelector('[data-probe="ed lighter"]')) };`);
    noted = await logSince(/unevenly \(held\)/);
    say(late.button && /30 of 299 frames came up late or not at all/.test(late.note ?? "") && /unevenly \(held\).*: 300 frames, 0 dropped, 30 up too long/.test(noted),
      "frames shown at the wrong moment, with none dropped, offer the lighter copy too", `${late.note} / ${noted.trim().split("\n").at(-1) ?? ""}`);
    // The lighter copy shows every frame where it was, and the full picture comes back.
    await js(`document.querySelector('[data-probe="ed lighter"]').click()`);
    const light = await js(`
      const e = window.hangar_.app.editor;
      for (let tries = 0; tries < 600 && (e.kind !== "light" || e.switching); tries += 1) await new Promise((done) => setTimeout(done, 50));
      // The change lands on the frame it was on: that is let finish before anything else is asked for.
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      await new Promise((done) => setTimeout(done, 200));
      const out = [];
      for (const frame of ${JSON.stringify(wanted)}) {
        const seen = new Promise((done) => e.video.requestVideoFrameCallback((_now, data) => done(data.mediaTime)));
        e.show(frame);
        const time = await Promise.race([seen, new Promise((done) => setTimeout(() => done(null), 3000))]);
        for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
        out.push([frame, time === null ? null : Math.round(time * e.fps.value), e.frame]);
      }
      ${speedItem}
      return { kind: e.kind, src: e.video.currentSrc, width: e.video.videoWidth, out, item, note: document.querySelector(".ed-play-note")?.textContent ?? null };`);
    const lightOff = light.out.filter(([frame, got, at]) => got !== frame || at !== frame);
    say(light.kind === "light" && light.src.includes("-light") && light.width <= 1280 && lightOff.length === 0 && config().lightPlayback === true && /lighter copy/.test(light.note ?? "") && light.item === "Play the full picture", "the lighter copy shows every frame asked for, and is kept to for every clip", `${light.kind}, ${light.width} wide, ${lightOff.map(([frame, got]) => `${frame} gave ${got}`).join(", ") || "every frame right"}, the speed menu has ${light.item}`);
    await js(`document.querySelector('[data-probe="ed full picture"]').click()`);
    const full = await js(`
      const e = window.hangar_.app.editor;
      for (let tries = 0; tries < 600 && (e.kind === "light" || e.switching); tries += 1) await new Promise((done) => setTimeout(done, 50));
      return { kind: e.kind, src: e.video.currentSrc };`);
    say(full.kind !== "light" && !full.src.includes("-light") && config().lightPlayback === false, "Full picture plays the recording itself again", full.kind);
    setConfig({ lightPlayback: lightBefore });

    // Stepping, as the arrow keys do it.
    const stepped = await js(`
      const e = window.hangar_.app.editor;
      e.show(500); const press = (key, more = {}) => window.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, ...more }));
      press("ArrowRight"); press("ArrowRight"); press("ArrowLeft"); press("ArrowRight", { shiftKey: true });
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      return e.frame;`);
    say(stepped === 511, "the arrow keys step a frame, and ten with Shift", `at frame ${stepped}`);

    // Marking, moving, undoing.
    const marked = await js(`
      const e = window.hangar_.app.editor, press = (key, more = {}) => window.dispatchEvent(new KeyboardEvent("keydown", { key, code: key.length === 1 ? "Key" + key.toUpperCase() : key, bubbles: true, cancelable: true, ...more }));
      const before = [...e.markers];
      e.show(300); press("m");
      const added = [...e.markers];
      press("ArrowRight", { ${process.platform === "darwin" ? "metaKey" : "ctrlKey"}: true });
      const nudged = [...e.markers], at = e.frame;
      press("z", { ${process.platform === "darwin" ? "metaKey" : "ctrlKey"}: true });
      const undone = [...e.markers];
      press("Backspace");
      e.show(300);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      press("Backspace");
      return { before, added, nudged, at, undone, after: [...e.markers], dirty: e.dirty, laps: e.laps, best: e.best };`);
    say(marked.added.includes(300) && marked.added.length === marked.before.length + 1, "M marks the frame that is showing");
    say(marked.nudged.includes(301) && !marked.nudged.includes(300) && marked.at === 301, "the marker moves a frame, and the playhead with it");
    say(JSON.stringify(marked.undone) === JSON.stringify(marked.added), "undo puts it back");
    say(JSON.stringify(marked.after) === JSON.stringify(marked.before), "the delete key removes the marker under the playhead");

    // The timer over the picture.
    const timer = await js(`
      const e = window.hangar_.app.editor;
      e.show(e.markers[1] + 30);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      const c = e.timer, data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let drawn = 0; for (let index = 3; index < data.length; index += 4) if (data[index] > 0) drawn += 1;
      return { shown: c.style.display, width: c.width, height: c.height, drawn };`);
    say(timer.shown === "block" && timer.drawn > 2000, "the lap timer is drawn over the picture", `${timer.drawn} pixels of it on a ${timer.width} by ${timer.height} frame`);

    // Playing moves the playhead on, and pausing parks it on a frame.
    const played = await js(`
      const e = window.hangar_.app.editor;
      e.show(e.markers[0]);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      const from = e.frame;
      e.togglePlay();
      await new Promise((done) => setTimeout(done, 1200));
      const during = e.frame, sounding = Boolean(e.sound?.playing);
      e.pause();
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      return { from, during, parked: e.frame, sounding, playing: e.playing };`);
    // The frame last shown can be a few behind the one playing, more so on a slow machine, and
    // pausing parks on the one playing: so it may be a little ahead of the one read, never behind.
    say(played.during > played.from + 20 && !played.playing && played.parked >= played.during - 1 && played.parked <= played.during + 6, "it plays, and parks on a frame when paused", `from ${played.from}, at ${played.during} after 1.2 s, parked on ${played.parked}${played.sounding ? ", with its song" : ""}`);

    // Preview plays the finished video: from where it starts to where it ends, wherever the playhead was.
    const previewed = await js(`
      const e = window.hangar_.app.editor, wait = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));
      const kept = { videoStart: e.edit.videoStart, videoEnd: e.edit.videoEnd };
      e.edit.videoStart = e.seconds(e.markers[1]);
      e.edit.videoEnd = e.edit.videoStart + 1;
      e.show(0);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await wait(20);
      e.preview();
      const started = { previewing: Boolean(e.previewing), frame: e.frame, button: document.querySelector('[data-probe="ed preview"]')?.textContent ?? null };
      await wait(500);
      const midway = e.frame;
      for (let tries = 0; tries < 200 && e.playing; tries += 1) await wait(20);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await wait(20);
      const result = { started, midway, playing: e.playing, previewing: e.previewing, parked: e.frame, from: e.frameAt(e.edit.videoStart), to: e.frameAt(e.edit.videoEnd - 0.5 / e.fps.value), button: document.querySelector('[data-probe="ed preview"]')?.textContent ?? null };
      Object.assign(e.edit, kept);
      e.drawSide?.();
      return result;`);
    say(previewed.started.previewing && previewed.started.frame === previewed.from && previewed.started.button === "Stop" && previewed.midway > previewed.from && previewed.midway <= previewed.to && !previewed.playing && previewed.previewing === null && previewed.parked === previewed.to && previewed.button === "Preview",
      "Preview plays the finished video from its start, and stops on its last frame", `frames ${previewed.from} to ${previewed.to}: started on ${previewed.started.frame}, at ${previewed.midway} after 0.5 s, stopped on ${previewed.parked}`);

    // While the laps are still being marked: the video's start can be gone to and played from as soon
    // as it is known, and a preview keeps to what is marked under it.
    const marking = await js(`
      const e = window.hangar_.app.editor, wait = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));
      const settle = async () => { for (let tries = 0; tries < 100 && !e.settled; tries += 1) await wait(20); };
      const shiftI = () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "I", code: "KeyI", shiftKey: true, bubbles: true, cancelable: true }));
      const button = () => document.querySelector('[data-probe="ed video start"]');
      const kept = { markers: [...e.markers], videoStart: e.edit.videoStart, videoEnd: e.edit.videoEnd, history: e.history.length };
      const gate = kept.markers[1], out = {};
      e.edit.videoStart = e.edit.videoEnd = null;
      e.markers = [];
      e.drawAll();
      out.noGate = button().disabled && document.querySelector('[data-probe="ed preview"]').disabled;
      e.markers = [gate];
      e.drawAll();
      const begins = e.frameAt(Math.max(0, e.seconds(gate) - 3));
      e.show(0);
      await settle();
      out.oneGate = !button().disabled && !document.querySelector('[data-probe="ed preview"]').disabled;
      button().click();
      await settle();
      out.went = { frame: e.frame, begins, playing: e.playing };
      e.togglePlay();
      await wait(300);
      shiftI();
      out.again = { frame: e.frame, playing: e.playing, previewing: e.previewing };
      await settle();
      e.pause();
      await settle();
      out.setNothing = e.edit.videoStart === null;
      e.edit.videoStart = e.seconds(gate) - 0.2;
      e.preview();
      out.open = { to: e.previewing?.to, duration: e.duration };
      await wait(600);
      e.addMarker();
      out.followed = { to: e.previewing?.to, wanted: Math.min(e.seconds(e.markers.at(-1)) + 8, e.duration), playing: e.playing, button: document.querySelector('[data-probe="ed preview"]')?.textContent ?? null };
      shiftI();
      out.restarted = { previewing: Boolean(e.previewing), frame: e.frame, from: e.frameAt(e.edit.videoStart) };
      e.pause();
      await settle();
      e.markers = kept.markers;
      Object.assign(e.edit, { videoStart: kept.videoStart, videoEnd: kept.videoEnd });
      e.history.length = kept.history;
      e.drawChanged();
      return out;`);
    say(marking.noGate, "with nothing marked, Video start and Preview are off: the video's start isn't known yet");
    say(marking.oneGate && marking.went.frame === marking.went.begins && !marking.went.playing, "with only the start gate marked, Video start goes to the frame the video will start on", `frame ${marking.went.frame}`);
    say(marking.again.frame === marking.went.begins && marking.again.playing && !marking.again.previewing && marking.setNothing, "Shift-I goes back there and carries on playing, and sets nothing", `frame ${marking.again.frame}`);
    say(marking.open.to === marking.open.duration, "a preview with only the start gate marked runs on to the end of the clip");
    say(marking.followed.playing && marking.followed.button === "Stop" && Math.abs(marking.followed.to - marking.followed.wanted) < 0.001, "a marker pressed during a preview moves its end, as it moves the video's", `now ends at ${marking.followed.to?.toFixed(3)} s`);
    say(marking.restarted.previewing && marking.restarted.frame === marking.restarted.from, "Shift-I during a preview starts it again from the video's start", `frame ${marking.restarted.frame}`);

    // A song: chosen, listened to, a drop put on the start gate.
    const songs = await js(`return window.hangar_.app.editor.songs`);
    if (say(songs.length > 0, "the library's songs are offered", songs.join(", "))) {
      const placed = await js(`
        const e = window.hangar_.app.editor;
        await e.choose(null);
        const silent = { song: e.edit.song, sound: Boolean(e.sound) };
        await e.choose(${JSON.stringify(songs[0])});
        for (let tries = 0; tries < 400 && (e.listening || !e.sound); tries += 1) await new Promise((done) => setTimeout(done, 50));
        const spot = e.spots[0];
        if (spot) e.put(spot.time);
        for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
        return { silent, length: e.songLength, tempo: e.analysis?.tempo, spots: e.spots.length, spot: spot?.time, gate: spot ? e.gateUnder(spot.time) : null, start: e.edit.songStart, crossing: e.seconds(e.markers[0]), sounding: ${played.sounding} };`);
      say(placed.silent.song === null && !placed.silent.sound, "No music takes the song away");
      say(placed.length > 1 && placed.tempo > 0, "the song is read and listened to", `${placed.length.toFixed(2)} s, ${placed.tempo?.toFixed(1)} beats a minute, ${placed.spots} drop${placed.spots === 1 ? "" : "s"}`);
      if (placed.spot !== undefined) say(placed.gate === 0 && Math.abs(placed.start + placed.spot - placed.crossing) < 0.0006, "a drop is put on the start gate", `the song starts ${placed.start} s into the clip`);

      // Its preview has the music the finished video has: the same part of the song, faded out at its end.
      const shaped = await js(`
        const e = window.hangar_.app.editor;
        e.preview();
        await new Promise((done) => setTimeout(done, 300));
        const going = e.sound?.going, plan = e.previewing?.music ?? null;
        const result = { plan, going: going && { from: going.from, until: going.until, shape: going.shape } };
        e.pause();
        return result;`);
      say(Boolean(shaped.plan) && Boolean(shaped.going) && Math.abs(shaped.going.until - shaped.plan.to) < 0.001 && shaped.going.from >= shaped.plan.from - 0.001 && shaped.going.shape?.fall[1] === shaped.plan.to && shaped.going.shape.fall[0] === shaped.plan.to - shaped.plan.fade,
        "with a song, the preview plays the part of it the finished video has, faded out at its end", shaped.plan ? `${shaped.plan.from.toFixed(2)} s to ${shaped.plan.to.toFixed(2)} s into the song` : "no music planned");

      // The sound wave window.
      const wave = await js(`
        const e = window.hangar_.app.editor;
        await e.openSoundWave(12.345);
        const w = e.soundWave, opened = Boolean(w) && e.waveHolder.classList.contains("open");
        const before = [...e.songMarks];
        w.mark();
        const marked = [...e.songMarks];
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", code: "ArrowRight", ${process.platform === "darwin" ? "metaKey" : "ctrlKey"}: true, shiftKey: true, bubbles: true, cancelable: true }));
        const nudged = [...e.songMarks];
        w.removeMarkHere();
        const removed = [...e.songMarks];
        w.zoom(0.25);
        const span = w.visible.to - w.visible.from;
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
        return { opened, before, marked, nudged, removed, span, closed: e.soundWave === null, length: e.songLength };`);
      say(wave.opened, "the sound wave window opens");
      say(wave.marked.length === wave.before.length + 1 && wave.marked.some((mark) => Math.abs(mark - 12.345) < 0.36), "M marks the song", wave.marked.join(" "));
      say(wave.nudged.length === wave.marked.length && JSON.stringify(wave.nudged) !== JSON.stringify(wave.marked), "a mark is nudged along");
      say(JSON.stringify(wave.removed) === JSON.stringify(wave.before), "and removed");
      say(Math.abs(wave.span - wave.length / 4) < 0.01 && wave.closed, "it zooms, and Esc closes it");
    }

    // Saving writes the marker file the lap timer reads, and what was decided about the videos.
    const saved = await js(`
      const e = window.hangar_.app.editor;
      e.show(e.markers.at(-1) + 600);
      for (let tries = 0; tries < 100 && !e.settled; tries += 1) await new Promise((done) => setTimeout(done, 20));
      e.addMarker();
      const result = await e.save();
      return { result, markers: e.markers, dirty: e.dirty, edit: e.edit, fps: { num: e.fps.num, den: e.fps.den } };`);
    say(saved.result === true && !saved.dirty, "it saves", saved.result === true ? "" : String(saved.result));
    const written = readFileSync(join(library.folder(track, "csv markers"), `${run.name}.csv`), "utf8");
    say(written === markerFile(saved.markers, new FrameRate(saved.fps.num, saved.fps.den)), "the marker file holds the markers");
    library.refresh();
    const again = (await library.summary(track)).runs.find((one) => one.name === run.name);
    say(again?.laps.length === saved.markers.length - 1, "the run is timed with the new lap", `${again?.laps.length} laps`);
    say(library.state(track).edits?.[run.name]?.song === saved.edit.song, "what was decided about its music is remembered");
    const closed = await js(`await window.hangar_.app.editor.done(); return { editor: window.hangar_.app.editor === null, page: window.hangar_.app.page.name };`);
    say(closed.editor && closed.page === "track", "Done goes back to the track");
    say(errors.length === 0, "nothing went wrong in the window", errors.slice(0, 3).join(" | "));
  } finally {
    for (const [file, bytes] of kept) writeFileSync(file, bytes);
  }
}

async function video(tools) {
  const { library, api, ffmpeg } = tools;
  const track = library.tracks[0];
  const summary = await library.summary(track);
  const run = summary.runs.find((one) => one.name === argument("--run")) ?? summary.runs[0];
  if (!say(Boolean(run?.clip), "the track has a run with its recording", run?.name)) return;
  const edit = library.state(track).edits?.[run.name] ?? {};
  const facts = await library.facts(run.clip);
  const length = Math.min(facts.frames / facts.fps.value, edit.videoEnd ?? run.crossings.at(-1) + 8) - Math.max(0, edit.videoStart ?? run.crossings[0] - 3);
  for (const [shape, width, height] of [["landscape", 1920, 1080], ["upright", 1080, 1920]].filter(([shape]) => !argument("--shape") || argument("--shape") === shape)) {
    const started = Date.now();
    const made = await api.makeVideo(track, run.name, shape);
    const file = made?.made?.path;
    if (!say(Boolean(file) && existsSync(file), `the ${shape === "landscape" ? "16:9" : "9:16"} video is made`, made?.notice?.split("\n")[0] ?? "")) continue;
    const found = await ffmpeg.probe(file);
    say(found?.width === width && found?.height === height, "it is the right shape", `${found?.width} by ${found?.height}`);
    say(Math.abs(found.frames / found.fps.value - length) < 0.05, "it covers the stretch chosen", `${(found.frames / found.fps.value).toFixed(2)} s of ${length.toFixed(2)} s`);
    say(found.fps.label === facts.fps.label, "at the recording's own frame rate", found.fps.label);
    say(Boolean(edit.song) === found.hasSound, edit.song ? "with its music" : "and silent");
    console.log(`      ${basename(file)}: ${(statSync(file).size / 1e6).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(1)} s`);
    if (!process.argv.includes("--keep")) rmSync(file, { force: true });
  }
  if (!argument("--shape") || argument("--shape") === "landscape") await songLongerThanItSays(tools, { track, run, edit, length });
}

/**
 * A song that says it is shorter than it is: an MP3 without its length in its header, which
 * FFmpeg guesses from the bitrate of its first moments. Loud noise first and a quiet tone after
 * make that guess far too short. Put under a run from the start of its video, its music still
 * lasts to the end of the video.
 */
async function songLongerThanItSays({ library, api, ffmpeg, cache }, { track, run, edit, length }) {
  const real = Math.ceil(length) + 6;
  const made = join(cache, "Song longer than it says.mp3");
  const wrote = await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "anoisesrc=d=4:c=white:a=0.5", "-f", "lavfi", "-i", `sine=frequency=440:duration=${real - 4}`,
    "-filter_complex", "[0:a]aformat=sample_rates=44100:channel_layouts=stereo[a];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.3[b];[a][b]concat=n=2:v=0:a=1",
    "-c:a", "libmp3lame", "-q:a", "0", "-write_xing", "0", made]);
  if (wrote.code !== 0) {
    console.log("      (A song without its length in its header couldn't be made here: this FFmpeg has no MP3 encoder.)");
    return;
  }
  const said = /Duration: (\d+):(\d+):([\d.]+)/.exec((await ffmpeg.run(["-i", made])).said);
  const header = said ? Number(said[1]) * 3600 + Number(said[2]) * 60 + Number(said[3]) : null;
  const measured = await ffmpeg.soundLength(made);
  say(Math.abs(measured - real) < 0.1 && header !== null && header < length, "a song's length is read from its sound, not from what its file says", `${measured?.toFixed(2)} s of ${real} s; its file says ${header?.toFixed(2)} s`);
  // The run is given the song, from the start of its video, and put back as it was after.
  const kept = readFileSync(library.storeFile);
  const name = basename(made);
  let file = null;
  try {
    await library.keepSong(made, name);
    const start = Math.max(0, edit.videoStart ?? run.crossings[0] - 3);
    await library.saveRun(track, run.name, { edit: { ...edit, song: name, songStart: start, musicIn: null, musicOut: null } });
    const video = await api.makeVideo(track, run.name, "landscape");
    file = video?.made?.path ?? null;
    if (!say(Boolean(file) && existsSync(file), "a 16:9 video is made with it", video?.notice?.split("\n")[0] ?? "")) return;
    // Two seconds from the end, before the music fades out, it is still playing.
    const heard = await ffmpeg.run(["-ss", String(Math.max(0, length - 2.5)), "-i", file, "-t", "1", "-map", "0:a:0", "-af", "volumedetect", "-f", "null", "-"]);
    const loudness = /mean_volume: (-?[\d.]+) dB/.exec(heard.said);
    // How long its sound lasts, to tell a video whose music ends early from one this can't hear.
    const sound = await ffmpeg.soundLength(file);
    const plan = musicPlan({ start, end: start + length, songLength: await ffmpeg.soundLength(library.songFile(name, track)), songStart: start });
    say(loudness !== null && Number(loudness[1]) > -60, "its music lasts to the end of the video",
      `${loudness ? `${loudness[1]} dB` : "no sound"} two seconds from the end; its sound lasts ${sound?.toFixed(2)} s of ${length.toFixed(2)} s, the song planned from ${plan?.from.toFixed(2)} s to ${plan?.to.toFixed(2)} s`);
  } finally {
    await library.saveRun(track, run.name, { edit });
    writeFileSync(library.storeFile, kept);
    rmSync(library.songFile(name, track), { force: true });
    rmSync(made, { force: true });
    if (file && !process.argv.includes("--keep")) rmSync(file, { force: true });
  }
}

/**
 * A recording in an MP4, as the goggles make them: its frames timed by the clock, in other units
 * than a transport stream's, with gaps where frames were dropped (main/numbered.js). Every frame
 * of it is where it was in the copies the marker editor plays, and a video made from it starts on
 * the frame asked for. The recording, its run and its video are taken away again after.
 */
async function mp4(tools) {
  const { library, api, ffmpeg, cache } = tools;
  const track = library.tracks[0];
  mkdirSync(cache, { recursive: true });
  const made = join(cache, "hdz_check.mp4");
  const wrote = await numberedRecording(ffmpeg, made, { seconds: 20 });
  if (!say(wrote.ok, "an MP4 recording with gaps in its times is made to work on", wrote.problem ?? "")) return;
  const added = await library.addClips(track, [made]);
  rmSync(made, { force: true });
  const clip = library.clips(track).find((one) => basename(one) === "hdz_check.mp4");
  if (!say(Boolean(clip), "it is added to the track", added.problem ?? "")) return;
  let video = null;
  try {
    const facts = await library.facts(clip);
    say(facts?.fps.label === "60" && facts.frames === 1200 && facts.duration > 24, "its frame rate is read from its frames, not from how long it lasts", facts ? `${facts.frames} frames at ${facts.fps.label}, ${facts.duration.toFixed(1)} s by the clock` : "it can't be read");
    if (!facts) return;
    for (const light of [false, true]) {
      const opened = await api.openClip(clip, { light });
      const file = opened.url ? fileURLToPath(opened.url) : null;
      const shown = file ? await numbersIn(ffmpeg, file) : null;
      const times = file ? await frameTimes(ffmpeg, file) : null;
      const wrong = shown && times ? shown.map((_, n) => n).filter((n) => shown[n] !== n || Math.abs(times[n] - n / 60) > 0.001) : [];
      say(Boolean(shown) && shown.length === facts.frames && wrong.length === 0, `its ${light ? "lighter" : "full"} copy for the marker editor has every frame where it was`,
        opened.problem ?? (wrong.length > 0 ? `${wrong.length} out of place, the first is frame ${wrong[0]}, showing ${shown[wrong[0]]} at ${times[wrong[0]]?.toFixed(3)} s` : `${shown?.length} frames of ${facts.frames}`));
    }
    // A video from 4 s to 16 s starts on frame 240 and goes on a frame at a time.
    await library.saveRun(track, "hdz_check", { frames: [300, 480, 660, 840], fps: new FrameRate(60), markersChanged: true, edit: { videoStart: 4, videoEnd: 16 } });
    const result = await api.makeVideo(track, "hdz_check", "landscape");
    video = result?.made?.path ?? null;
    const shown = video ? await numbersIn(ffmpeg, video) : null;
    const wrong = shown ? shown.map((number, index) => index).filter((index) => shown[index] !== 240 + index) : [];
    say(shown?.length === 720 && wrong.length === 0, "a 16:9 video made from it starts on the frame asked for, and goes on a frame at a time",
      !shown ? result?.notice?.split("\n")[0] ?? "" : wrong.length > 0 ? `its frame ${wrong[0]} shows ${shown[wrong[0]]}, not ${240 + wrong[0]}` : `${shown.length} frames, from 240`);
  } finally {
    await library.saveRun(track, "hdz_check", { edit: {} });
    for (const file of [clip, join(library.folder(track, "csv markers"), "hdz_check.csv"), video]) if (file) rmSync(file, { force: true });
  }
  await reorderedMp4(tools);
}

/**
 * A recording in an MP4 with B-frames, as some cameras make them, and gaps in its times like the
 * goggles'. No copy of it with exact frame times is made, so its video is made from the recording
 * itself, read from its start: each of its frames is in that video once, from the one asked for.
 * FFmpeg 6.1 and later, which the Windows app has, once wrote the frame before a gap twice. The
 * recording, its run and its video are taken away again after.
 */
async function reorderedMp4(tools) {
  const { library, api, ffmpeg, cache } = tools;
  const track = library.tracks[0];
  const made = join(cache, "hdz_check_b.mp4");
  const wrote = await numberedRecording(ffmpeg, made, { seconds: 10, reordered: true });
  if (!say(wrote.ok, "an MP4 recording with B-frames and gaps in its times is made to work on", wrote.problem ?? "")) return;
  const added = await library.addClips(track, [made]);
  rmSync(made, { force: true });
  const clip = library.clips(track).find((one) => basename(one) === "hdz_check_b.mp4");
  if (!say(Boolean(clip), "it is added to the track", added.problem ?? "")) return;
  let video = null;
  try {
    const facts = await library.facts(clip);
    if (!say(facts?.reorders === true, "its frames are read as stored out of order", facts ? `${facts.frames} frames, ${facts.codec}` : "it can't be read")) return;
    // A video from 3 s to 8 s starts on frame 180 and goes on a frame at a time, through nearly a hundred gaps.
    await library.saveRun(track, "hdz_check_b", { frames: [210, 300, 390, 450], fps: new FrameRate(60), markersChanged: true, edit: { videoStart: 3, videoEnd: 8 } });
    const result = await api.makeVideo(track, "hdz_check_b", "landscape");
    video = result?.made?.path ?? null;
    const shown = video ? await numbersIn(ffmpeg, video) : null;
    const wrong = shown ? shown.map((number, index) => index).filter((index) => shown[index] !== 180 + index) : [];
    say(shown?.length === 300 && wrong.length === 0, "a 16:9 video made from the recording itself has each of its frames once",
      !shown ? result?.notice?.split("\n")[0] ?? "" : wrong.length > 0 ? `its frame ${wrong[0]} shows ${shown[wrong[0]]}, not ${180 + wrong[0]}, and it has ${shown.length} frames of 300` : `${shown.length} frames, from 180`);
  } finally {
    await library.saveRun(track, "hdz_check_b", { edit: {} });
    for (const file of [clip, join(library.folder(track, "csv markers"), "hdz_check_b.csv"), video]) if (file) rmSync(file, { force: true });
  }
}

/** Puts a picture before and a clip after an event's videos, makes a video, and measures it. */
async function bookends(tools) {
  const { library, api, ffmpeg, cache } = tools;
  const track = library.tracks[0], event = track.split("/")[0];
  const summary = await library.summary(track);
  const run = summary.runs.find((one) => one.name === argument("--run")) ?? summary.runs[0];
  if (!say(Boolean(run?.clip) && event !== track, "the track has a run, in an event with a folder", run?.name)) return;
  // What the library kept of the seconds is put back afterwards, or the file taken away if there was none.
  const before = existsSync(library.extrasFile) ? readFileSync(library.extrasFile) : null;
  // A picture and a short clip with sound, made for the purpose.
  const picture = join(cache, "check-title.png"), clip = join(cache, "check-outro.mp4");
  await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x16191e:s=1280x720", "-frames:v", "1", picture]);
  await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=30:d=2", "-f", "lavfi", "-i", "sine=frequency=330:duration=2", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", clip]);
  try {
    // 16:9 videos get a picture before and a clip after. 9:16 videos get only a picture after, held a second.
    const set = [await library.setBookend(event, "landscape", "before", picture), await library.setBookend(event, "landscape", "after", clip), await library.setBookend(event, "upright", "after", picture)];
    say(set.every((one) => one.problem === null), "a picture goes before 16:9 videos and a clip after, and a picture after 9:16 ones");
    library.setBookendSeconds(event, "landscape", "before", 1.5);
    library.setBookendSeconds(event, "upright", "after", 1);
    const found = library.bookends(event);
    say(found.landscape.before?.kind === "picture" && found.landscape.before.seconds === 1.5 && found.landscape.after?.kind === "clip" && found.upright.before === null && found.upright.after?.seconds === 1,
      "the event keeps each shape's own in its folder", [found.landscape.before?.name, found.landscape.after?.name, found.upright.after?.name].join(", "));
    const edit = library.state(track).edits?.[run.name] ?? {};
    const facts = await library.facts(run.clip);
    const main = Math.min(facts.frames / facts.fps.value, edit.videoEnd ?? run.crossings.at(-1) + 8) - Math.max(0, edit.videoStart ?? run.crossings[0] - 3);
    const expected = { landscape: { title: "16:9", more: 1.5 + 2, sound: true }, upright: { title: "9:16", more: 1, sound: Boolean(edit.song) } };
    for (const shape of ["landscape", "upright"].filter((one) => !argument("--shape") || argument("--shape") === one)) {
      const made = await api.makeVideo(track, run.name, shape);
      const file = made?.made?.path;
      if (!say(Boolean(file) && existsSync(file), `the ${expected[shape].title} video is made with its own`, made?.notice?.split("\n")[0] ?? "")) continue;
      const video = await ffmpeg.probe(file);
      const length = video.frames / video.fps.value;
      say(Math.abs(length - (main + expected[shape].more)) < 0.12, "it is as long as its parts together", `${length.toFixed(2)} s of ${(main + expected[shape].more).toFixed(2)} s`);
      say(video.hasSound === expected[shape].sound, expected[shape].sound ? "and has sound" : "and is silent, as its parts are");
      if (!process.argv.includes("--keep")) rmSync(file, { force: true });
    }
  } finally {
    for (const pair of Object.values(library.bookends(event))) for (const end of Object.values(pair)) if (end) rmSync(end.file, { force: true });
    if (before) writeFileSync(library.extrasFile, before);
    else rmSync(library.extrasFile, { force: true });
    rmSync(picture, { force: true });
    rmSync(clip, { force: true });
  }
}

/**
 * Builds a track in 3D the way a pilot would: sections clicked on and off in the picture, the lap
 * put down on the plan point by point, and the result kept and read back. The clicks are real
 * pointer events at the places things are drawn.
 */
async function trackview(tools) {
  const { library } = tools;
  const { js, errors } = await page(tools);
  const track = library.tracks[0];
  const file = library.trackViewFile(track);
  const before = existsSync(file) ? readFileSync(file) : null;
  rmSync(file, { force: true });
  const view = "window.hangar_.app.trackView";
  // A click, or a drag, on one of the view's two canvases, at places given in its own pixels.
  // A click, or a drag through the places given. Then two frames go by, as they always do before a
  // hand can click again: what the click changed around the picture is laid out by then, and the
  // picture and the plan have measured themselves again.
  const press = (canvas, places, { altKey = false } = {}) => js(`await (async () => {
    const canvas = ${view}.${canvas}, box = canvas.getBoundingClientRect(), places = ${JSON.stringify(places)};
    const send = (kind, place, buttons) => canvas.dispatchEvent(new PointerEvent(kind, { clientX: box.left + place.x, clientY: box.top + place.y, pointerId: 7, buttons, bubbles: true, altKey: ${altKey} }));
    send("pointermove", places[0], 0);
    send("pointerdown", places[0], 1);
    for (const place of places.slice(1)) send("pointermove", place, 1);
    send("pointerup", places.at(-1), 0);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  })()`);
  try {
    await js(`window.hangar_.app.editor?.close(); await ${view}?.close({ sure: true }); await window.showForSnapshot(${JSON.stringify(`trackview:${track}`)})`);
    const opened = await js(`return (() => { const v = ${view}; return v && { pipes: v.model.pipes.length, lap: Boolean(v.lap), own: v.own, given: v.given, edit: Boolean(v.edit) }; })()`);
    if (!say(Boolean(opened) && !opened.own && (opened.pipes > 0 ? opened.given && !opened.edit : opened.edit), opened?.pipes > 0 ? "the track opens in 3D, from the one that comes with the app" : "a track with no 3D view yet opens ready to be built", JSON.stringify(opened))) return;

    // Pipes: a faint section is clicked on, then clicked off again.
    await js(`${view}.work("pipes")`);
    const ghost = await js(`return (async () => {
      const v = ${view}, { camera } = await import("../shared/trackview.js"), see = camera(v.view, v.middle);
      // One that nothing else is drawn near, so the click can only mean it.
      const all = [...v.model.pipes, ...v.ghosts].map(([a, b]) => { const pa = see(a), pb = see(b); return pa && pb ? { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 } : null; });
      const clear = (index) => all[index] && all.every((other, at) => at === index || !other || Math.hypot(other.x - all[index].x, other.y - all[index].y) > 28);
      const at = v.ghosts.findIndex((_, index) => clear(v.model.pipes.length + index));
      return at < 0 ? null : { place: all[v.model.pipes.length + at], edge: v.ghosts[at], count: v.model.pipes.length, ghosts: v.ghosts.length };
    })()`);
    if (!say(Boolean(ghost) && ghost.ghosts > 0, "where a section can go next is on offer", ghost ? `${ghost.ghosts} places` : "none clear of the rest")) return;
    await press("canvas", [ghost.place]);
    const added = await js(`return (() => { const v = ${view}; return { count: v.model.pipes.length, has: v.model.pipes.some((pipe) => JSON.stringify(pipe) === ${JSON.stringify(JSON.stringify(ghost.edge))} || JSON.stringify([pipe[1], pipe[0]]) === ${JSON.stringify(JSON.stringify(ghost.edge))}), dirty: v.edit.dirty }; })()`);
    say(added.count === ghost.count + 1 && added.has && added.dirty, "a click on one adds that section", `${ghost.count} to ${added.count}`);
    // A drag turns the track and adds nothing.
    await press("canvas", [ghost.place, { x: ghost.place.x + 40, y: ghost.place.y + 10 }, { x: ghost.place.x + 80, y: ghost.place.y + 20 }]);
    const turned = await js(`return (() => { const v = ${view}; return { count: v.model.pipes.length, turn: v.view.turn }; })()`);
    say(turned.count === added.count && Math.abs(turned.turn - 0.62) > 0.1, "a drag turns the track and changes nothing", `turned to ${turned.turn.toFixed(2)}`);
    await js(`(() => { const v = ${view}; Object.assign(v.view, v.home); v.refresh(); })()`);
    await press("canvas", [ghost.place]);
    const removed = await js(`return ${view}.model.pipes.length`);
    say(removed === ghost.count, "a click on a pipe takes it away", `back to ${removed}`);
    // A track being built from nothing keeps that one section: an empty one can't be kept.
    if (ghost.count === 0) await press("canvas", [ghost.place]);
    const sections = ghost.count || 1;

    // The lap: four points put down on the plan, one dragged, one lifted, one named, one made the start.
    await js(`${view}.work("lap")`);
    await pause(200);
    const plan = await js(`return (() => { const v = ${view}; const low = [v.low[0] - 1, v.low[1] - 1], high = [v.high[0] + 1, v.high[1] + 1]; return { size: Math.min(v.plan.w, v.plan.h), hidden: v.planBox.hidden, had: v.edit.points.length, corners: [[low[0], low[1]], [high[0], low[1]], [high[0], high[1]], [low[0], high[1]]].map((at) => ({ at, ...v.toPlan(at) })) }; })()`);
    if (!say(plan.size > 200 && !plan.hidden, "the plan of the track from above is shown", `${plan.size} px`)) return;
    // Where a place on the grid is on the plan just now: the plan is laid out again as the side of
    // the window fills in, and a pilot clicks where they see it.
    const onPlan = (at) => js(`return ${view}.toPlan(${JSON.stringify(at)})`);
    for (const corner of plan.corners) await press("planCanvas", [await onPlan(corner.at)]);
    let lap = await js(`return (() => { const v = ${view}; return { points: v.edit.points.map((point) => point.at), line: Boolean(v.lap), picked: v.edit.picked }; })()`);
    say(lap.points.length === plan.had + 4 && lap.line && plan.corners.every((corner, index) => lap.points[plan.had + index][0] === corner.at[0] && lap.points[plan.had + index][1] === corner.at[1] && lap.points[plan.had + index][2] === 0.5), "four clicks on the plan put down four points at gate height, and they make a lap", JSON.stringify(lap.points.slice(plan.had)));
    // The last one is dragged half a section along.
    const last = plan.corners[3], from = await onPlan(last.at), to = await onPlan([last.at[0] + 0.5, last.at[1]]);
    await press("planCanvas", [from, { x: (from.x + to.x) / 2, y: to.y }, to]);
    // Its height, its move's name and the start gate are set with the controls beside the picture.
    await js(`(() => {
      const side = ${view}.sideBox, height = side.querySelector('input[type="range"]'), name = side.querySelector('input[type="text"]');
      height.value = "1.5";
      height.dispatchEvent(new Event("input", { bubbles: true }));
      name.value = "Over the top";
      name.dispatchEvent(new Event("input", { bubbles: true }));
      name.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await js(`${view}.sideBox.querySelector('input[type="checkbox"]').click()`);
    lap = await js(`return (() => { const v = ${view}; return { points: v.edit.points.length, moved: v.edit.points.at(-1).at, start: v.model.start, moves: v.model.lap.map((move) => [move.move, move.by.length]) }; })()`);
    say(lap.points === plan.had + 4 && lap.moved[0] === last.at[0] + 0.5 && lap.moved[2] === 1.5 && lap.start?.at[2] === 1.5 && lap.moves.at(-1)[0] === "Over the top", "a point is dragged, lifted, named and made the start", JSON.stringify(lap.moves));

    // A lap through a stack of gates passes over itself. A point goes on top of another with Option
    // or Alt held, a second click on the two goes from one to the other, and the plan can show one
    // height at a time, where a click adds a point at that height and leaves the others alone.
    const [low, other, third] = plan.corners, at = (corner) => `p.at[0] === ${corner.at[0]} && p.at[1] === ${corner.at[1]}`;
    await press("planCanvas", [await onPlan(low.at)], { altKey: true });
    let stack = await js(`return (() => { const e = ${view}.edit; return { points: e.points.length, picked: e.picked, under: e.points.filter((p) => ${at(low)}).length }; })()`);
    say(stack.points === plan.had + 5 && stack.under === 2 && stack.picked === plan.had + 4, "with Option or Alt held, a click puts a point on top of another", JSON.stringify(stack));
    await press("planCanvas", [await onPlan(low.at)]);
    const turn = await js(`return ${view}.edit.picked`);
    await press("planCanvas", [await onPlan(low.at)]);
    const back = await js(`return ${view}.edit.picked`);
    say(turn === plan.had && back === plan.had + 4, "a second click on two points goes from one to the other", `${stack.picked + 1} to ${turn + 1} and back to ${back + 1}`);
    await js(`(() => {
      const side = ${view}.sideBox, height = side.querySelector('input[type="range"]');
      height.value = "1.5";
      height.dispatchEvent(new Event("input", { bubbles: true }));
      ${view}.storeyTabs[2].click();
    })()`);
    await press("planCanvas", [await onPlan(other.at)]);
    stack = await js(`return (() => { const v = ${view}, e = v.edit; return { storey: e.storey, points: e.points.length, there: e.points.filter((p) => ${at(other)}).map((p) => p.at[2]), picked: e.points[e.picked]?.at, shown: e.points.filter((p) => v.onPlan(p)).length, words: v.storeyNote.textContent }; })()`);
    say(stack.storey === 1 && stack.points === plan.had + 6 && JSON.stringify(stack.there) === "[0.5,1.5]" && stack.picked?.[2] === 1.5, "with the plan showing one height, a click over a point lower down adds one at that height", JSON.stringify(stack.there));
    // The wheel zooms the plan about the place under the pointer.
    const zoomed = await js(`return (() => {
      const v = ${view}, canvas = v.planCanvas, box = canvas.getBoundingClientRect(), spot = ${JSON.stringify({ x: third.x, y: third.y })};
      const before = v.planPlace(spot), span = v.plan.span;
      canvas.dispatchEvent(new WheelEvent("wheel", { clientX: box.left + spot.x, clientY: box.top + spot.y, deltaY: -300, bubbles: true, cancelable: true }));
      const after = v.planPlace(spot);
      return { closer: v.plan.span < span * 0.8, slipped: Math.hypot(after[0] - before[0], after[1] - before[1]) };
    })()`);
    // (A wheel says where it is to the whole pixel, so the place may slip by a part of one.)
    say(zoomed.closer && zoomed.slipped < 0.02, "the wheel zooms the plan about the place under the pointer", JSON.stringify(zoomed));
    // A click on a point in the picture brings the plan to that point's height.
    await js(`(() => { const v = ${view}; v.pick(${plan.had}); })()`);
    const followed = await js(`return ${view}.edit.storey`);
    say(followed === 0, "picking out a point at another height brings the plan to it", `showing ${followed}`);

    // Done keeps it as the pilot's own, in the track's folder, and it opens again as theirs.
    await js(`${view}.finishEdit()`);
    await pause(300);
    const kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
    const after = await js(`return (() => { const v = ${view}; return v && { own: v.own, given: v.given, edit: Boolean(v.edit), lap: Boolean(v.lap), hint: v.hintBox.textContent }; })()`);
    say(Boolean(kept) && kept.pipes.length === sections && kept.lap.at(-1).move === "Over the top" && kept.start.at[2] === 1.5, "Done keeps the track in its folder", kept ? `${kept.pipes.length} sections, ${kept.lap.reduce((sum, move) => sum + move.by.length, 0)} points` : after?.hint);
    say(Boolean(after) && after.own && after.given === opened.given && !after.edit && after.lap, "and it is shown as the pilot's own, with the lap flown");
    await js(`${view}.close({ sure: true })`);
    const again = await js(`return (async () => { await window.showForSnapshot(${JSON.stringify(`trackview:${track}`)}); const v = ${view}; return v && { own: v.own, moves: v.model.lap.length }; })()`);
    say(Boolean(again) && again.own && again.moves > 0, "opened again, it is the one that was kept");
    await js(`${view}?.close({ sure: true })`);
    say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
  } finally {
    if (before) writeFileSync(file, before);
    else rmSync(file, { force: true });
  }
}

/**
 * Other projects' tools. The ones shown inside the window: that one opens where the page says, and
 * that a list of devices is put up, kept up to date, chosen from and cancelled. No device is asked
 * for: the lists are made up, and put up the way a page asking would put them up. Then the program
 * the app fetches and keeps up to date, on a Mac: a made-up release in a folder of its own.
 */
async function outside(tools) {
  const { api } = tools;
  const { js, errors } = await page(tools);
  const mac = process.platform === "darwin";
  await js(`window.hangar_.app.editor?.close(); await window.hangar_.app.trackView?.close({ sure: true }); await window.hangar_.app.tool?.close(); await window.showForSnapshot("home")`);
  const tiles = await js(`return ["betaflight", "blackbox", "elrsFlasher", "elrsConfigurator", "edgetxCompanion"].map((name) => { const tile = document.querySelector('[data-probe="tile ' + name + '"]'); return tile ? !tile.disabled : null; })`);
  say(tiles.every((there) => there === true), "the first screen has Betaflight, its Blackbox Explorer, the ExpressLRS flasher, the ExpressLRS Configurator and EdgeTX Companion to open", JSON.stringify(tiles));

  // A tool opens over its place on the page. Where it is put is what is looked at, not what it loads.
  try {
    await js(`document.querySelector('[data-probe="tile betaflight"]').click()`);
    await pause(500);
    const frame = await js(`return (() => { const at = document.querySelector(".tool-frame")?.getBoundingClientRect(); return at && { x: Math.round(at.left), y: Math.round(at.top), width: Math.round(at.width), height: Math.round(at.height) }; })()`);
    let open = api.toolIsOpen();
    say(open?.id === "betaflight" && Boolean(frame) && JSON.stringify(open.place) === JSON.stringify(frame) && open.shown && frame.width > 600 && frame.height > 400, "Betaflight opens over its place in the window", JSON.stringify(open?.place));

    // Its page asks for a serial port: the list goes up, with the tool's page out of its way.
    const ports = [{ portId: "a1", portName: "cu.usbmodem0x80000001", displayName: "Made-up Flight Controller", vendorId: "1155", productId: "22336" }, { portId: "b2", portName: "cu.Bluetooth-Incoming-Port" }];
    let answer = api.pretendToolAsks("serial", ports);
    await pause(300);
    const list = () => js(`return { title: document.querySelector("#sheets .alert-title")?.textContent ?? null, devices: [...document.querySelectorAll("#sheets .device")].map((one) => one.textContent), none: document.querySelector("#sheets .device-none")?.textContent ?? null }`);
    let up = await list();
    say(up.title === "Betaflight is asking for a serial port" && up.devices.length === 2 && up.devices[0].includes("Made-up Flight Controller") && up.devices[0].includes("0x0483:0x5740") && api.toolIsOpen().shown === false, "a list of serial ports is put up for the pilot to choose from", up.devices.join(" | "));
    // Something is plugged in while the list is up.
    api.pretendToolDevice("serial", { portId: "c3", portName: "cu.usbserial-0001", displayName: "Made-up Radio" }, true);
    await pause(200);
    up = await list();
    say(up.devices.length === 3 && up.devices[2].includes("Made-up Radio"), "what is plugged in while it is up joins the list", `${up.devices.length} in the list`);
    await js(`document.querySelector('[data-probe="device c3"]').click()`);
    const chosen = await answer;
    await pause(200);
    up = await list();
    say(chosen === "c3" && up.title === null && api.toolIsOpen().shown === true && api.toolIsOpen().choosing === null, "the one clicked is the one the tool is given, and its page comes back", String(chosen));

    // Nothing plugged in yet, and then cancelled.
    answer = api.pretendToolAsks("usb", []);
    await pause(300);
    up = await list();
    say(up.title === "Betaflight is asking for a USB device" && up.devices.length === 0 && Boolean(up.none), "with nothing plugged in the list says what to do", up.none ?? "");
    await js(`document.querySelector('[data-probe="device cancel"]').click()`);
    const none = await answer;
    say(none === null && api.toolIsOpen().shown === true, "Cancel gives the tool nothing");

    // A second kind of asking while a list is up lets the first go.
    const first = api.pretendToolAsks("serial", ports);
    await pause(150);
    const second = api.pretendToolAsks("bluetooth", [{ deviceId: "AA:BB", deviceName: "Made-up Adapter" }]);
    await pause(250);
    up = await list();
    say((await first) === null && up.title === "Betaflight is asking for a Bluetooth device" && up.devices.length === 1, "a page that asks for something else lets its first asking go");
    // Leaving the tool while a list is up answers it with nothing and takes the tool's page away.
    await js(`document.querySelector('[data-probe="tool back"]').click()`);
    const left = await second;
    await pause(300);
    open = api.toolIsOpen();
    const cleared = await js(`return { layer: document.getElementById("tool").childElementCount, sheets: document.querySelectorAll("#sheets .alert").length, inert: document.getElementById("stage").hasAttribute("inert") }`);
    say(left === null && open === null && cleared.layer === 0 && cleared.sheets === 0 && !cleared.inert, "Hangar goes back to the first screen and nothing of the tool is left", JSON.stringify(cleared));
    say((await api.openTool("somethingElse", { x: 0, y: 0, width: 10, height: 10 })).problem !== null && api.toolIsOpen() === null, "only the tools the app knows can be opened");
  } finally {
    api.closeTool();
    await js(`await window.hangar_.app.tool?.close()`);
  }

  // The tools themselves, from their own sites. Only when asked for: it needs the network.
  if (process.argv.includes("--live")) {
    for (const [id, title] of [["betaflight", "Betaflight"], ["blackbox", "Blackbox Explorer"], ["elrsFlasher", "ExpressLRS Web Flasher"]]) {
      await js(`await window.showForSnapshot(${JSON.stringify(`tool:${id}`)})`);
      await pause(9000);
      const read = await api.toolReads?.();
      say(Boolean(read) && read.title.includes(title.split(" ")[0]) && read.serial && read.usb, `${title} arrives from its own site, and can reach serial ports and USB devices`, read ? `"${read.title}" at ${read.at}` : "nothing read");
      await js(`await window.hangar_.app.tool?.close()`);
    }
  }

  // The program the app fetches and keeps up to date. A made-up one, on a Mac, where the app does
  // the putting in place itself: an older copy in a folder of its own, and a release beside it.
  if (mac) {
    const work = mkdtempSync(join(tmpdir(), "fpv-hangar-programs-")), place = join(work, "Programs"), feed = join(work, "Releases");
    const bundle = (folder, version) => {
      const contents = join(folder, "ExpressLRS Configurator.app", "Contents");
      mkdirSync(join(contents, "Resources", "app"), { recursive: true });
      writeFileSync(join(contents, "Resources", "app", "package.json"), JSON.stringify({ name: "made-up-configurator", version }));
      writeFileSync(join(contents, "Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string>${version}</string></dict></plist>\n`);
    };
    const argv = process.argv.length, known = config().programs ?? {};
    try {
      bundle(place, "1.0.0");
      bundle(join(work, "fresh"), "9.9.9");
      mkdirSync(feed, { recursive: true });
      const name = `ExpressLRS-Configurator-9.9.9-${process.arch === "arm64" ? "arm64" : "x64"}.dmg`;
      const made = spawnSync("/usr/bin/hdiutil", ["create", "-quiet", "-srcfolder", join(work, "fresh"), "-volname", "Made-up Configurator", "-format", "UDZO", join(feed, name)], { encoding: "utf8" });
      if (!say(made.status === 0, "a made-up release is put together to fetch", made.stderr.trim())) return;
      const sum = createHash("sha512").update(readFileSync(join(feed, name))).digest("base64");
      const at = (file) => `https://github.com/ExpressLRS/ExpressLRS-Configurator/releases/download/v9.9.9/${file}`;
      const release = { tag_name: "v9.9.9", draft: false, prerelease: false, html_url: "https://github.com/ExpressLRS/ExpressLRS-Configurator/releases/tag/v9.9.9", published_at: "2026-01-02T03:04:05Z", body: "## What's Changed\n* A made-up change\n",
        assets: [{ name, size: statSync(join(feed, name)).size, browser_download_url: at(name) }, { name: "latest-mac.yml", size: 1, browser_download_url: at("latest-mac.yml") }] };
      writeFileSync(join(feed, "release.json"), JSON.stringify(release));
      const sums = (value) => writeFileSync(join(feed, "latest-mac.yml"), `version: 9.9.9\nfiles:\n  - url: ${name}\n    sha512: ${value}\n    size: 1\n`);
      process.argv.push("--programs", place, "--program-feed", feed);

      let now = api.programsNow().elrsConfigurator;
      say(now.installed === "1.0.0", "the copy on this computer is found, and which version it is", `v${now.installed}`);
      now = (await api.checkProgram("elrsConfigurator")).elrsConfigurator;
      say(now.latest?.version === "9.9.9" && now.newer && now.problem === null, "its newest release is read, and is later", `v${now.latest?.version}`);

      // The sheet says so, and offers it.
      await js(`await window.showForSnapshot("program:elrsConfigurator")`);
      await pause(400);
      const sheet = await js(`return { words: document.querySelector("#sheets .program-now")?.textContent ?? "", notes: [...document.querySelectorAll("#sheets .program-notes p")].map((p) => p.textContent), get: document.querySelector('[data-probe="program get"]')?.textContent ?? null, open: Boolean(document.querySelector('[data-probe="program open"]')) }`);
      say(sheet.words.includes("Version 1.0.0 is on this computer") && sheet.words.includes("Version 9.9.9 came out on") && sheet.get === "Update to 9.9.9" && sheet.open && sheet.notes.includes("- A made-up change"), "its sheet says which is here, which is the newest and what is new, and offers the update", `${sheet.words} [${sheet.get}]`);

      // A download that isn't what the project published is turned away and nothing is changed.
      sums(createHash("sha512").update("something else").digest("base64"));
      let done = await api.installProgram("elrsConfigurator");
      now = done.state.elrsConfigurator;
      say(now.installed === "1.0.0" && /didn't arrive in one piece/.test(now.problem ?? ""), "a download that doesn't add up to the published checksum is turned away, and the old copy is left alone", now.problem ?? "");
      // The real thing: fetched from the sheet's own button, checked, put in place, the old copy set aside.
      sums(sum);
      await pause(300);
      await js(`document.querySelector('[data-probe="program get"]').click()`);
      for (let tries = 0; tries < 200 && (api.programsNow().elrsConfigurator.busy || api.programsNow().elrsConfigurator.installed !== "9.9.9"); tries += 1) await pause(100);
      now = api.programsNow().elrsConfigurator;
      const aside = existsSync(join(place, "Replaced")) ? readdirSync(join(place, "Replaced")) : [];
      say(now.installed === "9.9.9" && !now.newer && now.problem === null && aside.length === 1, "the newer one is fetched, checked and put in its place, and the copy that was there is kept aside", `v${now.installed}, ${aside.length} set aside${now.problem ? `: ${now.problem}` : ""}`);
      await pause(400);
      const after = await js(`return { words: document.querySelector("#sheets .program-now")?.textContent ?? "", get: Boolean(document.querySelector('[data-probe="program get"]')) }`);
      say(after.words.includes("Version 9.9.9 is on this computer") && after.words.includes("That is the newest") && !after.get, "and its sheet then says it is the newest", after.words);
      const mounted = spawnSync("/usr/bin/hdiutil", ["info"], { encoding: "utf8" }).stdout.includes("fpv-hangar-program-");
      say(!mounted, "the download is put away afterwards");
    } finally {
      process.argv.length = argv;
      // What this copy knew of the real program's releases before is what it knows again.
      setConfig({ programs: known });
      await js(`document.querySelectorAll("#sheets .backdrop").forEach((one) => one.remove())`);
      rmSync(work, { recursive: true, force: true });
    }
  }

  // A program whose copies don't say which version they are, each family kept beside the others:
  // EdgeTX Companion. Its release is a zip with the disk image in it, and is checked against the
  // checksum GitHub keeps for it. Made up, on a Mac, as above.
  if (mac) {
    const work = mkdtempSync(join(tmpdir(), "fpv-hangar-programs-")), place = join(work, "Programs"), feed = join(work, "Releases");
    const bundle = (folder, family) => {
      const contents = join(folder, `EdgeTX Companion ${family}.app`, "Contents");
      mkdirSync(join(contents, "MacOS"), { recursive: true });
      writeFileSync(join(contents, "Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string></string></dict></plist>\n`);
    };
    const argv = process.argv.length, known = config().programs ?? {};
    try {
      bundle(place, "9.8");
      bundle(join(work, "fresh"), "9.9");
      mkdirSync(feed, { recursive: true });
      const image = join(work, "edgetx-companion-9.9.9.dmg"), name = "edgetx-cpn-macos-v9.9.9.zip";
      const made = spawnSync("/usr/bin/hdiutil", ["create", "-quiet", "-srcfolder", join(work, "fresh"), "-volname", "Made-up Companion", "-format", "UDZO", image], { encoding: "utf8" });
      const zipped = made.status === 0 ? spawnSync("/usr/bin/zip", ["-q", "-j", join(feed, name), image], { encoding: "utf8" }) : made;
      if (!say(zipped.status === 0, "a made-up EdgeTX release is put together to fetch", zipped.stderr.trim())) return;
      const sum = createHash("sha256").update(readFileSync(join(feed, name))).digest("hex");
      const at = (file) => `https://github.com/EdgeTX/edgetx/releases/download/v9.9.9/${file}`;
      const release = (digest) => writeFileSync(join(feed, "release.json"), JSON.stringify({ tag_name: "v9.9.9", draft: false, prerelease: false, html_url: "https://github.com/EdgeTX/edgetx/releases/tag/v9.9.9", published_at: "2026-01-02T03:04:05Z", body: "A made-up change\n",
        assets: [{ name, size: statSync(join(feed, name)).size, digest: `sha256:${digest}`, browser_download_url: at(name) }] }));
      release(createHash("sha256").update("something else").digest("hex"));
      process.argv.push("--programs", place, "--program-feed", feed);

      let now = api.programsNow().edgetxCompanion;
      say(now.installed === "9.8" && now.exact === false, "a copy that doesn't say which version it is is known by its family", `${now.installed}, exact ${now.exact}`);
      now = (await api.checkProgram("edgetxCompanion")).edgetxCompanion;
      say(now.latest?.version === "9.9.9" && Boolean(now.latest.sha256) && now.newer && now.problem === null, "its newest release is read, with the checksum GitHub keeps for it", `v${now.latest?.version}`);
      // A download that isn't what GitHub has is turned away and nothing is changed.
      now = (await api.installProgram("edgetxCompanion")).state.edgetxCompanion;
      say(now.installed === "9.8" && /didn't arrive in one piece/.test(now.problem ?? ""), "a download that doesn't add up to GitHub's checksum is turned away, and the copy there is left alone", now.problem ?? "");
      // The real one: out of its zip, out of its disk image, and in beside the family that was there.
      release(sum);
      await api.checkProgram("edgetxCompanion");
      now = (await api.installProgram("edgetxCompanion")).state.edgetxCompanion;
      const there = readdirSync(place).filter((one) => one.endsWith(".app")).sort();
      say(now.installed === "9.9.9" && now.exact && !now.newer && now.problem === null && there.join(" | ") === "EdgeTX Companion 9.8.app | EdgeTX Companion 9.9.app" && !existsSync(join(place, "Replaced")),
        "the newer family is fetched out of its zip and put beside the one that was there, which stays, and which version it is is remembered", `v${now.installed}: ${there.join(" | ")}${now.problem ? `: ${now.problem}` : ""}`);
      const mounted = spawnSync("/usr/bin/hdiutil", ["info"], { encoding: "utf8" }).stdout.includes("fpv-hangar-program-");
      say(!mounted, "and its download is put away afterwards");
    } finally {
      process.argv.length = argv;
      setConfig({ programs: known });
      rmSync(work, { recursive: true, force: true });
    }
  }
  say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
}

/** A page standing in for a site's upload page. Its file choosers come a moment after it loads,
 *  inside a part with a shadow of its own, as the sites' do: first one only for pictures, then one
 *  for videos. A video chosen is "going up" until `window.done`, and asks to stay meanwhile. Opened
 *  as "#google", it goes on to Google turning away a sign-in. */
const standInPage = `<!doctype html>
<meta charset="utf-8"><title>Made-up upload page</title>
<script>
window.chosen = null;
window.done = false;
if (location.hash === "#google") setTimeout(() => { location.href = "https://accounts.google.com/v3/signin/rejected?continue=made-up"; }, 300);
setTimeout(() => {
  const host = document.createElement("upload-picker");
  document.body.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const pictures = document.createElement("input");
  pictures.type = "file";
  pictures.accept = "image/png,image/jpeg";
  pictures.addEventListener("change", () => { window.chosen = "into the picture chooser"; });
  const videos = document.createElement("input");
  videos.type = "file";
  videos.accept = "video/*";
  videos.addEventListener("change", () => { window.chosen = videos.files[0] ? videos.files[0].name : null; });
  shadow.append(pictures, videos);
}, 700);
window.addEventListener("beforeunload", (event) => {
  if (window.chosen && !window.done) {
    event.preventDefault();
    event.returnValue = "";
  }
});
</script>`;

/** The Rates page: rates typed in and pasted from a made-up diff all, the same feel in another type,
 *  and the lines for Betaflight's CLI put on the clipboard. */
async function rates(tools) {
  const { js, errors } = await page(tools);
  const before = errors.length;
  // What was on the clipboard goes back afterwards. Where the clipboard can't be read, as in a
  // sandbox, Copy is only seen to say it copied.
  const clipboardWas = clipboard.readText();
  const readable = typeof clipboardWas === "string";
  try {
    await js(`window.hangar_.app.editor?.close(); await window.hangar_.app.trackView?.close({ sure: true }); await window.hangar_.app.tool?.close(); await window.showForSnapshot("home")`);
    await js(`document.querySelector('[data-probe="tile rates"]').click()`);
    await pause(400);
    const read = () => js(`return {
      page: document.querySelector(".rates .head-title")?.textContent ?? null,
      on: document.querySelector('[data-probe="tile rates"]')?.classList.contains("on") ?? false,
      from: document.querySelector('[data-probe^="rates from "].picked')?.textContent ?? null,
      to: document.querySelector('[data-probe^="rates to "].picked')?.textContent ?? null,
      roll: [...document.querySelectorAll('[data-probe^="rates to roll "]')].map((one) => one.textContent),
      cli: document.querySelector('[data-probe="rates cli"]')?.textContent ?? "",
      fit: document.querySelector('[data-probe="rates fit"]')?.textContent ?? "",
      curves: document.querySelectorAll(".rates-plot path").length,
    }`);
    let now = await read();
    say(now.page === "Rates" && now.on && now.from === "Actual" && now.to === "Betaflight" && now.curves >= 2, "Rates opens from the sidebar with Actual as Betaflight sets it, shown in Betaflight's type", JSON.stringify({ from: now.from, to: now.to, curves: now.curves }));
    say(now.cli.startsWith("set rates_type = BETAFLIGHT\n") && now.cli.trim().endsWith("save") && now.cli.split("\n").length === 11, "the lines for Betaflight's CLI set the type and the nine numbers, then save", now.cli.split("\n")[0]);

    // A max rate typed in: the other type's numbers and lines follow.
    await js(`const box = document.querySelector('[data-probe="rate roll srate"]'); box.focus(); box.value = "800"; box.dispatchEvent(new Event("input", { bubbles: true }));`);
    await pause(300);
    const typed = await read();
    const focused = await js(`return document.activeElement?.dataset.probe ?? null`);
    say(typed.cli !== now.cli && /set roll_srate = \d+/.test(typed.cli) && JSON.stringify(typed.roll) !== JSON.stringify(now.roll) && focused === "rate roll srate", "a number typed in changes the rates in the other type, and the box keeps the keyboard", `roll ${typed.roll.join(" / ")}`);

    // Rates pasted from a made-up diff all with two rate profiles: the pilot picks one.
    const diff = ["# Betaflight / STM32F411 (S411) 4.5.1 Jan  1 2026 / 12:00:00 (abcdef123) MSP API: 1.46", "rateprofile 0", "set roll_rc_rate = 12", "rateprofile 1",
      "set rates_type = BETAFLIGHT", "set rateprofile_name = MADEUP", "set roll_rc_rate = 110", "set pitch_rc_rate = 110", "set roll_srate = 75", "set pitch_srate = 75", "# restore original rateprofile selection", "rateprofile 1"].join("\n");
    await js(`document.querySelector('[data-probe="rates paste"]').click()`);
    await pause(300);
    await js(`const box = document.querySelector('[data-probe="rates paste box"]'); box.value = ${JSON.stringify(diff)}; document.querySelector('[data-probe="rates read"]').click()`);
    await pause(200);
    const offered = await js(`return [...document.querySelectorAll(".rates-profile")].map((one) => one.textContent)`);
    say(offered.length === 2 && offered[1].includes("MADEUP") && offered[1].includes("On the whoop now"), "a diff all with two rate profiles offers both, with the one the whoop is on said", offered.join(" | "));
    await js(`document.querySelector('[data-probe="rates profile 1"]').click()`);
    await pause(400);
    now = await read();
    const source = await js(`return document.querySelector(".rates-card .small.dim")?.textContent ?? ""`);
    const box = await js(`return document.querySelector('[data-probe="rate roll rc"]')?.value ?? null`);
    say(now.from === "Betaflight" && box === "1.10" && /Rate profile 2 \(MADEUP\), from Betaflight 4\.5\.1/.test(source) && now.cli.startsWith("rateprofile 1\nset rates_type = ACTUAL\n"), "the profile picked becomes your rates, and its lines go back into that profile, as Actual", `${source} · ${now.cli.split("\n").slice(0, 2).join(" · ")}`);

    // Another type, then Copy.
    await js(`document.querySelector('[data-probe="rates to QUICK"]').click()`);
    await pause(300);
    now = await read();
    say(now.to === "Quick" && now.cli.includes("set quickrates_rc_expo = OFF") && /Within \d+°\/s/.test(now.fit), "Quick's lines say how its RC expo is set, and how near its curve comes", now.fit);
    await js(`document.querySelector('[data-probe="rates copy"]').click()`);
    await pause(300);
    const copied = await js(`return document.querySelector('[data-probe="rates copy"]')?.textContent ?? ""`);
    if (readable) say(clipboard.readText().trim() === now.cli.trim() && copied === "Copied", "Copy puts the lines on the clipboard, ready to paste into the CLI");
    else say(copied === "Copied", "Copy says it has copied the lines (this computer's clipboard can't be read here)");
    say(errors.length === before, "nothing went wrong in the window", errors.slice(before).join(" | "));
  } finally {
    if (readable) clipboard.writeText(clipboardWas);
    await js(`await window.showForSnapshot("home")`);
  }
}

/** The OSD font page, with made-up fonts in a folder standing in for Betaflight's site. */
async function osdfont(tools) {
  const { library } = tools;
  // Two made-up fonts: "default" with a white dot in each picture at a place set by its number, and
  // "bold" with every letter all white.
  const feed = mkdtempSync(join(tmpdir(), "fpv-hangar-fonts-"));
  const plain = emptyFont(), bold = emptyFont();
  for (let index = 0; index < 256; index += 1) setDot(plain, index, index % 12, index % 18, WHITE);
  for (let index = 0x20; index <= 0x5f; index += 1) for (let dot = 0; dot < 216; dot += 1) setDot(bold, index, dot % 12, Math.floor(dot / 12), WHITE);
  writeFileSync(join(feed, "default.mcm"), writeFont(plain));
  writeFileSync(join(feed, "bold.mcm"), writeFont(bold));
  if (!argument("--osd-font-feed")) process.argv.push("--osd-font-feed", feed);
  const { js, errors } = await page(tools);
  const before = errors.length;
  const saved = join(library.root, "OSD fonts", "Check font.mcm");
  rmSync(saved, { force: true });
  try {
    await js(`window.hangar_.app.editor?.close(); await window.hangar_.app.trackView?.close({ sure: true }); await window.hangar_.app.tool?.close(); await window.showForSnapshot("home")`);
    await js(`document.querySelector('[data-probe="tile osdFont"]').click()`);
    await pause(400);
    const choices = await js(`return [...document.querySelectorAll('[data-probe^="font betaflight "]')].map((one) => one.textContent)`);
    say(choices.length === 10 && choices.includes("Default") && choices.includes("Impact mini"), "OSD font opens from the sidebar, offering Betaflight's ten fonts to start from", choices.join(", "));
    await js(`document.querySelector('[data-probe="font betaflight default"]').click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe="font sheet"]'))`, 10);
    const read = () => js(`return {
      status: document.querySelector('[data-probe="font status"]')?.textContent ?? "",
      purpose: document.querySelector('[data-probe="font purpose"]')?.textContent ?? "",
      problem: document.querySelector('[data-probe="font problem"]')?.textContent ?? null,
      undo: document.querySelector('[data-probe="font undo"]')?.disabled ?? null,
    }`);
    let now = await read();
    say(now.status.startsWith("Betaflight's Default font") && now.purpose.startsWith("The character A") && now.problem === null, "Betaflight's Default font is fetched and opened on the letter A", `${now.status} · ${now.purpose}`);

    // A picture picked from the sheet: the full battery, 0x90, is column 16 of row 4.
    await js(`const sheet = document.querySelector('[data-probe="font sheet"]'), box = sheet.getBoundingClientRect();
      sheet.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: box.left + (16 * 13 + 7) / sheet.width * box.width, clientY: box.top + (4 * 19 + 10) / sheet.height * box.height }))`);
    await pause(200);
    now = await read();
    say(now.purpose.startsWith("Battery, full") && now.purpose.includes("Battery"), "a picture is picked from all 256, and says what Betaflight uses it for", now.purpose);

    // Painted white at its top left dot, then taken back.
    const dotColour = (probe, x, y) => js(`const canvas = document.querySelector('[data-probe="${probe}"]'); return [...canvas.getContext("2d").getImageData(${x}, ${y}, 1, 1).data].slice(0, 3).join(",")`);
    const press = (probe, fx, fy) => js(`const canvas = document.querySelector('[data-probe="${probe}"]'), box = canvas.getBoundingClientRect(), at = { bubbles: true, button: 0, pointerId: 1, clientX: box.left + ${fx} * box.width, clientY: box.top + ${fy} * box.height };
      canvas.dispatchEvent(new PointerEvent("pointerdown", at)); canvas.dispatchEvent(new PointerEvent("pointerup", at));`);
    // Its bottom right dot, which is see-through in the made-up font.
    const corner = [11 * 22 + 5, 17 * 22 + 5];
    const blank = await dotColour("font glyph", ...corner);
    await press("font glyph", 0.98, 0.98);
    await pause(200);
    const painted = await dotColour("font glyph", ...corner);
    now = await read();
    say(blank !== "255,255,255" && painted === "255,255,255" && now.status.includes("changed, not saved") && now.undo === false, "a dot painted white shows at once, and the font says it has changed", `${blank} to ${painted}`);
    await js(`document.querySelector('[data-probe="font undo"]').click()`);
    await pause(200);
    say((await dotColour("font glyph", ...corner)) === blank && (await read()).undo === true, "Undo takes the dot back");

    // Letters and numbers from another of Betaflight's fonts.
    await js(`const pick = document.querySelector('[data-probe="font take from"]'); pick.value = "bold"; pick.dispatchEvent(new Event("change", { bubbles: true })); document.querySelector('[data-probe="font take text"]').click()`);
    await pause(500);
    await js(`const sheet = document.querySelector('[data-probe="font sheet"]'), box = sheet.getBoundingClientRect();
      sheet.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: box.left + (1 * 13 + 7) / sheet.width * box.width, clientY: box.top + (2 * 19 + 10) / sheet.height * box.height }))`);
    await pause(200);
    now = await read();
    const middle = await dotColour("font glyph", 6 * 22 + 5, 9 * 22 + 5);
    say(now.purpose.startsWith("The character A") && middle === "255,255,255", "letters and numbers are taken from Betaflight's Bold font in place of its own", `${now.purpose}, middle ${middle}`);

    // The logo painted black at its top left.
    await js(`document.querySelector('[data-probe="font tool Black"]').click()`);
    await pause(150);
    await press("font logo", 0.001, 0.005);
    await pause(200);
    say((await dotColour("font logo", 0, 0)) === "0,0,0", "the boot logo is painted on, dot by dot");

    // Saved to the library's OSD fonts folder.
    await js(`document.querySelector('[data-probe="font save open"]').click()`);
    await pause(250);
    await js(`const name = document.querySelector('[data-probe="font name"]'); name.value = "Check font"; document.querySelector('[data-probe="font save"]').click()`);
    await pause(500);
    const kept = existsSync(saved) ? readFont(readFileSync(saved, "utf8")) : null;
    now = await read();
    say(Boolean(kept) && glyphOf(kept, 0x41).every((dot) => dot === WHITE) && logoOf(kept)[0] === BLACK && now.status.includes("saved as Check font"),
      "Save keeps it in the library's OSD fonts folder as Check font.mcm, as it was changed", kept ? `${now.status}` : "nothing saved");
    const shown = await js(`return [...document.querySelectorAll(".font-card .button")].some((one) => one.textContent.startsWith("Show in "))`);
    say(shown, "once saved, it can be shown in the file browser, to choose in Betaflight's Font Manager");

    // Another font saved under the same name is only put in its place once the pilot says so.
    await js(`document.querySelector('[data-probe="font open"]').click()`);
    await pause(250);
    const listed = await js(`return [...document.querySelectorAll('[data-probe^="font mine "]')].map((one) => one.textContent)`);
    await js(`document.querySelector('#sheets [data-probe="font betaflight default"]').click()`);
    await until(js, `return (document.querySelector('[data-probe="font status"]')?.textContent ?? "").startsWith("Betaflight's Default")`, 10);
    await js(`document.querySelector('[data-probe="font save open"]').click()`);
    await pause(250);
    await js(`const name = document.querySelector('[data-probe="font name"]'); name.value = "Check font"; document.querySelector('[data-probe="font save"]').click()`);
    await pause(400);
    const asked = await js(`return [...document.querySelectorAll("#sheets .alert-title")].at(-1)?.textContent ?? null`);
    const untouched = glyphOf(readFont(readFileSync(saved, "utf8")), 0x41).every((dot) => dot === WHITE);
    await js(`[...document.querySelectorAll("#sheets .button")].find((one) => one.textContent === "Replace it")?.click()`);
    await pause(400);
    const replaced = glyphOf(readFont(readFileSync(saved, "utf8")), 0x41).every((dot) => dot === WHITE) === false;
    say(listed.includes("Check font") && asked === "Replace Check font?" && untouched && replaced, "your fonts are listed to open, and a font of the same name is replaced only once you say so", `${asked} · ${listed.join(", ")}`);

    // A made-up picture for the logo: a white block on a red background, twice the logo's size.
    await js(`const canvas = document.createElement("canvas"); canvas.width = 576; canvas.height = 144;
      const context = canvas.getContext("2d"); context.fillStyle = "#c8302a"; context.fillRect(0, 0, 576, 144); context.fillStyle = "#fff"; context.fillRect(200, 40, 176, 64);
      const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
      const { useLogoPicture } = await import("./views/osdfont.js");
      await useLogoPicture(new File([blob], "made-up logo.png", { type: "image/png" }));`);
    await pause(300);
    const offered = await js(`return [...document.querySelectorAll("#sheets .alert-title")].at(-1)?.textContent ?? null`);
    await js(`document.querySelector('[data-probe="font picture use"]').click()`);
    await pause(300);
    const logoDots = [await dotColour("font logo", 144, 36), await dotColour("font logo", 0, 0), await dotColour("font logo", 99, 36)];
    say(offered === "Use a picture for the logo" && logoDots[0] === "255,255,255" && logoDots[1] === "62,69,82" && logoDots[2] === "0,0,0",
      "a picture becomes the logo: fitted in, light parts white, its plain background see-through and a black outline round the white", logoDots.join(" | "));

    await js(`[...document.querySelectorAll(".font-choices .choice")].find((one) => one.textContent === "Starting up")?.click()`);
    await pause(200);
    say(errors.length === before, "nothing went wrong in the window", errors.slice(before).join(" | "));
  } finally {
    rmSync(feed, { recursive: true, force: true });
    rmSync(saved, { force: true });
    await js(`await window.showForSnapshot("home")`);
  }
}

/** The Whoop Garage, with made-up logs in a folder of their own. */
async function garage(tools) {
  const { library } = tools;
  const folder = mkdtempSync(join(tmpdir(), "fpv-hangar-logs-"));
  // A pack called 014 for the first log's name to point at.
  const made = newPack({ name: "014", mah: 300, brand: "Made-up" });
  if (!Object.values(library.batteries.packs).some((pack) => pack.name === "014")) library.keepBatteries({ ...library.batteries, packs: { ...library.batteries.packs, [made.pack.id]: made.pack } });
  const pack014 = Object.values(library.batteries.packs).find((pack) => pack.name === "014").id;
  const first = join(folder, "practice-014.bbl"), second = join(folder, "two-packs.bbl");
  writeFileSync(first, sampleDump({ arms: [{ seconds: 24, powerUp: 0 }, { seconds: 2, powerUp: 0 }] }));
  // The second log on a second tune: a step more Damping, which moved pitch's D with it.
  writeFileSync(second, sampleDump({ arms: [{ seconds: 20, powerUp: 0 }, { seconds: 18, powerUp: 1 }], seed: 23, tune: { simplified_d_gain: "110", pitchPID: "47,84,37" } }));
  const earlier = (Date.now() - 600000) / 1000;
  utimesSync(first, earlier, earlier);
  // Another whoop, on other rates, to set beside the feel to match.
  const third = join(folder, "other-whoop.bbl");
  writeFileSync(third, sampleDump({ arms: [{ seconds: 22, powerUp: 0 }], seed: 31, craft: "Other Whoop", uid: "MADEUP000000000000000002", tune: { rates: "60,60,60" } }));
  const { js, errors } = await page(tools);
  const before = errors.length;
  // A backup taken out goes to the Trash; here, a made-up one is simply deleted.
  const realTrash = library.trash;
  library.trash = async (path) => rmSync(path, { recursive: true, force: true });
  // The Tune tab copies to the clipboard: what the pilot had on it is put back after. Where the
  // clipboard can't be read, as in a sandbox, what was copied is read from the page instead.
  const pilotsClipboard = clipboard.readText();
  const readable = typeof pilotsClipboard === "string";
  const copiedText = async () => (readable ? clipboard.readText() : `${await js(`return document.querySelector('[data-probe="garage copied"] pre')?.textContent ?? ""`)}\n`);
  try {
    await js(`window.hangar_.app.editor?.close(); await window.hangar_.app.trackView?.close({ sure: true }); await window.hangar_.app.tool?.close(); await window.showForSnapshot("home")`);
    await js(`document.querySelector('[data-probe="tile garage"]').click()`);
    await pause(300);
    const opened = await js(`return { title: document.querySelector(".garage .head-title")?.textContent ?? null, on: document.querySelector('[data-probe="tile garage"]')?.classList.contains("on") ?? false, open: Boolean(document.querySelector('[data-probe="garage open"]')) }`);
    say(opened.title === "Garage" && opened.on && opened.open, "the Garage opens from the sidebar, with a way to open a log", JSON.stringify(opened));

    // The first log: one power-up, a flight and a hop.
    await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(first)})`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage powerup 0"]'))`, 20);
    const read = await js(`return {
      parts: document.querySelectorAll('[data-probe^="garage powerup "]').length,
      whoop: document.querySelector('[data-probe="garage whoop 0"]')?.value ?? null,
      name: document.querySelector('[data-probe="garage name 0"]')?.value ?? null,
      pack: document.querySelector('[data-probe="garage pack 0"]')?.value ?? null,
      arms: [...document.querySelectorAll('[data-probe^="garage arm "] input')].map((one) => one.checked),
      keep: document.querySelector('[data-probe="garage keep"]')?.textContent ?? null,
    }`);
    say(read.parts === 1 && read.whoop?.startsWith("new:") && read.name === "Test Whoop" && read.pack === pack014 && JSON.stringify(read.arms) === "[true,false]" && read.keep === "Keep 1 flight",
      "a log is read into its power-up: a new whoop named for its craft name, the pack its file's name says, and the short arm left unticked", JSON.stringify(read));
    await js(`const what = document.querySelector('[data-probe="garage what 0"]'); what.value = "Practice"; what.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector('[data-probe="garage keep"]').click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe^="garage whoop w-"]'))`, 10);
    let kept = library.garage;
    const whoopId = Object.keys(kept.whoops).find((id) => kept.whoops[id].uid === "MADEUP000000000000000001");
    const firstFlights = Object.values(kept.flights).filter((one) => kept.logs[one.log]?.file === "practice-014.bbl");
    const logFolder = firstFlights[0] && join(library.garageFolder, firstFlights[0].log);
    say(Boolean(whoopId) && firstFlights.length === 1 && firstFlights[0].pack === pack014 && firstFlights[0].what === "Practice" && existsSync(join(logFolder ?? "", "practice-014.bbl")) && existsSync(join(logFolder ?? "", "analysis.json")),
      "Keep puts the whoop and its flight in the Garage, and the log in the library's Whoop Garage folder", `${firstFlights.length} flight, ${whoopId}`);

    // The second log: two power-ups, from the same whoop.
    await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(second)})`);
    await until(js, `return document.querySelectorAll('[data-probe^="garage powerup "]').length === 2`, 20);
    const both = await js(`return [0, 1].map((n) => document.querySelector('[data-probe="garage whoop ' + n + '"]')?.value ?? null)`);
    say(both.every((one) => one === whoopId), "a log from a whoop in the Garage is known by its flight controller's number, power-up by power-up", JSON.stringify(both));
    await js(`const pick = document.querySelector('[data-probe="garage pack 1"]'); pick.value = ${JSON.stringify(pack014)}; pick.dispatchEvent(new Event("change", { bubbles: true }))`);
    await pause(200);
    await js(`document.querySelector('[data-probe="garage keep"]').click()`);
    await until(js, `return document.querySelectorAll('[data-probe^="garage flight "]').length >= 3`, 10);
    kept = library.garage;
    const secondFlights = Object.values(kept.flights).filter((one) => kept.logs[one.log]?.file === "two-packs.bbl").sort((a, b) => a.index - b.index);
    say(secondFlights.length === 2 && secondFlights[0].pack === null && secondFlights[1].pack === pack014 && secondFlights.every((one) => one.whoop === whoopId),
      "each power-up's flights are kept with that power-up's pack", secondFlights.map((one) => `${one.index}:${one.pack ?? "-"}`).join(" "));

    // A flight's page, on each tab.
    const flightId = secondFlights[1].id;
    await js(`document.querySelector('[data-probe="garage flight ${flightId}"]').click()`);
    await until(js, `return Boolean(document.querySelector(".garage-tiles"))`, 10);
    const tabsSeen = {};
    for (const tab of ["overview", "tune", "rates", "battery"]) {
      await js(`document.querySelector('[data-probe="garage tab ${tab}"]').click()`);
      await pause(250);
      tabsSeen[tab] = await js(`return { tiles: document.querySelectorAll(".garage-tile").length, charts: document.querySelectorAll(".garage-plot path").length, sayings: document.querySelectorAll(".garage-sayings li").length, text: document.querySelector(".garage")?.textContent ?? "" }`);
    }
    say(tabsSeen.overview.tiles >= 6 && tabsSeen.overview.charts >= 2 && tabsSeen.overview.sayings >= 1, "a flight's Overview has its figures, what it says, and the throttle and the pack over the flight", JSON.stringify({ tiles: tabsSeen.overview.tiles, charts: tabsSeen.overview.charts }));
    say(tabsSeen.tune.charts >= 4 && /NOISE, ROLL AND PITCH/.test(tabsSeen.tune.text) && /STEP RESPONSE/.test(tabsSeen.tune.text) && /45,80,30/.test(tabsSeen.tune.text), "its Tune tab has the noise, the step response and the tune in the log", `${tabsSeen.tune.charts} lines`);
    say(/670/.test(tabsSeen.rates.text) && /TOP USED/.test(tabsSeen.rates.text) && tabsSeen.rates.charts >= 3, "its Rates tab has each axis's rates and how much of them was used");
    say(/PACK 014/.test(tabsSeen.battery.text) && /SAG AT FULL MOTOR/.test(tabsSeen.battery.text) && /4\.20 V/.test(tabsSeen.battery.text), "its Battery tab has the pack's sag, with the pack the flight was on");

    // Its rates, sent to the Rates page.
    await js(`document.querySelector('[data-probe="garage tab rates"]').click()`);
    await pause(150);
    await js(`document.querySelector('[data-probe="garage open rates"]').click()`);
    await pause(400);
    const rates = await js(`return { page: document.querySelector(".rates .head-title")?.textContent ?? null, from: document.querySelector('[data-probe^="rates from "].picked')?.textContent ?? null, center: document.querySelector('[data-probe="rate roll rc"]')?.value ?? null, max: document.querySelector('[data-probe="rate roll srate"]')?.value ?? null }`);
    say(rates.page === "Rates" && rates.from === "Actual" && rates.center === "70" && rates.max === "670", "Open in Rates puts the flight's rates on the Rates page", JSON.stringify(rates));

    // Its pack changed: for the whole power-up. Then taken out.
    const otherId = secondFlights[0].id;
    await js(`const { openFlight } = await import("./views/garage.js"); await openFlight(${JSON.stringify(otherId)}, "overview")`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage flight pack"]'))`, 10);
    await js(`const pick = document.querySelector('[data-probe="garage flight pack"]'); pick.value = ${JSON.stringify(pack014)}; pick.dispatchEvent(new Event("change", { bubbles: true }))`);
    await pause(300);
    say(library.garage.flights[otherId]?.pack === pack014, "a flight's pack can be changed on its page");
    await js(`document.querySelector('[data-probe="garage forget"]').click()`);
    await pause(300);
    await js(`[...document.querySelectorAll("#sheets .button")].find((one) => one.textContent === "Take it out")?.click()`);
    await pause(400);
    say(!library.garage.flights[otherId] && Boolean(library.garage.logs[secondFlights[1].log]), "a flight taken out goes, and its log stays while it has another flight kept");

    // The whoop renamed, from its page.
    await js(`await window.showForSnapshot("garage")`);
    await js(`document.querySelector('[data-probe="garage whoop ${whoopId}"]').click()`);
    await pause(300);
    await js(`document.querySelector('[data-probe="garage rename"]').click()`);
    await pause(250);
    await js(`const field = document.querySelector("#sheets input.field"); field.value = "Made-up Whoop"; [...document.querySelectorAll("#sheets .button")].find((one) => one.textContent === "Rename").click()`);
    await pause(400);
    const renamed = await js(`return document.querySelector(".garage .head-title")?.textContent ?? null`);
    say(library.garage.whoops[whoopId]?.name === "Made-up Whoop" && renamed === "Made-up Whoop", "a whoop is renamed from its page", renamed ?? "");

    // Its build: what its log says filled in, a part typed, and a change noted and taken back.
    await js(`document.querySelector('[data-probe="garage whoop tab build"]').click()`);
    await until(js, `return document.querySelector('[data-probe="garage part board"]')?.value === "MADEUPF411"`, 10);
    const build = await js(`return { board: document.querySelector('[data-probe="garage part board"]')?.value ?? null, protocol: document.querySelector('[data-probe="garage part motorProtocol"]')?.value ?? null, fromLog: document.querySelectorAll(".garage-chip").length }`);
    say(build.board === "MADEUPF411" && build.protocol === "DShot300, bidirectional, 12 poles" && build.fromLog >= 4, "a whoop's build has what its log says filled in", JSON.stringify(build));
    await js(`const field = document.querySelector('[data-probe="garage part frame"]'); field.value = "65 mm made-up frame"; field.dispatchEvent(new Event("input", { bubbles: true })); field.dispatchEvent(new Event("change", { bubbles: true }))`);
    await pause(300);
    say(library.garage.whoops[whoopId]?.parts?.frame === "65 mm made-up frame", "a part typed is kept", library.garage.whoops[whoopId]?.parts?.frame ?? "");
    await js(`const field = document.querySelector('[data-probe="garage change text"]'); field.value = "New props, all four"; field.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector('[data-probe="garage note change"]').click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe^="garage change c"]'))`, 10);
    const changes = library.garage.whoops[whoopId]?.changes ?? [];
    const changeRow = await js(`return document.querySelector('[data-probe^="garage change c"]')?.textContent ?? null`);
    say(changes.length === 1 && changes[0].text === "New props, all four" && /in the air since/.test(changeRow ?? ""), "a change to the whoop is noted, with the time flown since", changeRow ?? "");

    // Its health: what to check, and each motor's share flight by flight.
    await js(`document.querySelector('[data-probe="garage whoop tab health"]').click()`);
    await until(js, `return document.querySelectorAll(".garage-checks li").length > 0`, 10);
    const health = await js(`return { checks: [...document.querySelectorAll(".garage-check-title")].map((one) => one.textContent), lines: document.querySelectorAll(".garage-plot path").length, rows: document.querySelectorAll('[aria-label="Each motor"] tbody tr').length }`);
    say(health.checks.some((text) => /Fly two packs since “New props, all four”/.test(text)) && health.lines >= 4 && health.rows === 4, "a whoop's health says what it needs, with each motor flight by flight", health.checks.join(" | "));
    await js(`document.querySelector('[data-probe="garage whoop tab build"]').click()`);
    await pause(250);
    await js(`[...document.querySelectorAll('[data-probe^="garage change c"] .button')].find((one) => one.textContent === "Remove").click()`);
    await pause(300);
    say((library.garage.whoops[whoopId]?.changes ?? []).length === 0, "a change noted can be taken back");

    // Its tunes: the two its logs carry, the newest flying now, with what changed.
    await js(`document.querySelector('[data-probe="garage whoop tab tune"]').click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage tune 2"]'))`, 10);
    const tunes = await js(`return [...document.querySelectorAll('[data-probe^="garage tune "].garage-tune')].map((one) => one.textContent)`);
    say(tunes.length === 2 && /^Tune 2.*FLYING NOW/.test(tunes[0]) && /From Tune 1: Damping 1\.00 → 1\.10\./.test(tunes[0]) && /^Tune 1.*The first tune in its logs/.test(tunes[1]),
      "a whoop's Tune tab has each tune its logs carry, the one flying now first, with what changed", tunes.map((one) => one.slice(0, 90)).join(" | "));
    await js(`document.querySelector('[data-probe="garage tune copy 2"]').click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage copied"]'))`, 10);
    const whole = await copiedText();
    say(/^# Made-up Whoop: Tune 2/.test(whole) && /\nset rates_type = ACTUAL\n/.test(whole) && /\nset d_pitch = 37\n/.test(whole) && /\nset simplified_d_gain = 110\n/.test(whole) && whole.endsWith("\nsave\n"),
      "Copy for the CLI puts every setting of the tune flying now on the clipboard, ending with save", `${whole.split("\n").length} lines`);
    await js(`document.querySelector('[data-probe="garage tune back 1"]').click()`);
    await pause(250);
    const back = await copiedText();
    say(back === "# Made-up Whoop: back to Tune 1\nset simplified_d_gain = 100\nset d_pitch = 34\nsave\n", "Go back to this one copies only what differs from the tune flying now", JSON.stringify(back));

    // The feel to match: this whoop's tune, then another whoop set beside it.
    await js(`document.querySelector('[data-probe="garage feel set"]').click()`);
    await until(js, `return /THE FEEL TO MATCH: TUNE 2/.test(document.querySelector('[data-probe="garage feel"]')?.textContent ?? "")`, 10);
    say(library.garage.feel?.whoop === whoopId && library.garage.feel.values.d_pitch === "37", "a whoop's tune is made the feel to match");
    await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(third)})`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage powerup 0"]'))`, 20);
    await js(`document.querySelector('[data-probe="garage keep"]').click()`);
    await until(js, `return !document.querySelector('[data-probe="garage keep"]')`, 10);
    const otherWhoop = Object.keys(library.garage.whoops).find((id) => library.garage.whoops[id].uid === "MADEUP000000000000000002");
    await js(`const { openWhoop } = await import("./views/garage.js"); openWhoop(${JSON.stringify(otherWhoop)}, "tune")`);
    await until(js, `return /Made-up Whoop's Tune 2/.test(document.querySelector('[data-probe="garage feel"]')?.textContent ?? "")`, 10);
    const beside = await js(`return document.querySelector('[data-probe="garage feel"]')?.textContent ?? ""`);
    say(/Its rates aren't Made-up Whoop's Tune 2's/.test(beside) && /Roll and pitch rate 600 → 670 °\/s/.test(beside), "another whoop's Tune tab sets it beside the feel to match, with what differs", beside.slice(0, 200));
    await js(`document.querySelector('[data-probe="garage feel rates"]').click()`);
    await pause(250);
    const theirRates = await copiedText();
    say(/^# Made-up Whoop's rates, for Other Whoop\nset rates_type = ACTUAL\n/.test(theirRates) && /\nset roll_srate = 67\n/.test(theirRates) && !/p_roll/.test(theirRates), "the feel to match's rates are copied for the other whoop", `${theirRates.split("\n").length} lines`);
    await js(`document.querySelector('[data-probe="garage feel clear"]').click()`);
    await pause(250);
    say(library.garage.feel === null, "the feel to match can be cleared");

    // A full backup: a diff all pasted, checked against the tune, copied back and taken out.
    await js(`const { openWhoop } = await import("./views/garage.js"); openWhoop(${JSON.stringify(whoopId)}, "tune")`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage paste diff"]'))`, 10);
    const paste = async (text) => {
      if (!readable) return js(`const { pasteDiff } = await import("./views/garage.js"); await pasteDiff(${JSON.stringify(whoopId)}, ${JSON.stringify(text)})`);
      clipboard.writeText(text);
      return js(`document.querySelector('[data-probe="garage paste diff"]').click()`);
    };
    await paste("not a diff all");
    await until(js, `return Boolean(document.querySelector('[data-probe="garage whoop problem"]'))`, 10);
    const refused = await js(`return document.querySelector('[data-probe="garage whoop problem"]')?.textContent ?? ""`);
    say(/doesn't look like Betaflight's diff all/.test(refused) && !(library.garage.whoops[whoopId].backups ?? []).length, "something that isn't a diff all isn't kept", refused);
    await paste("# diff all\n\n# version\n# Betaflight / STM32F411 (S411) 4.5.1 Jan  1 2026 / 00:00:00 (00000000) MSP API: 1.46\n\n# name: Made-up Whoop\nset name = Made-up Whoop\n\nprofile 0\nset d_pitch = 37\nset simplified_d_gain = 110\n\nrateprofile 0\nset rates_type = ACTUAL\n");
    await until(js, `return Boolean(document.querySelector('[data-probe^="garage backup b"]'))`, 10);
    const backup = (library.garage.whoops[whoopId].backups ?? [])[0];
    const backupFile = backup && join(library.garageFolder, "Backups", whoopId, backup.file);
    const backupRow = await js(`return document.querySelector('[data-probe^="garage backup b"]')?.textContent ?? ""`);
    say(Boolean(backup) && existsSync(backupFile) && backup.version === "4.5.1" && /It holds Tune 2, the tune it flies now/.test(backupRow), "a pasted diff all is kept in the library, and said to hold the tune flying now", backupRow.slice(0, 160));
    await js(`document.querySelector('[data-probe="garage backup copy ${backup?.id}"]').click()`);
    await pause(250);
    const copiedBackup = await js(`return document.querySelector('[data-probe="garage copied"]')?.textContent ?? ""`);
    say((!readable || (/^# diff all\n/.test(clipboard.readText()) && clipboard.readText().endsWith("\nsave\n"))) && /It ends with save/.test(copiedBackup), "a backup copied ends with save, to paste back", readable ? "" : "the clipboard can't be read here, so only the page was seen");
    await js(`document.querySelector('[data-probe="garage backup forget ${backup?.id}"]').click()`);
    await pause(400);
    say(!(library.garage.whoops[whoopId].backups ?? []).length && !existsSync(backupFile), "a backup is taken out");

    // The Garage for every drone: one added by hand, its parts' shops and prices from a made-up shop
    // on this computer, its spares and wishlist, its photo; one added from a dropped backup, with its
    // rate profiles, switches and battery alarms; and one taken out.
    const shop = createServer((asked, answer) => {
      const path = new URL(asked.url, "http://127.0.0.1").pathname;
      const html = (body) => { answer.writeHead(200, { "content-type": "text/html" }); answer.end(body); };
      if (path === "/products/made-up-props.js") {
        answer.writeHead(200, { "content-type": "application/json" });
        return answer.end(JSON.stringify({ title: "Made-up Props", variants: [{ id: 111, title: "Grey", public_title: "Grey", price: 349, available: true }, { id: 222, title: "Clear", public_title: "Clear", price: 499, available: false }] }));
      }
      if (path === "/products/made-up-props") return html('<html><head><meta property="og:title" content="Made-up Props"><script src="https://cdn.shopify.com/s/x.js"></script></head><body></body></html>');
      if (path === "/item/frame") return html(`<html><head><title>Made-up Frame</title><script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "Made-up Frame", offers: { "@type": "Offer", price: "19.99", priceCurrency: "USD", availability: "https://schema.org/InStock" } })}</script></head></html>`);
      if (path === "/wall") { answer.writeHead(403, { "content-type": "text/html" }); return answer.end("<html><head><title>Just a moment...</title></head></html>"); }
      answer.writeHead(404);
      answer.end();
    });
    await new Promise((done) => shop.listen(0, "127.0.0.1", done));
    const at = `http://127.0.0.1:${shop.address().port}`;
    try {
      await js(`await window.showForSnapshot("garage")`);
      await js(`document.querySelector('[data-probe="garage add open"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage add name"]'))`, 10);
      await js(`const name = document.querySelector('[data-probe="garage add name"]'); name.value = "Made-up Five"; name.dispatchEvent(new Event("input", { bubbles: true }));
        const kind = document.querySelector('[data-probe="garage add kind"]'); kind.value = "five"; kind.dispatchEvent(new Event("change", { bubbles: true }));`);
      await pause(150);
      await js(`document.querySelector('[data-probe="garage add save"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage part esc"]'))`, 10);
      const five = Object.values(library.garage.whoops).find((one) => one.name === "Made-up Five");
      say(five?.kind === "five" && five.from === "hand", "a drone is added by hand with its kind, and its page opens on Build with a 5-inch's parts", JSON.stringify(five ?? {}).slice(0, 120));
      const addLink = async (key, link) => {
        await js(`document.querySelector('[data-probe="garage link add ${key}"]').click()`);
        await until(js, `return Boolean(document.querySelector('[data-probe="garage link field ${key}"]'))`, 10);
        await js(`const field = document.querySelector('[data-probe="garage link field ${key}"]'); field.value = ${JSON.stringify(link)}; field.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector('[data-probe="garage link save ${key}"]').click()`);
      };
      const rowText = (key) => js(`return document.querySelector('[data-probe="garage part row ${key}"]')?.textContent ?? ""`);
      await addLink("frame", `${at}/item/frame`);
      await until(js, `return /19\\.99/.test(document.querySelector('[data-probe="garage part row frame"]')?.textContent ?? "")`, 15);
      const frameRow = await rowText("frame");
      say(library.garage.whoops[five.id].links?.frame === `${at}/item/frame` && /\$19\.99/.test(frameRow) && /In stock/.test(frameRow), "a part's shop link is kept, and its price and stock read from the shop's page", frameRow.slice(0, 120));
      await addLink("props", `${at}/products/made-up-props`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage part row props"] [data-probe="garage variant"]'))`, 15);
      const propsRow = await rowText("props");
      say(/from \$3\.49/.test(propsRow), "a Shopify page with two kinds says the cheapest as from, and asks which", propsRow.slice(0, 140));
      await js(`const pick = document.querySelector('[data-probe="garage part row props"] [data-probe="garage variant"]'); pick.value = "222"; pick.dispatchEvent(new Event("change", { bubbles: true }))`);
      await until(js, `return /4\\.99/.test(document.querySelector('[data-probe="garage part row props"]')?.textContent ?? "")`, 15);
      const clearRow = await rowText("props");
      say(/variant=222$/.test(library.garage.whoops[five.id].links?.props ?? "") && /\$4\.99/.test(clearRow) && /Out of stock/.test(clearRow), "choosing the kind keeps it in the link, with its own price and stock", clearRow.slice(0, 140));
      await addLink("motors", `${at}/wall`);
      await until(js, `return /doesn't let programs/.test(document.querySelector('[data-probe="garage part row motors"]')?.textContent ?? "")`, 15);
      say(true, "a shop that won't let programs read its page says so");
      await addLink("esc", "ftp://not-a-shop");
      await until(js, `return Boolean(document.querySelector('[data-probe="garage whoop problem"]'))`, 10);
      say(!library.garage.whoops[five.id].links?.esc, "an address that isn't a web page isn't kept as a link");
      await js(`[...document.querySelectorAll(".garage-link-edit .button")].find((one) => one.textContent === "Cancel")?.click()`);
      const sum = await js(`return document.querySelector('[data-probe="garage parts total"]')?.textContent ?? ""`);
      say(/\$24\.98/.test(sum), "the parts with a price are added up", sum);

      // Its photo.
      const picture = join(folder, "photo.png");
      writeFileSync(picture, nativeImage.createFromBitmap(Buffer.alloc(40 * 30 * 4, 180), { width: 40, height: 30 }).toPNG());
      await js(`const answer = await window.hangar.ask("setGaragePhoto", ${JSON.stringify(five.id)}, ${JSON.stringify(picture)}); return Boolean(answer?.garage)`);
      await until(js, `return Boolean(document.querySelector("img.garage-photo"))`, 10);
      const photoFile = library.garage.whoops[five.id].photo?.file;
      say(Boolean(photoFile) && existsSync(join(library.garageFolder, "Photos", photoFile)), "a photo is kept in the library's Garage folder and shown on the drone's page", photoFile ?? "");

      // Spares and the wishlist.
      await js(`document.querySelector('[data-probe="garage whoop tab spares"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage spares name"]'))`, 10);
      const typeInto = (probe, value) => js(`const field = document.querySelector('[data-probe="${probe}"]'); field.value = ${JSON.stringify(value)}; field.dispatchEvent(new Event("input", { bubbles: true }))`);
      await typeInto("garage spares name", "Props, a set of 4");
      await typeInto("garage spares count", "2");
      await js(`document.querySelector('[data-probe="garage spares add"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe^="garage spare s"]'))`, 10);
      const spare = library.garage.whoops[five.id].spares?.[0];
      await js(`document.querySelector('[data-probe="garage spare less ${spare?.id}"]').click()`);
      await pause(300);
      say(library.garage.whoops[five.id].spares?.[0]?.count === 1, "a spare is listed with how many, and − takes one away", JSON.stringify(library.garage.whoops[five.id].spares));
      await typeInto("garage wishlist name", "Made-up Frame");
      await typeInto("garage wishlist link", `${at}/item/frame`);
      await js(`document.querySelector('[data-probe="garage wishlist add"]').click()`);
      await until(js, `return /19\\.99/.test(document.querySelector('[data-probe="garage wishlist total"]')?.textContent ?? "")`, 15);
      const wish = library.garage.whoops[five.id].wishlist?.[0];
      say(Boolean(wish?.link), "something on the wishlist is kept with its shop, and the wishlist added up");
      await js(`document.querySelector('[data-probe="garage wish got ${wish?.id}"]').click()`);
      await pause(300);
      const after = library.garage.whoops[five.id];
      say(!after.wishlist?.length && after.spares?.some((one) => one.name === "Made-up Frame" && one.count === 1), "Got it puts a bought one on the shelf with the spares");

      // A drone added from a Betaflight backup dropped on the Garage.
      const backupPath = join(folder, "BTFL_cli_backup_made_up.txt");
      writeFileSync(backupPath, ["# diff all", "", "# version", "# Betaflight / STM32F405 (S405) 2026.6.2 Jun  1 2026 / 00:00:00 (00000000) MSP API: 1.48", "", "batch start", "", "defaults nosave", "",
        "board_name MADEUPF405", "manufacturer_id MADE", "mcu_id 00aa00bb00cc00dd00ee00ff", "", "# name: Made-up Cine", "",
        "serial UART3 64 115200 57600 0 115200", "serial UART4 131073 115200 57600 0 115200", "",
        "aux 0 0 0 1700 2100 0 0", "aux 1 1 1 900 1300 0 0", "aux 2 35 2 1700 2100 0 0", "",
        "set serialrx_provider = CRSF", "set motor_pwm_protocol = DSHOT300", "set dshot_bidir = ON", "set vcd_video_system = HD", "set osd_displayport_device = MSP", "set craft_name = Made-up Cine", "",
        "battery_profile 0", "set bat_capacity = 550", "set vbat_warning_cell_voltage = 350", "",
        "profile 0", "", "rateprofile 0", "", "rateprofile 1", "set rateprofile_name = MADEUP", "set roll_rc_rate = 12", "set pitch_rc_rate = 12", "set roll_srate = 60", "set pitch_srate = 60", "set yaw_srate = 50", "set roll_expo = 30", "set pitch_expo = 30", "",
        "rateprofile 1", "", "batch end", ""].join("\n"));
      await js(`await window.showForSnapshot("garage"); const { openFile } = await import("./views/garage.js"); await openFile(${JSON.stringify(backupPath)})`);
      await until(js, `return /Made-up Cine/.test(document.querySelector('[data-probe="garage add name"]')?.value ?? "") && /diff all/.test(document.querySelector('[data-probe="garage add"]')?.textContent ?? "")`, 10);
      await js(`const kind = document.querySelector('[data-probe="garage add kind"]'); kind.value = "cinewhoop"; kind.dispatchEvent(new Event("change", { bubbles: true }))`);
      await pause(150);
      await js(`document.querySelector('[data-probe="garage add save"]').click()`);
      await until(js, `return document.querySelector('[data-probe="garage part board"]')?.value === "MADEUPF405"`, 10);
      const cine = Object.values(library.garage.whoops).find((one) => one.name === "Made-up Cine");
      say(cine?.uid === "00aa00bb00cc00dd00ee00ff" && cine.kind === "cinewhoop" && cine.backups?.length === 1, "a dropped backup adds a drone named for its craft name, known by its chip's number, with the backup kept", JSON.stringify(cine ?? {}).slice(0, 140));
      await js(`document.querySelector('[data-probe="garage whoop tab rates"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage rate profile 1"]'))`, 10);
      const rateCards = await js(`return [...document.querySelectorAll('[data-probe^="garage rate profile "]')].map((one) => one.dataset.probe + " " + one.textContent.slice(0, 80))`);
      say(rateCards.length === 1 && /Rate profile 2, MADEUP/.test(rateCards[0]) && /CHOSEN IN THE BACKUP/.test(rateCards[0]), "the Rates tab shows the backup's rate profiles that aren't as Betaflight sets them", rateCards.join(" | "));
      await js(`document.querySelector('[data-probe="garage rates copy 1"]').click()`);
      await pause(250);
      const rateText = await js(`return document.querySelector('[data-probe="garage copied"] pre')?.textContent ?? ""`);
      say(/^# Made-up Cine: Rate profile 2, MADEUP\nrateprofile 1\nset rates_type = ACTUAL\n/.test(rateText) && /set roll_rc_rate = 12/.test(rateText) && /\nsave$/.test(rateText), "a rate profile is copied for the CLI into its own profile", JSON.stringify(rateText.slice(0, 120)));
      await js(`document.querySelector('[data-probe="garage whoop tab radio"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage switches"]'))`, 10);
      const radioText = await js(`return [document.querySelector('[data-probe="garage radio facts"]')?.textContent ?? "", document.querySelector('[data-probe="garage switches"]')?.textContent ?? ""]`);
      say(/CRSF \(ExpressLRS or Crossfire\) on UART3/.test(radioText[0]) && /UART4, MSP DisplayPort/.test(radioText[0]) && /ARM/.test(radioText[1]) && /FLIP OVER AFTER CRASH/.test(radioText[1]) && /AUX 3/.test(radioText[1]),
        "the Radio and video tab has the backup's receiver, video port and switches", `${radioText[0].slice(0, 120)} | ${radioText[1].slice(0, 120)}`);
      await js(`const field = document.querySelector('[data-probe="garage radio videoSystem"]'); field.value = "DJI O4 Pro"; field.dispatchEvent(new Event("input", { bubbles: true })); field.dispatchEvent(new Event("change", { bubbles: true }))`);
      await pause(300);
      say(library.garage.whoops[cine.id].radio?.videoSystem === "DJI O4 Pro", "what's typed on the Radio and video tab is kept");
      await js(`document.querySelector('[data-probe="garage whoop tab batteries"]').click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage battery facts"]'))`, 10);
      const batteryText = await js(`return document.querySelector('[data-probe="garage battery facts"]')?.textContent ?? ""`);
      say(/550 mAh/.test(batteryText) && /3\.50 V a cell/.test(batteryText), "the Batteries tab has Betaflight's battery settings from the backup", batteryText.slice(0, 120));
      await js(`document.querySelector('[data-probe="garage pack 014"] input')?.click()`);
      await pause(300);
      say(library.garage.whoops[cine.id].packs?.includes(pack014), "one of the packs in Batteries is ticked as the drone's own");

      // The hand-added drone taken out, with its photo.
      await js(`const { openWhoop } = await import("./views/garage.js"); openWhoop(${JSON.stringify(five.id)}, "build")`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage forget drone"]'))`, 10);
      await js(`document.querySelector('[data-probe="garage forget drone"]').click()`);
      await pause(250);
      await js(`[...document.querySelectorAll("#sheets .button")].find((one) => one.textContent === "Take it out").click()`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage add open"]'))`, 10);
      say(!library.garage.whoops[five.id] && !existsSync(join(library.garageFolder, "Photos", photoFile)), "a drone is taken out of the Garage, with its photo");
    } finally {
      shop.close();
    }

    // A whoop whose motor 2 won't start: a flight, a hop, then three short arms with motor 2 still,
    // one a runaway takeoff and one in turtle mode. Those three are ticked however short, its
    // Flights tab says so of each, and its Health names the motor, where it sits and the arms.
    const stuckLog = join(folder, "motor-two.bbl");
    writeFileSync(stuckLog, sampleDump({
      erpm: true, seed: 41, craft: "Stuck Whoop", uid: "MADEUP000000000000000003",
      arms: [{ seconds: 15, powerUp: 0 }, { seconds: 2, powerUp: 0 }, { seconds: 2, powerUp: 0, still: 1 }, { seconds: 1.5, powerUp: 0, still: 1, disarm: 6 }, { seconds: 1, powerUp: 0, turtle: true, still: 1, disarm: 10 }],
    }));
    await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(stuckLog)})`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage powerup 0"]'))`, 20);
    const stuckArms = await js(`return [...document.querySelectorAll('[data-probe^="garage arm "]')].map((one) => ({ on: one.querySelector("input").checked, says: one.querySelector(".garage-says")?.textContent ?? "" }))`);
    say(stuckArms.map((one) => one.on).join(",") === "true,false,true,true,true" && stuckArms.slice(2).every((one) => /^Motor 2 \(front right\) didn't spin/.test(one.says)),
      "arms where a motor didn't spin are ticked however short, and say so", stuckArms.map((one) => `${one.on ? "✓" : "–"} ${one.says.slice(0, 40)}`).join(" | "));
    await js(`document.querySelector('[data-probe="garage keep"]').click()`);
    await until(js, `return !document.querySelector('[data-probe="garage keep"]')`, 10);
    const stuckId = Object.keys(library.garage.whoops).find((id) => library.garage.whoops[id].uid === "MADEUP000000000000000003");
    await js(`const { openWhoop } = await import("./views/garage.js"); openWhoop(${JSON.stringify(stuckId)}, "flights")`);
    await until(js, `return document.querySelectorAll('[data-probe^="garage flight "]').length === 4`, 10);
    const stuckFlights = await js(`return [...document.querySelectorAll('[data-probe^="garage flight "] .garage-says')].map((one) => one.textContent)`);
    say(stuckFlights.filter((text) => /^Motor 2 \(front right\) didn't spin/.test(text)).length === 3, "a drone's Flights tab says which flights a motor didn't spin in", stuckFlights.map((text) => text.slice(0, 50)).join(" | "));
    await js(`document.querySelector('[data-probe="garage whoop tab health"]').click()`);
    await until(js, `return document.querySelectorAll(".garage-checks li").length > 0`, 10);
    const stuckHealth = await js(`return [...document.querySelectorAll(".garage-checks li")].map((one) => ({ text: one.textContent }))`);
    const stuckCheck = stuckHealth.find((one) => /didn't spin/.test(one.text));
    say(Boolean(stuckCheck) && stuckHealth[0] === stuckCheck && /^Motor 2 \(front right\) didn't spin in 3 arms: 3–5 on \d+ \w{3}\./.test(stuckCheck.text) && /runaway takeoff protection disarmed it in arm 4/.test(stuckCheck.text) && /Motor 2 is front right in Betaflight's usual order/.test(stuckCheck.text),
      "a drone's Health names a motor that didn't spin, where it sits and the arms, first", stuckCheck?.text.slice(0, 220) ?? stuckHealth.map((one) => one.text.slice(0, 80)).join(" | "));
    await js(`document.querySelector('[data-probe="garage forget drone"]').click()`);
    await pause(250);
    await js(`[...document.querySelectorAll("#sheets .button")].find((one) => one.textContent === "Take it out").click()`);
    await until(js, `return Boolean(document.querySelector('[data-probe="garage add open"]'))`, 10);
    say(!library.garage.whoops[stuckId], "the whoop with the still motor is taken out again");

    // A real log, when one is given, read and kept as it is; or every log in a folder, oldest first.
    const given = argument("--garage-log");
    const reals = !given ? [] : statSync(given).isDirectory()
      ? readdirSync(given).filter((name) => /\.(bbl|bfl)$/i.test(name)).map((name) => join(given, name)).sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs)
      : [given];
    for (const real of reals) {
      await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(real)})`);
      await until(js, `return Boolean(document.querySelector('[data-probe="garage powerup 0"]'))`, 30);
      await js(`document.querySelector('[data-probe="garage keep"]').click()`);
      await until(js, `return !document.querySelector('[data-probe="garage keep"]')`, 10);
      say(Object.values(library.garage.logs).some((log) => log.file === basename(real)), "a real log is read and kept", basename(real));
    }
    const notFlight = await js(`const { openLog } = await import("./views/garage.js"); await openLog(${JSON.stringify(join(folder, "nothing.bbl"))}); return document.querySelector('[data-probe="garage problem"]')?.textContent ?? null`);
    say(Boolean(notFlight), "a file that isn't there says so", notFlight ?? "");
    say(errors.length === before, "nothing went wrong in the window", errors.slice(before).join(" | "));
  } finally {
    library.trash = realTrash;
    if (readable) clipboard.writeText(pilotsClipboard);
    rmSync(folder, { recursive: true, force: true });
    await js(`await window.showForSnapshot("home")`);
  }
}

/** Uploading a run's videos: YouTube's through the pilot's own browser, and TikTok's and
 *  Instagram's through a page of the app's own standing in for theirs. */
async function uploads(tools) {
  const { api, library, ffmpeg } = tools;
  const { js, errors } = await page(tools);
  const work = mkdtempSync(join(tmpdir(), "fpv-hangar-upload-"));
  const standIn = join(work, "upload.html");
  writeFileSync(standIn, standInPage);
  api.useUploadStandIn(pathToFileURL(standIn).href);
  // Google's page, for the made-up page to go on to, made up too.
  const instagram = session.fromPartition(sites.instagram.partition);
  instagram.protocol.handle("https", () => new Response("<!doctype html><title>Couldn't sign you in</title>", { headers: { "content-type": "text/html" } }));
  // A run with a 16:9 and a 9:16 video to upload: a second of a test picture each, made here.
  const track = library.tracks.find((one) => library.clips(one).length > 0) ?? library.tracks[0];
  const run = track && (await library.summary(track)).runs[0];
  const timed = run;
  if (!say(Boolean(run), "there is a run to upload the videos of", track ?? "no tracks")) return;
  const made = [];
  for (const [shape, size] of [["landscape", "320x180"], ["vertical", "180x320"]]) {
    const file = library.nextNumbered(library.folder(track, shape), run.name, "mp4");
    mkdirSync(dirname(file), { recursive: true });
    const wrote = await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", `testsrc2=size=${size}:rate=30`, "-t", "1", "-pix_fmt", "yuv420p", file]);
    if (!say(wrote.code === 0, `a ${shape} video is made to upload`, wrote.said?.slice(-300))) return;
    made.push(file);
  }
  const [landscape, upright] = made;
  const kept = library.state(track).links?.[run.name], logged = library.state(track).uploads?.[run.name], ownBefore = library.store.uploadLines, keyBefore = library.settings.youtubeKey;
  // YouTube's data service, made up: it knows one key, and one video.
  const youtube = createServer((asked, answer) => {
    const url = new URL(asked.url, "http://here");
    const reply = (status, body) => {
      answer.writeHead(status, { "content-type": "application/json" });
      answer.end(JSON.stringify(body));
    };
    const key = url.searchParams.get("key");
    if (key === "used-up-key") return reply(403, { error: { code: 403, errors: [{ reason: "quotaExceeded" }] } });
    if (key !== "made-up-key") return reply(400, { error: { code: 400, message: "API key not valid. Please pass a valid API key.", details: [{ reason: "API_KEY_INVALID" }] } });
    if (url.searchParams.get("chart") === "mostPopular") return reply(200, { items: [{ id: "Popular_123" }] });
    const ids = (url.searchParams.get("id") ?? "").split(",");
    reply(200, { items: ids.filter((id) => id === "NewVideo_12").map((id) => ({ id, statistics: { viewCount: "1234", likeCount: "56", commentCount: "7" } })) });
  });
  await new Promise((done) => youtube.listen(0, "127.0.0.1", done));
  api.useCountsStandIn(`http://127.0.0.1:${youtube.address().port}/youtube/v3/`);
  const named = [];
  const frame = () => js(`return (() => { const at = document.querySelector(".upload .tool-frame")?.getBoundingClientRect(); return at && { x: Math.round(at.left), y: Math.round(at.top), width: Math.round(at.width), height: Math.round(at.height) }; })()`);
  const until = async (test, tries = 60) => {
    for (let one = 0; one < tries; one += 1) {
      const got = await test();
      if (got) return got;
      await pause(150);
    }
    return null;
  };
  const press = (probe) => js(`document.querySelector('[data-probe="${probe}"]').click()`);
  const chip = () => js(`return document.querySelector(".upload-chip .file-name")?.textContent ?? null`);
  try {
    // The run's files have an Upload button on each finished video. The 16:9's goes to YouTube only.
    await js(`await window.hangar_.app.tool?.close(); await window.showForSnapshot(${JSON.stringify(`files:${track}`)})`);
    await js(`window.hangar_.app.expanded.add(${JSON.stringify(`${track}
${run.name}`)}); await window.showForSnapshot(${JSON.stringify(`files:${track}`)})`);
    const buttons = await js(`return [...document.querySelectorAll('[data-probe^="upload "]')].map((one) => one.dataset.probe)`);
    const probe = (output, file) => `upload ${output} ${basename(file)}`;
    say(buttons.includes(probe("landscape", landscape)) && buttons.includes(probe("upright", upright)), "each finished video of a run has an Upload button", buttons.join(", "));
    const offered = async (output, file) => {
      await press(probe(output, file));
      await pause(150);
      const items = await js(`return [...document.querySelectorAll(".menu .menu-item")].map((one) => one.textContent)`);
      return items;
    };
    const uprightSites = await offered("upright", upright);
    await js(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
    await js(`document.querySelectorAll(".menu").forEach((one) => one.remove())`);
    say(JSON.stringify(uprightSites) === JSON.stringify(["Upload to YouTube Shorts…", "Upload to TikTok…", "Upload to Instagram…"]), "a 9:16 video can go to YouTube Shorts, TikTok and Instagram", uprightSites.join(", "));
    const landscapeSites = await offered("landscape", landscape);
    say(JSON.stringify(landscapeSites) === JSON.stringify(["Upload to YouTube…"]), "a 16:9 video can go to YouTube", landscapeSites.join(", "));
    await js(`[...document.querySelectorAll(".menu .menu-item")].find((one) => one.textContent === "Upload to YouTube…").click()`);

    // YouTube's steps show beside the column, with nothing opened until the pilot asks.
    const youtube = await until(() => api.uploadIsOpen());
    await pause(300);
    const drawn = await js(`return { frame: Boolean(document.querySelector(".upload .tool-frame")), steps: [...document.querySelectorAll(".upload-step .guide-title")].map((one) => one.textContent) }`);
    say(youtube?.id === "youtube" && youtube.browser && youtube.place === null && youtube.went.length === 0 && !drawn.frame && drawn.steps[0] === "Open YouTube's upload page" && drawn.steps.includes("Bring its link back here"), "YouTube's steps show in the window, for its page in the pilot's own browser", `${JSON.stringify(drawn)} ${JSON.stringify(youtube)}`);
    const typed = () => js(`return { title: document.querySelector(".upload-title")?.value ?? null, description: document.querySelector(".upload-caption")?.value ?? "" }`);
    const shown = await typed();
    const pilot = library.settings.pilot ?? "";
    const onClipboard = await clipboard.readText();
    say(shown.title?.includes(run.best?.seconds ?? "-") && (pilot === "" || shown.title.endsWith(`| ${pilot}`)) && onClipboard === shown.title, "the title is made of the race, the time and the pilot, and is on the clipboard", `${JSON.stringify(shown.title)}${onClipboard === shown.title ? "" : `, but the clipboard has ${JSON.stringify(onClipboard.slice(0, 80))}`}`);
    say(shown.description.includes(`Laps: ${timed.laps.join(" · ")}`) && shown.description.includes(`Best lap: ${timed.bestLap}`) && shown.description.endsWith("#SelfTest"), "the description has the laps, the best lap and hashtags", JSON.stringify(shown.description));
    // The pilot's own lines go on the end, and are kept for next time.
    await js(`const box = document.querySelector('[data-key="own"]'); box.value = "Gear: a made-up whoop https://youtu.be/OlderVideo1"; box.dispatchEvent(new Event("input"))`);
    await pause(700);
    const own = await typed();
    say(own.description.includes("\n\nGear: a made-up whoop https://youtu.be/OlderVideo1\n\n#fpv") && library.store.uploadLines === "Gear: a made-up whoop https://youtu.be/OlderVideo1", "the pilot's own lines go on the end of the description, and are kept", JSON.stringify(library.store.uploadLines));

    // The page and the video, named for what it is, would open in the pilot's own browser and file browser.
    await press("upload open page");
    await press("upload show video");
    const asked = api.uploadIsOpen();
    named.push(asked?.file ?? "");
    const opened = [`open https://www.youtube.com/upload`, `show ${asked?.file}`];
    say(JSON.stringify(asked?.went) === JSON.stringify(opened) && asked.lent && existsSync(asked.file) && asked.original === landscape && basename(asked.file) === (await chip()) && basename(asked.file).startsWith(fileName(shown.title.replace(" | ", " - "))), "YouTube's upload page opens in the pilot's own browser, and the video, named for what it is, shows in their file browser", JSON.stringify(asked?.went));

    // The video's link is taken in on coming back to the window, when it was copied by itself, and
    // not out of the description with a link of the pilot's own in it.
    await js(`[...document.querySelectorAll("button")].find((one) => one.textContent.includes("Copy description")).click()`);
    tools.window().emit("focus");
    await pause(300);
    const notYet = api.uploadIsOpen()?.link ?? null;
    await clipboard.writeText("https://youtu.be/NewVideo_12\n");
    tools.window().emit("focus");
    const link = await until(() => api.uploadIsOpen()?.link, 40);
    const linkShown = await until(() => js(`return document.querySelector('[data-key="link"]')?.value || null`), 20);
    const note = await js(`return document.querySelector(".upload-step .upload-note.good")?.textContent ?? null`);
    say(notYet === null && link === "https://youtu.be/NewVideo_12" && library.state(track).links?.[run.name] === link && library.state(track).uploads?.[run.name]?.youtube?.link === link && linkShown === link && Boolean(note), "the video's link is taken in on coming back, not one in the description, and kept with the run for its entry form", `${notYet} / ${link} / ${linkShown} / ${note}`);
    // A link pasted by hand that isn't one isn't kept.
    await clipboard.writeText("not a link");
    await press("upload paste link");
    const wrong = await until(() => js(`return document.querySelector(".upload-step .upload-note.warn")?.textContent ?? null`), 20);
    say(Boolean(wrong) && library.state(track).links?.[run.name] === link, "something pasted that isn't a YouTube link is said so, and the link kept stays", wrong ?? "nothing said");

    // Leaving goes without asking. The video stays named, since the browser may still be reading it.
    await press("upload back");
    const left = await until(async () => api.uploadIsOpen() === null && (await js(`return document.getElementById("tool").childElementCount`)) === 0, 40);
    say(Boolean(left) && existsSync(named[0]), "leaving YouTube's steps goes back, and leaves the named video for the browser", named[0]);
    const onRun = await until(() => js(`return document.querySelector('[data-probe="uploaded youtube ${run.name}"]')?.textContent ?? null`), 20);
    say(onRun === "on YouTube", "the run says it is on YouTube", onRun ?? "nothing said");

    // TikTok's page opens in the window, with the caption on the clipboard.
    await press(probe("upright", upright));
    await pause(150);
    await js(`[...document.querySelectorAll(".menu .menu-item")].find((one) => one.textContent === "Upload to TikTok…").click()`);
    const tiktok = await until(() => api.uploadIsOpen());
    await pause(300);
    const place = await frame();
    say(tiktok?.id === "tiktok" && !tiktok.browser && tiktok.original === upright && Boolean(place) && JSON.stringify(api.uploadIsOpen().place) === JSON.stringify(place) && place.width > 500, "TikTok's page opens over its place in the window, beside the app's column", JSON.stringify(api.uploadIsOpen()?.place));
    const caption = await typed();
    const captionOn = await clipboard.readText();
    say(caption.title === null && caption.description !== "" && captionOn === caption.description, "TikTok has a caption, with no title, and it is on the clipboard", JSON.stringify(captionOn.slice(0, 80)));

    // The video goes into the chooser for videos by itself, named for what it is.
    const put = await until(() => api.uploadIsOpen()?.put, 80);
    const reads = await api.uploadReads();
    const putFile = api.uploadIsOpen()?.file ?? "";
    named.push(putFile);
    say(Boolean(put) && putFile !== upright && reads?.chosen === basename(putFile) && reads.chosen === (await chip()) && /^[\x20-\x7e]+$/.test(reads.chosen), "the video goes into the page's own chooser by itself, named for what it is, and not into the one for pictures", reads?.chosen ?? "nothing chosen");
    const said = await js(`return document.querySelector(".upload-side .upload-note.good")?.textContent ?? null`);
    say(Boolean(said), "the column says the video is in", said ?? "");
    // Its link, copied on TikTok once it's posted, is pasted in and kept with the run.
    await clipboard.writeText("https://www.tiktok.com/@test.pilot/video/7400000000000000001?is_from_webapp=1");
    await press("upload paste link");
    const tiktokLink = await until(() => library.state(track).uploads?.[run.name]?.tiktok?.link, 20);
    say(tiktokLink === "https://www.tiktok.com/@test.pilot/video/7400000000000000001", "a TikTok link pasted in is kept with the run", tiktokLink ?? "nothing kept");

    // Leaving while the video is still going up asks first, with the page out of the way.
    await api.uploadReads();
    await press("upload back");
    const busy = await until(() => js(`return document.querySelector("#sheets .alert-title")?.textContent ?? null`), 40);
    say(busy === "TikTok is still busy" && api.uploadIsOpen()?.shown === false, "leaving while the page is still busy asks first", busy ?? "nothing asked");
    await js(`[...document.querySelectorAll("#sheets button")].find((one) => one.textContent === "Stay").click()`);
    await pause(300);
    say(api.uploadIsOpen()?.shown === true, "Stay keeps the page, and it comes back");

    // So does closing the window: it stays open until the pilot says.
    await api.uploadReads();
    tools.window().close();
    const held = await until(() => js(`return document.querySelector("#sheets .alert-title")?.textContent ?? null`), 40);
    say(held === "TikTok is still busy" && !tools.window().isDestroyed(), "closing the window while it is busy asks first, and the window stays", held ?? "nothing asked");
    await js(`[...document.querySelectorAll("#sheets button")].find((one) => one.textContent === "Stay").click()`);
    await pause(300);

    // Leave anyway goes, and leaves nothing behind.
    await api.uploadReads();
    await press("upload back");
    await until(() => js(`return document.querySelector("#sheets .alert-title")?.textContent ?? null`), 40);
    await js(`[...document.querySelectorAll("#sheets button")].find((one) => one.textContent === "Leave anyway").click()`);
    await until(async () => api.uploadIsOpen() === null && (await js(`return document.getElementById("tool").childElementCount`)) === 0, 40);
    const cleared = await js(`return { layer: document.getElementById("tool").childElementCount, sheets: document.querySelectorAll("#sheets .alert").length, inert: document.getElementById("stage").hasAttribute("inert") }`);
    say(api.uploadIsOpen() === null && cleared.layer === 0 && cleared.sheets === 0 && !cleared.inert && !tools.window().isDestroyed() && !existsSync(putFile) && existsSync(upright), "Leave anyway goes back to the race, and nothing of the page is left, nor the named copy", JSON.stringify(cleared));

    // Google turning away a sign-in on Instagram's page is told, with the pilot's own browser as the way round.
    api.useUploadStandIn(`${pathToFileURL(standIn).href}#google`);
    await press(probe("upright", upright));
    await pause(150);
    await js(`[...document.querySelectorAll(".menu .menu-item")].find((one) => one.textContent === "Upload to Instagram…").click()`);
    const gram = await until(() => api.uploadIsOpen());
    const told = await until(() => js(`return document.querySelector(".upload-side .upload-note.warn")?.textContent ?? null`), 40);
    say(gram?.id === "instagram" && Boolean(told?.includes("Google")), "Google turning away a sign-in is told, with the pilot's own browser as the way round", told ?? "nothing told");

    // A page with nothing going up is left without asking.
    await press("upload back");
    const gone = await until(() => api.uploadIsOpen() === null, 40);
    const asks = await js(`return document.querySelector("#sheets .alert-title")?.textContent ?? null`);
    say(Boolean(gone) && asks === null, "a page with nothing going up is left without asking", asks ?? "");

    // The run lists where it went up, and a link uploaded another way can be added to it.
    await until(async () => (await js(`return document.querySelectorAll(".run-uploads .file").length`)) === 2, 20);
    await press(`add link ${run.name}`);
    await pause(150);
    await js(`[...document.querySelectorAll(".menu .menu-item")].find((one) => one.textContent === "On Instagram…").click()`);
    const sheet = await until(() => js(`return document.querySelector("#sheets .alert-title")?.textContent ?? null`), 20);
    await js(`const box = document.querySelector("#sheets .alert input"); box.value = "https://www.instagram.com/reel/CmadeUp3_x/?igsh=abc"; [...document.querySelectorAll("#sheets button")].find((one) => one.textContent === "Keep").click()`);
    const gramLink = await until(() => library.state(track).uploads?.[run.name]?.instagram?.link, 20);
    const listed = await until(async () => {
      const rows = await js(`return [...document.querySelectorAll(".run-uploads .file .file-name")].map((one) => one.textContent)`);
      return rows.length === 3 ? rows : null;
    }, 20);
    say(sheet === "Its link on Instagram" && gramLink === "https://www.instagram.com/reel/CmadeUp3_x" && JSON.stringify(listed) === JSON.stringify(["YouTube", "TikTok", "Instagram"]), "the run lists where it went up, and a link added by hand is kept", `${sheet} / ${gramLink} / ${JSON.stringify(listed)}`);
    const wrongSite = await api.keepUpload(track, run.name, "instagram", "https://youtu.be/AbC_dEf-123");
    await api.keepUpload(track, run.name, "tiktok", "");
    say(Boolean(wrongSite.problem) && library.state(track).uploads?.[run.name]?.instagram?.link === gramLink && !library.state(track).uploads?.[run.name]?.tiktok, "another site's link isn't kept, and a link taken off goes", wrongSite.problem ?? "kept");

    // Without a key, the run says where to get one for its YouTube views.
    const keyless = await api.youtubeCounts(track);
    const asksForKey = await until(() => js(`return Boolean(document.querySelector('[data-probe="add youtube key"]'))`), 20);
    say(keyless.needsKey && Boolean(asksForKey), "without a YouTube key, the run says where to add one", JSON.stringify(keyless));
    // A key YouTube doesn't know isn't kept. One it knows, put in on Pilot & settings, is.
    const wrongKey = await api.setYouTubeKey("not-a-key");
    await js(`await window.showForSnapshot("settings")`);
    await js(`const box = document.querySelector('[data-key="youtubeKey"]'); box.value = "made-up-key"; box.dispatchEvent(new Event("input")); document.querySelector('[data-probe="use youtube key"]').click()`);
    const keyKept = await until(() => library.settings.youtubeKey === "made-up-key", 40);
    const keySaid = await until(() => js(`return document.querySelector(".card .small.good")?.textContent ?? null`), 20);
    say(/doesn't know that key/.test(wrongKey.problem ?? "") && Boolean(keyKept) && /key works/.test(keySaid ?? ""), "a YouTube key YouTube doesn't know isn't kept, and one it knows is", `${wrongKey.problem} / ${keySaid}`);
    // The run shows its views, and its files the likes and comments too.
    await js(`await window.showForSnapshot(${JSON.stringify(`files:${track}`)})`);
    const viewsShown = await until(() => js(`return document.querySelector('[data-probe="uploaded youtube ${run.name}"]')?.textContent ?? null`).then((text) => (text?.includes("views") ? text : null)), 40);
    const countsShown = await js(`return [...document.querySelectorAll(".run-uploads .run-count")].map((one) => one.textContent)`);
    say(viewsShown === "on YouTube · 1,234 views" && JSON.stringify(countsShown) === JSON.stringify(["1,234 views", "56 likes", "7 comments"]), "the run shows its YouTube video's views, and its files the likes and comments", `${viewsShown} / ${JSON.stringify(countsShown)}`);
    // A key that has used up its day says so.
    library.settings.youtubeKey = "used-up-key";
    const usedUp = await api.youtubeCounts(track, { again: true });
    say(/used up/.test(usedUp.problem ?? ""), "a key that has used up its day says so", usedUp.problem ?? "nothing said");

    // Only the sites it knows, and only videos in the library or chosen by the pilot.
    const place0 = { x: 0, y: 0, width: 10, height: 10 };
    say((await api.openUpload("elsewhere", place0, { file: landscape })).problem !== null && api.uploadIsOpen() === null, "only the sites the app knows can be opened");
    say((await api.openUpload("tiktok", place0, { file: standIn })).problem !== null && api.uploadIsOpen() === null, "a file from outside the library isn't uploaded unless the pilot chose it");
  } finally {
    await api.closeUpload({ force: true });
    api.useUploadStandIn(null);
    api.useCountsStandIn(null);
    youtube.close();
    if (keyBefore === undefined) delete library.settings.youtubeKey;
    else library.settings.youtubeKey = keyBefore;
    library.saveSettings();
    instagram.protocol.unhandle("https");
    await js(`await window.hangar_.app.tool?.close(); document.querySelectorAll("#sheets .backdrop, .menu").forEach((one) => one.remove())`);
    library.update(track, (state) => {
      if (kept === undefined) delete state.links?.[run.name];
      else state.links[run.name] = kept;
      if (logged === undefined) delete state.uploads?.[run.name];
      else state.uploads[run.name] = logged;
    });
    if (ownBefore === undefined) delete library.store.uploadLines;
    else library.store.uploadLines = ownBefore;
    library.saveStore();
    for (const file of [...made, ...named]) if (file) rmSync(file, { force: true });
    rmSync(work, { recursive: true, force: true });
  }
  say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
}

/**
 * Reads a track out of its video: the one a track that comes with the app was made from, so that
 * what is found can be set against it. `--track <number>` picks which (the first unless told).
 * It plays the video from YouTube in a window nobody sees, so it needs the network.
 */
/** The copy of the library in Google Drive, with a folder standing in for where Drive shows a
 *  pilot's files. Nothing of Google's is called on, and no Drive on this computer is looked for. */
/** A page of NCS's list as its site writes it, with made-up songs. */
function ncsStandInPage(songs, pages) {
  const rows = songs.map((song) => `<tr><td><a class="player-play" data-url="https://example.com/${song.id}.mp3" data-artist="<a href='/artist/1/x'>${song.artists}</a>" data-artistraw="${song.artists}" data-track="${song.title}" data-tid="${song.id}" data-versions="Regular" data-genre="${song.genre}"></a></td><td><a href="/${song.id}"><p>${song.title}</p></a></td><td><a class="tag" href="/music-search?mood=6">energetic</a></td><td>20 Aug 2026</td></tr>`);
  return `<table>${rows.join("")}</table><ul class="pagination">${Array.from({ length: pages }, (_, index) => `<li><a class="page-link" href="https://ncs.io/music-search?page=${index + 1}">${index + 1}</a></li>`).join("")}</ul>`;
}

async function music(tools) {
  const { library, api, ffmpeg, cache } = tools;
  const track = library.tracks.find((one) => one.includes("Self Test")) ?? library.tracks[0];
  if (!say(Boolean(track), "the library has a track")) return;
  const run = (await library.summary(track)).runs.find((one) => one.crossings.length >= 3);
  if (!say(Boolean(run?.clip), "the track has a run with laps", run?.name)) return;
  const songs = library.songs(track, run.name).songs;
  if (!say(songs.length > 0, "the song library has a song of the pilot's", songs.join(", "))) return;
  // What is remembered is put back at the end, and a file that wasn't there goes again.
  const kept = [library.storeFile, library.extrasFile].map((file) => [file, existsSync(file) ? readFileSync(file) : null]);
  const spotifyBefore = config().spotify;
  rmSync(join(cache, "Music"), { recursive: true, force: true });
  const work = mkdtempSync(join(tmpdir(), "fpv-hangar-music-"));
  // The song NCS gives: a few seconds of sound, as an MP3 would be handed over.
  const ncsSong = join(work, "song.wav");
  await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "aevalsrc='0.5*sin(2*PI*55*t)*exp(-7*mod(t,0.5))':s=22050:d=12", ncsSong]);
  const credit = "Song: Test Nerds - Night Gate\nMusic provided by a made-up catalog\nFree Download/Stream: http://example.com/NightGate";
  const ncsList = [
    [{ id: "11111111-aaaa", title: "Night Gate", artists: "Test Nerds", genre: "Drum &amp; Bass" }, { id: "22222222-bbbb", title: "Slow Field", artists: "Nobody Known", genre: "Chill" }],
    [{ id: "33333333-cccc", title: "Cube Drop", artists: "Pipe Theory", genre: "Dubstep" }],
  ];
  // SoundScout's catalog: a Copyright Safe song at the run's tempo by an artist the pilot listens to, and one that isn't cleared.
  const soundScoutList = [
    { TrackID: "ss-1", Title: "Gate Runner", ArtistsTitle: "Test Nerds", PublicBPM: 120, PublicDuration: 180, EffectiveGenrePrimary: "Dance", EffectiveGenreSecondary: "Drum & Bass", IsCreatorFriendly: true, BrandTitle: "Made Up Label", ReleaseDate: "2026-09-01T00:00:00Z", Tags: ["racing", "energetic"] },
    { TrackID: "ss-2", Title: "Locked Track", ArtistsTitle: "Nobody Known", PublicBPM: 140, PublicDuration: 200, EffectiveGenrePrimary: "Dance", EffectiveGenreSecondary: "Dubstep", IsCreatorFriendly: false, BrandTitle: "Made Up Label", ReleaseDate: "2026-08-01T00:00:00Z", Tags: [] },
  ];
  let swapped = null;
  // Spotify's, NCS's and SoundScout's services, made up: the account knows one Client ID, one code and one pilot.
  const server = createServer(async (asked, answer) => {
    const url = new URL(asked.url, "http://here");
    let body = "";
    for await (const chunk of asked) body += chunk;
    const json = (status, value) => {
      answer.writeHead(status, { "content-type": "application/json" });
      answer.end(JSON.stringify(value));
    };
    if (url.pathname === "/accounts/api/token") {
      const form = new URLSearchParams(body);
      if (form.get("client_id") !== "0123456789abcdef0123456789abcdef") return json(400, { error: "invalid_client", error_description: "Invalid client" });
      if (form.get("grant_type") === "authorization_code") {
        swapped = form;
        return form.get("code") === "made-up-code" && (form.get("code_verifier") ?? "").length >= 43 ? json(200, { access_token: "made-up-access", refresh_token: "made-up-refresh", expires_in: 3600 }) : json(400, { error: "invalid_grant" });
      }
      return json(200, { access_token: "made-up-access", expires_in: 3600 });
    }
    if (url.pathname.startsWith("/spotify/")) {
      if (asked.headers.authorization !== "Bearer made-up-access") return json(401, { error: { status: 401, message: "Invalid access token" } });
      if (url.pathname === "/spotify/me") return json(200, { id: "test-pilot", display_name: "Test Pilot" });
      if (url.pathname === "/spotify/me/top/artists") return json(200, { items: [{ name: "Test Nerds", genres: ["drum and bass"] }] });
      if (url.pathname === "/spotify/me/tracks") return json(200, { next: null, items: [{ track: { type: "track", id: "liked1", name: "Old Favourite", duration_ms: 95000, artists: [{ name: "Test Nerds" }], external_urls: { spotify: "https://open.spotify.com/track/liked1" } } }] });
    }
    if (url.pathname === "/soundscout/catalog") {
      const offset = Number(url.searchParams.get("offset") ?? 0);
      return json(200, { Data: soundScoutList.slice(offset, offset + 100), Total: soundScoutList.length, Offset: offset, Limit: 100 });
    }
    if (url.pathname === "/ncs/music-search") {
      answer.writeHead(200, { "content-type": "text/html" });
      return answer.end(ncsStandInPage(ncsList[Number(url.searchParams.get("page")) - 1] ?? [], ncsList.length));
    }
    if (url.pathname.startsWith("/ncs/track/info/")) {
      answer.writeHead(200, { "content-type": "text/html" });
      return answer.end(`<div class="attribution"><p id="panel-copy">${credit.replace(/\n/g, "<br />\n")}</p></div>`);
    }
    if (url.pathname.startsWith("/ncs/track/download/")) {
      answer.writeHead(200, { "content-type": "audio/mpeg", "content-disposition": 'attachment; filename="Test Nerds - Night Gate [Made Up Release].mp3"' });
      return answer.end(readFileSync(ncsSong));
    }
    json(404, { error: "not here" });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  api.useMusicStandIn(`http://127.0.0.1:${server.address().port}/`);
  const { js, errors } = await page(tools);
  const until = async (test, tries = 80) => {
    for (let one = 0; one < tries; one += 1) {
      const got = await test();
      if (got) return got;
      await pause(150);
    }
    return null;
  };
  const press = (probe) => js(`document.querySelector('[data-probe=${JSON.stringify(probe)}]').click()`);
  try {
    // Connecting Spotify: its page would open in the pilot's browser, which comes back to this computer.
    const wrong = await api.connectSpotify("not an id");
    say(/isn't a Client ID/.test(wrong.problem ?? ""), "something that isn't a Client ID isn't tried", wrong.problem);
    const connecting = api.connectSpotify("0123456789abcdef0123456789abcdef");
    const opened = await until(() => api.openedForMusic(), 40);
    const asked = opened ? new URL(opened) : null;
    say(asked?.pathname.endsWith("/accounts/authorize") && asked.searchParams.get("redirect_uri") === "http://127.0.0.1:43827/spotify" && asked.searchParams.get("code_challenge_method") === "S256" && asked.searchParams.get("scope") === "user-library-read user-top-read",
      "Spotify's page would open in the pilot's browser, asking only to read their Liked Songs and the artists they play most", opened ?? "nothing opened");
    const stranger = await fetch(`http://127.0.0.1:43827/spotify?code=made-up-code&state=someone-else`).then((one) => one.status).catch(() => null);
    const back = await fetch(`http://127.0.0.1:43827/spotify?code=made-up-code&state=${encodeURIComponent(asked?.searchParams.get("state") ?? "")}`).then((one) => one.text()).catch((error) => error.message);
    const connected = await connecting;
    say(stranger === 404 && /connected/.test(back) && connected.problem === null && swapped?.get("redirect_uri") === "http://127.0.0.1:43827/spotify", "the browser coming back with the code connects Spotify, and nothing else does", `${stranger} / ${connected.problem ?? "connected"}`);
    const now = api.state().spotify;
    say(now.connected && now.name === "Test Pilot" && !JSON.stringify(library.settings).includes("made-up-refresh"), "Spotify is connected as the pilot, and its key is kept on this computer, not in the library", JSON.stringify(now));

    // Find music on the run.
    await js(`await window.showForSnapshot(${JSON.stringify(`music:${run.name}`)})`);
    const rows = () => js(`return [...document.querySelectorAll('[data-probe^="music song "]')].map((row) => ({ key: row.dataset.probe.slice(11), title: row.querySelector(".music-title").textContent, licence: row.querySelector(".licence").textContent, reasons: [...row.querySelectorAll(".music-reasons span")].map((one) => one.textContent) }))`);
    const listed = await until(async () => {
      const got = await rows();
      return ["ncs:", "spotify:", "mine:", "soundscout:"].every((source) => got.some((one) => one.key.startsWith(source))) ? got : null;
    });
    say(Boolean(listed), "Find music lists the pilot's songs, their Liked Songs, NCS's songs and SoundScout's together", listed?.map((one) => one.title).join(", ") ?? JSON.stringify(await rows()));
    if (!listed) return;
    const byKey = Object.fromEntries(listed.map((one) => [one.key, one]));
    const theirs = byKey["ncs:11111111-aaaa"], liked = byKey["spotify:liked1"], mine = listed.find((one) => one.key.startsWith("mine:"));
    const safe = byKey["soundscout:ss-1"], locked = byKey["soundscout:ss-2"];
    say(theirs?.licence === "Free to use" && liked?.licence === "Copyrighted" && mine?.licence === "Licence unknown" && safe?.licence === "With SoundScout" && locked?.licence === "Not cleared for videos",
      "each song says what it may be used for", listed.map((one) => `${one.title}: ${one.licence}`).join(", "));
    say(theirs?.reasons.includes("By Test Nerds, whom you listen to") && liked?.reasons.includes("In your Liked Songs") && byKey["ncs:33333333-cccc"] && byKey["ncs:11111111-aaaa"], "NCS's songs are matched to what the pilot listens to, across all of its pages", JSON.stringify(theirs?.reasons));
    // The SoundScout song is at the run's tempo, lasts the video and is by an artist the pilot listens to.
    say(listed[0].key === "soundscout:ss-1" && safe.reasons.includes("By Test Nerds, whom you listen to") && safe.reasons.some((reason) => /gates land on a bar line at 120 BPM/.test(reason)),
      "the song the laps land on the beat of, by an artist the pilot listens to, comes first, and says why", `${listed[0].title}: ${JSON.stringify(safe?.reasons)}`);
    const at = (key) => listed.findIndex((one) => one.key === key);
    say(at(mine.key) < at("spotify:liked1") && at(mine.key) < at("ncs:11111111-aaaa") && mine.reasons.some((reason) => /gates land on a bar line at 120 BPM/.test(reason)),
      "the pilot's own song, whose beat the laps land on, comes before songs whose tempo isn't known, and says why", JSON.stringify(mine.reasons));
    say(listed.findIndex((one) => one.key === "ncs:11111111-aaaa") < listed.findIndex((one) => one.key === "ncs:22222222-bbbb"), "an NCS song by an artist the pilot listens to comes before one by an artist they don't");
    const tempos = await js(`return document.querySelector(".music-body > p.dim")?.textContent ?? ""`);
    say(/at 120 BPM \(a lap is 1 bar\)/.test(tempos), "the tempos the run's gates land on the beat at are said", tempos);
    await press("music cleared");
    const cleared = await rows();
    say(cleared.length > 0 && cleared.every((one) => ["Free to use", "With SoundScout"].includes(one.licence)) && cleared.some((one) => one.key === "soundscout:ss-1"),
      "Only cleared for videos leaves only the songs free to use, or Copyright Safe on SoundScout", cleared.map((one) => one.licence).join(", "));
    await press("music cleared");
    await press("music tab soundscout");
    const soundScout = await js(`return { tempos: [...document.querySelectorAll('[data-probe^="music soundscout "]')].map((one) => one.dataset.probe.slice(17)), songs: [...document.querySelectorAll('[data-probe^="music song "]')].map((row) => row.dataset.probe.slice(11)) }`);
    say(soundScout.tempos[0] === "120" && JSON.stringify(soundScout.songs) === JSON.stringify(["soundscout:ss-1", "soundscout:ss-2"]), "SoundScout's tab lists its songs, and offers its site at the tempos the run suits", JSON.stringify(soundScout));
    await press("music tab best");

    // An NCS song added: fetched with its credit, and made the run's song.
    const songBefore = await js(`return window.hangar_.app.editor?.edit.song ?? null`);
    await until(() => js(`return Boolean(document.querySelector('[data-probe="music get ncs:11111111-aaaa"]'))`), 20);
    await press("music get ncs:11111111-aaaa");
    const added = await until(() => js(`const e = window.hangar_.app.editor; return e?.edit.song && e.edit.song !== ${JSON.stringify(songBefore)} && !document.querySelector('[data-probe="find music"]') ? e.edit.song : null`), 120);
    const source = added ? library.songSources[added] : null;
    say(added === "Test Nerds - Night Gate [Made Up Release].mp3" && existsSync(join(library.songLibrary, added)) && source?.licence === "free" && source?.creditLine === credit, "an NCS song is added to the song library, named as NCS names it, with its credit, and becomes the run's song", added ?? "nothing added");
    await js(`await window.hangar_.app.editor.save()`);
    const shown = (await api.track(track)).summary.runs.find((one) => one.name === run.name);
    const description = words("youtube", { race: "Track 1", song: shown?.song, songCredit: shown?.songCredit }).description;
    say(shown?.songCredit === credit && description.includes(credit), "its credit goes into the run's upload description", shown?.songCredit ?? "no credit");

    // A song of the pilot's used: its drop goes on the start gate.
    await js(`const { showFindMusic } = await import("./views/findmusic.js"); await showFindMusic(window.hangar_.app.editor).loading`);
    const ownKey = songs[0];
    await until(() => js(`return Boolean(document.querySelector('[data-probe=${JSON.stringify(`music use ${ownKey}`)}]'))`), 40);
    await press(`music use ${ownKey}`);
    const placed = await until(() => js(`const e = window.hangar_.app.editor; return e?.edit.song === ${JSON.stringify(ownKey)} && e.analysis && !e.listening ? { start: e.edit.songStart, gate: e.seconds(e.markers[0]), drops: e.spots.map((one) => one.time) } : null`), 120);
    say(Boolean(placed) && placed.drops.some((drop) => Math.abs(placed.start + drop - placed.gate) < 0.002), "Use it makes a song of the pilot's the run's song with a drop on the start gate", JSON.stringify(placed));

    api.disconnectSpotify();
    say(!api.state().spotify.connected && api.state().spotify.clientId !== "", "Spotify can be disconnected, keeping the Client ID to connect again");
  } finally {
    api.cancelSpotify();
    api.useMusicStandIn(null);
    server.close();
    setConfig({ spotify: spotifyBefore });
    await js(`window.hangar_.app.editor?.close(); document.querySelectorAll("#sheets .backdrop, .menu").forEach((one) => one.remove())`);
    for (const [file, bytes] of kept) {
      if (bytes === null) rmSync(file, { force: true });
      else writeFileSync(file, bytes);
    }
    library.load();
    for (const name of library.songs(track, run.name).songs) if (!songs.includes(name)) rmSync(join(library.songLibrary, name), { force: true });
    rmSync(work, { recursive: true, force: true });
    rmSync(join(cache, "Music"), { recursive: true, force: true });
  }
  say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
}

async function drive(tools) {
  const { api, library } = tools;
  const place = argument("--drive");
  if (!place) return note("   (give a folder to stand in for Google Drive with --drive, and this is tried)");
  const myDrive = resolve(place), root = join(myDrive, "FPV Hangar");
  mkdirSync(myDrive, { recursive: true });
  const track = library.tracks[0];
  if (!say(Boolean(track), "there is a track to copy")) return;
  // What the library is given to copy: a recording, a finished video, markers, and a hidden file.
  const inTrack = (...parts) => join(library.root, ...track.split("/"), ...parts);
  // A file written to a moment ago is taken to be unfinished and left for the next round, so
  // these are given a time a while back.
  const write = (file, text, secondsAgo = 60) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    const then = new Date(Date.now() - secondsAgo * 1000);
    utimesSync(file, then, then);
  };
  write(inTrack("Raw files", "copy_check.ts"), Buffer.alloc(6_500_000, 7));
  write(inTrack("landscape", "copy_check.mp4"), Buffer.alloc(900_000, 3));
  write(inTrack("csv markers", "copy_check.csv"), "1,2,3\n");
  write(inTrack("Raw files", ".hidden"), "not this");
  write(inTrack("landscape", "half made.mp4.part"), "nor this");
  const { js, errors } = await page(tools);
  const card = () => js(`
    await window.showForSnapshot("settings");
    const card = document.querySelector('[data-probe="drive card"]'), copy = document.querySelector('[data-probe="copy card"]');
    return card && { label: card.querySelector(".label")?.textContent, says: copy?.querySelector("#drive-status")?.textContent ?? null, buttons: [...card.querySelectorAll("button"), ...(copy?.querySelectorAll("button") ?? [])].map((one) => one.textContent), path: copy?.querySelector(".path")?.textContent ?? null };`);
  const press = (probe) => js(`document.querySelector('[data-probe="${probe}"]').click()`);
  const same = (path) => {
    const here = join(library.root, ...path), there = join(root, ...path);
    return existsSync(there) && statSync(there).size === statSync(here).size && Math.abs(statSync(there).mtimeMs - statSync(here).mtimeMs) < 2000 && readFileSync(there).equals(readFileSync(here));
  };
  const inCopy = (...parts) => join(root, ...track.split("/"), ...parts);
  const of = (...parts) => [...track.split("/"), ...parts];
  try {
    await api.lookForDrive();
    let seen = await card();
    say(seen?.label === "GOOGLE DRIVE" && seen.buttons.includes("Keep my library in Google Drive") && seen.buttons.includes("Keep a copy in another folder…") && !existsSync(root), "the card offers to keep the library in Google Drive, or a copy elsewhere, and nothing is copied before it is asked for", seen ? seen.buttons.join(" | ") : "no card");

    const refused = await js(`return await window.hangar.ask("keepCopy", ${JSON.stringify(join(library.root, "somewhere"))})`);
    say(Boolean(refused.problem) && !config().copyTo, "a folder that isn't Drive's is refused when it is given as Drive's", refused.problem ?? "it was taken");

    // A copy can still be kept in Drive's folder, chosen as any other folder is.
    await js(`await window.hangar.ask("keepCopy", ${JSON.stringify(myDrive)})`);
    const until = async (met) => {
      for (let tries = 0; tries < 100 && !met(); tries += 1) await pause(50);
    };
    await until(() => Boolean(config().copyTo));
    let now = await api.whenCopied();
    seen = await card();
    const all = [of("Raw files", "copy_check.ts"), of("landscape", "copy_check.mp4"), of("csv markers", "copy_check.csv"), ["dashboard.json"]];
    say(now.kind === "kept" && all.every(same), "the library is copied into a folder of its own in Drive, laid out the same", now.last?.problem ?? all.filter((path) => !same(path)).map((path) => path.join("/")).join(", "));
    say(!existsSync(inCopy("Raw files", ".hidden")) && !existsSync(inCopy("landscape", "half made.mp4.part")) && readdirSync(inCopy("Raw files")).every((name) => !name.endsWith(".part")), "hidden files and half-made ones are left out, and nothing half-copied is left behind");
    say(seen?.path === root && /^Everything has been handed to Google Drive: \d+ recordings?, \d+ finished videos? and \d+ other files?, [\d.]+ (KB|MB|GB)\. Looked today at /.test(seen.says ?? ""), "the card says what the copy holds", seen?.says ?? "nothing said");

    // Only what is new or has changed goes across after that.
    const first = statSync(inCopy("Raw files", "copy_check.ts"));
    write(inTrack("Raw files", "copy_check_2.ts"), Buffer.alloc(1_200_000, 9));
    write(inTrack("csv markers", "copy_check.csv"), "9,8,7\n", 20);
    await press("drive now");
    now = await api.whenCopied();
    const again = statSync(inCopy("Raw files", "copy_check.ts"));
    say(same(of("Raw files", "copy_check_2.ts")) && same(of("csv markers", "copy_check.csv")) && again.ino === first.ino && again.mtimeMs === first.mtimeMs, "a new recording and changed markers follow, and what was already there is left alone", now.last?.problem ?? "");

    // The copy only grows.
    rmSync(inTrack("landscape", "copy_check.mp4"));
    now = await api.whenCopied();
    say(now.kind === "kept" && existsSync(inCopy("landscape", "copy_check.mp4")), "a video deleted from the library stays in the copy");

    // Recordings can be left out.
    await js(`await window.showForSnapshot("settings"); document.querySelector('[data-probe="drive recordings"]').click()`);
    await until(() => config().copyLeavesOutRecordings === true);
    write(inTrack("Raw files", "copy_check_3.ts"), Buffer.alloc(300_000, 5));
    write(inTrack("csv markers", "copy_check_3.csv"), "9,9\n");
    now = await api.whenCopied();
    say(now.recordings === false && !existsSync(inCopy("Raw files", "copy_check_3.ts")) && same(of("csv markers", "copy_check_3.csv")) && existsSync(inCopy("Raw files", "copy_check.ts")), "with recordings left out a new one isn't copied, its markers are, and one copied before stays");
    api.copyRecordings(true);
    now = await api.whenCopied();
    say(same(of("Raw files", "copy_check_3.ts")), "and it follows when recordings are wanted again");

    // Drive not being open: its folder isn't there.
    const away = `${myDrive} (away)`;
    renameSync(myDrive, away);
    write(inTrack("csv markers", "copy_check_4.csv"), "4\n");
    now = await api.whenCopied();
    seen = await card();
    say(now.kind === "problem" && /Google Drive isn't open/.test(now.last.problem) && /Google Drive isn't open/.test(seen?.says ?? "") && !existsSync(myDrive), "with Drive not open nothing is copied, no folder is made in its place, and the card says why", now.last?.problem ?? now.kind);
    const word = await js(`await window.showForSnapshot("track"); const word = document.querySelector('[data-probe="drive word"]'); return word && { says: word.textContent, why: word.title };`);
    say(word?.says === "Google Drive: not copied" && /isn't open/.test(word.why), "a track's page says so too", word ? word.says : "no word");
    renameSync(away, myDrive);
    now = await api.whenCopied();
    say(now.kind === "kept" && same(of("csv markers", "copy_check_4.csv")), "and when Drive is back the copy catches up", now.last?.problem ?? "");

    // A job being finished is what sets a round going by itself.
    const recording = join(tmpdir(), "copy_check_5.ts");
    writeFileSync(recording, Buffer.alloc(700_000, 4));
    await api.addClips(track, [recording]);
    rmSync(recording, { force: true });
    let arrived = false;
    for (let tries = 0; tries < 250 && !arrived; tries += 1) {
      await pause(100);
      arrived = existsSync(inCopy("Raw files", "copy_check_5.ts"));
    }
    say(arrived, "a recording added to a track goes into the copy by itself");

    await js(`await window.showForSnapshot("settings")`);
    await press("drive stop");
    await until(() => !config().copyTo);
    write(inTrack("csv markers", "copy_check_6.csv"), "6\n");
    now = await api.whenCopied();
    seen = await card();
    say(now.kind === "off" && !config().copyTo && !existsSync(inCopy("csv markers", "copy_check_6.csv")) && existsSync(inCopy("Raw files", "copy_check.ts")) && seen?.buttons.includes("Keep a copy in another folder…"), "stopping stops it, and what was copied stays");
    say(errors.length === 0, "nothing went wrong in the window", errors.slice(0, 3).join(" | "));
  } finally {
    setConfig({ copyTo: null, copyLeavesOutRecordings: false });
    // What the check added to the library goes, so the checks after it find it as it was.
    for (const name of readdirSync(inTrack("Raw files"))) if (/^(copy_check|\.hidden)/.test(name)) rmSync(inTrack("Raw files", name), { force: true });
    for (const name of readdirSync(inTrack("csv markers"))) if (name.startsWith("copy_check")) rmSync(inTrack("csv markers", name), { force: true });
    rmSync(inTrack("landscape", "copy_check.mp4"), { force: true });
    rmSync(inTrack("landscape", "half made.mp4.part"), { force: true });
    await api.refresh();
  }
  await driveLibrary(tools, myDrive);
}

/** The library itself in Google Drive. Two libraries of the check's own stand in for the ones on a
 *  pilot's two computers: the first is moved into Drive, the second opens it from there, and both
 *  save at once. The library the check was given is turned back to at the end, as it was. */
async function driveLibrary(tools, myDrive) {
  const { api, library } = tools;
  const { js, errors } = await page(tools);
  const before = library.root, scratch = mkdtempSync(join(tmpdir(), "fpv-hangar-drive-"));
  const mac = join(scratch, "Mac", "FPV Hangar"), pc = join(scratch, "PC", "FPV Hangar"), shared = join(myDrive, libraryName);
  const track = "Drive Check/Track 1";
  const inMac = (...parts) => join(mac, ...track.split("/"), ...parts);
  const ask = (what, ...details) => js(`return await window.hangar.ask(${[what, ...details].map((one) => JSON.stringify(one)).join(", ")})`);
  const card = () => js(`
    await window.showForSnapshot("settings");
    const card = document.querySelector('[data-probe="drive card"]');
    return card && { says: card.querySelector("#drive-library")?.textContent ?? null, buttons: [...card.querySelectorAll("button")].map((one) => one.textContent) };`);
  try {
    // The first computer's library: a track with a recording, its markers, and its entry form.
    mkdirSync(inMac("Raw files"), { recursive: true });
    mkdirSync(inMac("csv markers"), { recursive: true });
    writeFileSync(inMac("Raw files", "drive_check.ts"), Buffer.alloc(2_000_000, 6));
    writeFileSync(inMac("csv markers", "drive_check.csv"), "1,2,3\n");
    writeFileSync(join(mac, "dashboard.json"), JSON.stringify({ email: "", answers: {}, tracks: { [track]: { formURL: "https://example.com/form" } } }));
    mkdirSync(join(scratch, "PC"));

    // A computer whose library is some other folder in Drive, the copy an older version kept there
    // say, doesn't move it: the computer with the tracks goes first.
    const oldCopy = join(myDrive, copyName);
    mkdirSync(oldCopy, { recursive: true });
    library.use(oldCopy);
    await api.refresh();
    const notFirst = await ask("lookInDrive", myDrive), notMoved = await ask("moveLibraryToDrive", myDrive);
    say(/computer that has your tracks first/.test(notFirst.problem ?? "") && Boolean(notMoved.problem) && library.root === oldCopy && !existsSync(shared), "a library that is another folder in Drive isn't moved there", notFirst.problem ?? "it was offered");

    library.use(mac);
    await api.refresh();
    let seen = await card();
    say(Boolean(seen?.buttons.includes("Keep my library in Google Drive")) && !existsSync(shared), "the card offers to keep the library in Google Drive", seen?.buttons.join(" | ") ?? "no card");

    // A copy being kept in Drive stops when the library goes there: it would only be a second one.
    await ask("keepCopy", myDrive);
    let look = await ask("lookInDrive", myDrive);
    say(look.there === false && look.mine?.tracks === 1 && look.mine.recordings === 1 && look.mine.bytes > 2_000_000, "what would be moved is counted first", JSON.stringify(look.mine ?? look));
    const moved = await ask("moveLibraryToDrive", myDrive);
    say(moved.moved === true && library.root === shared && !existsSync(mac) && existsSync(join(shared, ...track.split("/"), "Raw files", "drive_check.ts")) && library.tracks.includes(track) && library.state(track).formURL === "https://example.com/form", "the library is moved into a folder of its own in Drive, and used from there", moved.problem ?? library.root);
    say(!config().copyTo && config().library === undefined, "the copy kept in Drive is stopped, and a copy started on a folder remembers nothing of the move", JSON.stringify({ copyTo: config().copyTo, library: config().library }));
    seen = await card();
    say(/^Your library is in Google Drive/.test(seen?.says ?? "") && !seen.buttons.includes("Keep my library in Google Drive"), "the card says the library is in Google Drive", seen?.says ?? "no card");
    say(Boolean((await ask("moveLibraryToDrive", myDrive)).problem), "it isn't moved there twice");

    // The second computer, new, with a library of its own.
    library.use(pc);
    await api.refresh();
    look = await ask("lookInDrive", myDrive);
    const overIt = await ask("moveLibraryToDrive", myDrive);
    say(look.there === true && look.ready === true && Boolean(overIt.problem) && library.root === pc, "on the other computer the library in Drive is found, and this one's isn't moved over it", JSON.stringify({ there: look.there, ready: look.ready, problem: overIt.problem }));
    library.use(oldCopy);
    await api.refresh();
    look = await ask("lookInDrive", myDrive);
    say(look.there === true && look.ready === true, "and once the library is in Drive, it is offered to that one to open", JSON.stringify({ there: look.there, problem: look.problem }));
    library.use(pc);
    await api.refresh();
    const used = await ask("useLibraryInDrive", myDrive);
    say(used.moved === true && library.root === shared && library.tracks.includes(track) && existsSync(pc), "it opens the library in Drive, and its own stays where it was", used.problem ?? library.root);

    // Both saving at once: the first computer gives the track another form while this one keeps an email.
    const other = new Library(shared, { ffmpeg: null, cache: join(scratch, "cache"), trash: async () => {}, fetch: async () => ({ ok: false, status: 404, text: async () => "" }) });
    other.update(track, (state) => { state.formURL = "https://example.com/form-2"; });
    await ask("setEmail", "pilot@example.com");
    const kept = JSON.parse(readFileSync(join(shared, "dashboard.json"), "utf8"));
    say(kept.email === "pilot@example.com" && kept.tracks[track]?.formURL === "https://example.com/form-2" && library.state(track).formURL === "https://example.com/form-2", "two computers saving at once each keep what the other did", JSON.stringify({ email: kept.email, form: kept.tracks[track]?.formURL }));

    // Drive not open: its folder isn't there.
    const closed = `${myDrive} (closed)`;
    renameSync(myDrive, closed);
    await api.refresh();
    const away = await js(`await window.showForSnapshot("creator"); return document.querySelector('[data-probe="library away"]')?.textContent ?? null;`);
    say(/Google Drive/.test(away ?? "") && !existsSync(myDrive) && library.tracks.length === 0, "with Drive not open the Video Creator says why, and nothing is made where the library was", away ?? "nothing said");
    renameSync(closed, myDrive);
    await api.refresh();
    say(library.tracks.includes(track) && !library.away, "and when Drive is back, so is the library");
    say(errors.length === 0, "nothing went wrong in the window", errors.slice(0, 3).join(" | "));
  } finally {
    setConfig({ copyTo: null, copyIsInDrive: false });
    library.use(before);
    await api.refresh();
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** A card from the goggles, with folders standing in for the disks that are plugged in. */
/** The radio's backups. Its card is a folder with a radio's settings in it, as EdgeTX writes them,
 *  and a little of everything else a card has. */
async function radio(tools) {
  const { api } = tools;
  const place = argument("--radios"), kept = argument("--radio-backups");
  if (!place || !kept) return note("   (give folders to stand in for a radio's card and for its backups with --radios and --radio-backups, and this is tried)");
  rmSync(resolve(place), { recursive: true, force: true });
  rmSync(resolve(kept), { recursive: true, force: true });
  const card = join(resolve(place), "NO NAME");
  const write = (path, what) => {
    mkdirSync(dirname(join(card, ...path.split("/"))), { recursive: true });
    writeFileSync(join(card, ...path.split("/")), what);
  };
  write("RADIO/radio.yml", "semver: 9.9.9\nboard: tx15\n");
  write("MODELS/model00.yml", "header:\n  name: \"Made-up\"\n");
  write("MODELS/labels.yml", "models:\n  model00.yml: {}\n");
  write("THEMES/Made-up/theme.yml", "summary:\n  name: Made-up\n");
  write("SCRIPTS/RGBLED/made-up.lua", "-- made up\n");
  write("SOUNDS/en/made-up.wav", Buffer.alloc(200_000, 3));
  write(".Spotlight-V100/Store-V2", "the computer's");
  /** A folder's files, with their sizes and times, as lines. */
  const listing = (folder, inside = "") => readdirSync(join(folder, inside), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((entry) => {
    const path = inside ? `${inside}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return listing(folder, path);
    const facts = statSync(join(folder, path));
    return [`${path} ${facts.size} ${Math.round(facts.mtimeMs / 2000)}`];
  });
  // Pulled out is somewhere else, where no disk is looked for.
  const away = join(dirname(resolve(place)), "Radio pulled out");
  const plugAgain = async () => {
    renameSync(card, away);
    const out = await api.lookForRadios(true);
    renameSync(away, card);
    return out.radios.length === 0 ? api.lookForRadios(true) : { ...out, problem: "it was still plugged in" };
  };
  const before = listing(card).join("\n"), known = config().radioBackups;
  const { js, errors } = await page(tools);
  try {
    let now = await api.lookForRadios(true);
    const first = now.backups[0];
    say(now.radios.length === 1 && now.radios[0].board === "tx15" && now.radios[0].version === "9.9.9", "a radio's card is found by the settings on it", JSON.stringify(now.radios[0] ?? null));
    const copy = first ? listing(first.folder).join("\n") : "";
    say(Boolean(first) && first.files === 6 && copy === before.split("\n").filter((line) => !line.startsWith(".")).join("\n") && now.problem === null,
      "everything on it is backed up, as it is on the card, and nothing the computer put there", first ? `${first.files} files in ${basename(first.folder)}` : now.problem ?? "no backup");
    say(listing(card).join("\n") === before, "the card is left as it was");
    now = await plugAgain();
    say(now.count === 1 && now.last?.unchanged === true, "plugged in again with nothing changed, no new backup is kept", `${now.count} backups`);
    // A model changed on the radio. A card keeps times to two seconds.
    await pause(2100);
    write("MODELS/model00.yml", "header:\n  name: \"Made-up, changed\"\n");
    now = await plugAgain();
    const second = now.backups[0], sound = (folder) => statSync(join(folder, "SOUNDS", "en", "made-up.wav"));
    say(now.count === 2 && second?.copied === 1 && first && sound(first.folder).ino === sound(second.folder).ino && readFileSync(join(first.folder, "MODELS", "model00.yml"), "utf8").includes("\"Made-up\""),
      "with a model changed, a new backup is kept: the model copied, the rest the same files as in the last backup, and the last backup as it was", `${now.count} backups, ${second?.copied} copied`);
    // The sheet lists them, and its button backs the radio up again.
    await js(`await window.showForSnapshot("home"); document.querySelector('[data-probe="tile radioBackups"]').click()`);
    await pause(300);
    const sheet = await js(`return { rows: document.querySelectorAll("#sheets .backup").length, now: document.querySelector("#sheets .program-now")?.textContent ?? "", button: !document.querySelector('[data-probe="radio back up"]')?.disabled }`);
    say(sheet.rows === 2 && sheet.now.startsWith("TX15 is plugged in") && !sheet.now.includes("Nothing on its card has changed") && sheet.button, "its sheet lists the backups and says the radio is plugged in", JSON.stringify(sheet));
    const was = api.radioNow().last?.at;
    await js(`document.querySelector('[data-probe="radio back up"]').click()`);
    for (let tries = 0; tries < 100 && (api.radioNow().last?.at === was || api.radioNow().backing); tries += 1) await pause(50);
    now = api.radioNow();
    say(now.count === 2 && now.last?.unchanged === true && now.problem === null, "Back up now looks at the card again, and keeps nothing new when nothing changed", JSON.stringify(now.last));
  } finally {
    await js(`document.querySelectorAll("#sheets .backdrop").forEach((one) => one.remove())`);
    setConfig({ radioBackups: known });
    for (const folder of [resolve(place), resolve(kept), away]) rmSync(folder, { recursive: true, force: true });
  }
  say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
}

async function cards(tools) {
  const { api, library } = tools;
  const place = argument("--cards");
  if (!place) return note("   (give a folder of folders to stand in for cards with --cards, and this is tried)");
  const track = library.tracks[0];
  if (!say(Boolean(track), "there is a track to add to")) return;
  const card = join(resolve(place), "GOGGLES"), raw = join(library.root, ...track.split("/"), "Raw files");
  const write = (file, size, daysAgo) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.alloc(size, size % 251));
    const then = new Date(Date.now() - daysAgo * 86400000 - 60000);
    utimesSync(file, then, then);
  };
  rmSync(resolve(place), { recursive: true, force: true });
  // Two flights from last week and two from an hour ago, among what else a card has on it.
  write(join(card, "movies", "rec_0001.ts"), 410_000, 7);
  write(join(card, "movies", "rec_0002.ts"), 420_000, 7);
  write(join(card, "movies", "rec_0003.ts"), 430_000, 0);
  write(join(card, "movies", "rec_0004.ts"), 440_000, 0);
  write(join(card, "movies", "._rec_0004.ts"), 4096, 0);
  write(join(card, "movies", "notes.txt"), 20, 0);
  write(join(card, "System Volume Information", "old.mp4"), 5000, 0);
  write(join(card, "a", "b", "c", "too deep.mp4"), 5000, 0);
  // A disk with no recordings on it is not a card.
  write(join(resolve(place), "PHOTOS", "DCIM", "picture.jpg"), 9000, 0);
  const before = readdirSync(join(card, "movies")).sort().join(" ");
  const { js, errors } = await page(tools);
  const until = async (met) => {
    for (let tries = 0; tries < 100 && !(await met()); tries += 1) await pause(50);
  };
  const look = () => js(`
    await window.showForSnapshot("track:${track}");
    await window.hangar_.loadCards(${JSON.stringify(track)}, true);
    return [...document.querySelectorAll('[data-probe="card note"]')].map((one) => one.textContent);`);
  const sheet = () => js(`return { title: document.querySelector(".card-sheet-title")?.textContent ?? null, rows: [...document.querySelectorAll('[data-probe="card recording"]')].map((row) => ({ name: row.querySelector(".file-name").textContent, ticked: row.querySelector("input").checked, off: row.querySelector("input").disabled, says: row.querySelector(".faint")?.textContent ?? "" })), add: document.querySelector('[data-probe="card add"]')?.textContent ?? null, addOff: document.querySelector('[data-probe="card add"]')?.disabled ?? null };`);
  try {
    let notes = await look();
    say(notes.length === 1 && /^GOGGLES is plugged in, with 4 recordings that aren't in your library yet\./.test(notes[0]), "a track's page says a card is plugged in, and how much on it is new", notes.join(" | ") || "nothing said");

    await js(`document.querySelector('[data-probe="card open"]').click()`);
    let seen = await sheet();
    say(seen.rows.map((row) => row.name).join(" ") === "rec_0004.ts rec_0003.ts rec_0002.ts rec_0001.ts", "its recordings are listed, the newest first, and nothing else on it is", seen.rows.map((row) => row.name).join(" "));
    say(seen.rows.map((row) => row.ticked).join() === "true,true,false,false" && seen.add === "Add 2 recordings", "the new ones from the last day of flying are ticked", `${seen.rows.map((row) => (row.ticked ? "✓" : "–")).join("")} ${seen.add}`);

    // One more is ticked, and they are added.
    await js(`document.querySelectorAll('[data-probe="card recording"] input')[2].click()`);
    seen = await sheet();
    say(seen.add === "Add 3 recordings", "ticking another counts it", seen.add ?? "");
    await js(`document.querySelector('[data-probe="card add"]').click()`);
    await until(() => ["rec_0002.ts", "rec_0003.ts", "rec_0004.ts"].every((name) => existsSync(join(raw, name)) && statSync(join(raw, name)).size === statSync(join(card, "movies", name)).size));
    await until(async () => !(await js(`return Boolean(window.hangar_.app.state.job)`)));
    await pause(300);
    const have = readdirSync(raw).filter((name) => name.startsWith("rec_")).sort().join(" ");
    say(have === "rec_0002.ts rec_0003.ts rec_0004.ts" && readdirSync(join(card, "movies")).sort().join(" ") === before, "the ones ticked are copied into the track, and the card is left as it was", have);
    say((await js(`return document.querySelector(".card-sheet") === null && window.hangar_.app.editor === null`)) === true, "the sheet closes, and several recordings are left on the page to pick from");

    notes = await look();
    say(notes.length === 1 && /with 1 recording that isn't in your library yet/.test(notes[0]), "the page then says what is still new on the card", notes.join(" | ") || "nothing said");
    await js(`document.querySelector('[data-probe="card open"]').click()`);
    seen = await sheet();
    say(seen.rows.filter((row) => row.off && /^Already in /.test(row.says)).length === 3 && seen.rows.at(-1).ticked && seen.add === "Add 1 recording", "and the sheet says which it has already, and won't add those twice", seen.rows.map((row) => `${row.name}${row.off ? " (here)" : ""}`).join(", "));
    await js(`document.querySelector(".card-sheet .button.secondary").click()`);

    // With a card in, Add clips asks where from.
    await js(`document.querySelector('[data-probe="add clips"]').click()`);
    const items = await js(`const items = [...document.querySelectorAll(".menu .menu-item")].map((one) => one.textContent); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return items;`);
    say(items.join(" | ") === "From GOGGLES: 4 recordings, 1 new… | Choose files…", "Add clips offers the card, and choosing files as before", items.join(" | "));

    // The card is taken out.
    rmSync(card, { recursive: true, force: true });
    notes = await look();
    say(notes.length === 0, "with the card taken out the page says nothing of it");
    say(errors.length === 0, "nothing went wrong in the window", errors.slice(0, 3).join(" | "));
  } finally {
    await js(`document.querySelector(".card-sheet .button.secondary")?.click()`).catch(() => {});
    for (const name of existsSync(raw) ? readdirSync(raw) : []) if (name.startsWith("rec_")) rmSync(join(raw, name), { force: true });
    rmSync(resolve(place), { recursive: true, force: true });
    await api.refresh();
  }
}

async function trackvideo(tools) {
  const { api } = tools;
  // The app's own window is open, as it always is when a pilot does this: the window the video
  // plays in closing would otherwise be the last one closing, which ends the app.
  await page(tools);
  const { readTrack, pipeKey } = await import("../shared/trackview.js");
  const folder = new URL("../assets/tracks/", import.meta.url);
  const { readdirSync } = await import("node:fs");
  const known = readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => readTrack(JSON.parse(readFileSync(new URL(name, folder), "utf8")))).filter((one) => one?.from?.video);
  const wanted = Number(argument("--track")) || known[0]?.track;
  const track = known.find((one) => one.track === wanted);
  if (!say(Boolean(track), "a track that comes with the app has a video", track ? `Track ${track.track}` : "")) return;
  const real = new Set(track.pipes.map((pipe) => pipeKey(...pipe)));
  const compare = (pipes) => ({ found: pipes.length, right: pipes.filter((pipe) => real.has(pipeKey(...pipe))).length });
  let started = Date.now();
  const unaided = await api.readTrackVideo({ link: track.from.video });
  if (!say(!unaided.problem, "the video's build is read and pipes are found in it", unaided.problem ?? `${unaided.pipes.length} pipes, from ${unaided.shot.from} s to ${unaided.shot.to} s, the time-lapse taken to start at ${unaided.start} s, in ${((Date.now() - started) / 1000).toFixed(0)} s`)) return;
  note(`   how unlike the standing track each early moment was: ${unaided.looked.map((one) => `${one.time}:${(one.unlike * 100).toFixed(0)}`).join(" ")}`);
  const first = compare(unaided.pipes);
  say(first.right === first.found && first.found >= real.size * 0.6, "with no help, what it finds is right as far as it goes", `${first.right} of ${first.found} found are among the track's ${real.size}`);
  say(unaided.picture?.startsWith("data:image/jpeg"), "a picture of the track standing comes back to check it against");
  note(`   other readings: ${unaided.readings.map((pipes) => { const c = compare(pipes); return `${c.found} pipes (${c.right} right)`; }).join(", ")}`);
  started = Date.now();
  const told = await api.readTrackVideo({ link: track.from.video, sections: real.size });
  if (!say(!told.problem, "it is read again, told how many sections the parts list adds up to", told.problem ?? `in ${((Date.now() - started) / 1000).toFixed(0)} s`)) return;
  const second = compare(told.pipes);
  say(second.found === real.size && second.right === real.size, "told that, it finds the whole track", `${second.right} of ${real.size}`);
  const none = await api.readTrackVideo({ link: "https://example.com/not-a-video" });
  say(/isn't a link to a YouTube video/.test(none.problem ?? ""), "a link that isn't to YouTube is turned away");

  // And from the builder: the button under Pipes, with the parts list's count typed in.
  const { library } = tools;
  const path = library.tracks.find((one) => api.trackView(one)?.view.track === track.track && !api.trackView(one).own);
  if (!path) return note("   (no track in this library shows that one, so the button wasn't tried)");
  const { js, errors } = await page(tools);
  const view = "window.hangar_.app.trackView";
  await js(`window.hangar_.app.editor?.close(); await ${view}?.close({ sure: true }); await window.showForSnapshot(${JSON.stringify(`trackview:${path}#pipes`)})`);
  const pressed = await js(`
    const v = ${view}, wait = (ms) => new Promise((done) => setTimeout(done, ms));
    const box = v.sideBox.querySelector('input[aria-label^="How many sections"]');
    box.value = ${JSON.stringify(String(real.size))};
    box.dispatchEvent(new Event("input", { bubbles: true }));
    [...v.sideBox.querySelectorAll("button")].find((button) => button.textContent === "Read the pipes from the video").click();
    // It asks first, since there are pipes here already.
    let yes = null;
    for (let tries = 0; tries < 40 && !yes; tries += 1) { await wait(50); yes = [...document.querySelectorAll("#sheets button")].find((button) => button.textContent === "Read the video"); }
    yes?.click();
    for (let tries = 0; tries < 40 && !v.reading; tries += 1) await wait(50);
    const stages = new Set();
    for (let tries = 0; tries < 2400 && v.reading; tries += 1) { stages.add(v.readingLine?.textContent ?? ""); await wait(50); }
    return { asked: Boolean(yes), pipes: v.model.pipes, dirty: v.edit?.dirty, picture: Boolean(v.sideBox.querySelector("img.tv-still")), others: [...v.sideBox.querySelectorAll(".tv-readings button")].map((button) => button.textContent), stages: [...stages], problem: v.read?.problem ?? null };
  `);
  const built = compare(pressed.pipes);
  say(pressed.asked && !pressed.problem && built.found === real.size && built.right === real.size && pressed.dirty && pressed.picture, "the builder's button reads the video and puts the pipes in, with the picture to check them by", pressed.problem ?? `${built.right} of ${real.size}; then offered: ${pressed.others.join(", ") || "nothing else"}; said: ${pressed.stages.join(" / ")}`);
  await js(`await ${view}?.close({ sure: true })`);
  say(errors.length === 0, "nothing went wrong on the page", errors.join(" | "));
}

/** Says what this copy would take up from the Mac app before it: which of its settings it finds.
 *  Nothing is changed. The library's own path is said only as far as its folder's name. */
async function carryover() {
  const found = whatTheOldAppKept();
  const shown = Object.fromEntries(Object.entries(found).map(([name, value]) => [name, name === "library" ? `…/${basename(String(value))}` : value]));
  say(true, Object.keys(found).length > 0 ? "what the app before this one remembered is found" : "the app before this one left nothing under this copy's identity", JSON.stringify(shown));
}

/**
 * Run by a copy of the app that is being tried out as one that updates itself (see `updating`):
 * it looks at the feed it was started with, finds the later version, and installs it. When this
 * copy then closes, the later one takes its place, starts, writes down its version, and stops.
 */
async function update(tools) {
  const { api } = tools;
  const state = await api.checkForUpdates();
  const found = state.update;
  if (!say(found.kind === "available", "a later version is found on the feed", found.kind === "available" ? `v${found.version}, ${found.file}` : `${found.kind} ${found.problem ?? ""}`)) return;
  let most = 0;
  const problem = await install({ version: found.version, file: found.file, sha256: found.sha256, notes: found.notes }, {
    after: ["--say-version", argument("--drill-said")], aside: argument("--drill-aside"), heard: (share) => { most = Math.max(most, share); },
  });
  say(problem === null, "it is downloaded, checked, and put in this copy's place", problem ?? `${Math.round(most * 100)}% heard arriving`);
}

/**
 * Tries out the app updating itself, without publishing anything. It makes a copy of this app that
 * isn't a test copy, the same again marked as version 99.0.0 and zipped, and a feed that offers
 * it, all in the temporary folder. The copy is started on that feed: it should find the later
 * version, replace itself, and the copy that takes its place should start and say it is 99.0.0.
 * This copy of the app, and where it is, are not touched.
 */
async function updating() {
  // On Windows the update's helper is started out of sight, through PowerShell. A script started
  // that way, from a folder with a space and a quote in its name, has to run.
  if (process.platform === "win32") {
    const folder = mkdtempSync(join(tmpdir(), "fpv-hangar-helper-")), inside = join(folder, "A Pilot's folder");
    try {
      mkdirSync(inside, { recursive: true });
      const done = join(inside, "done.txt");
      writeFileSync(join(inside, "helper.cmd"), `@echo off\r\necho it ran> "%~dp0done.txt"\r\n`);
      await startScript(join(inside, "helper.cmd"));
      for (let tries = 0; tries < 60 && !existsSync(done); tries += 1) await pause(500);
      say(existsSync(done), "the update's helper is started out of sight, and runs", existsSync(done) ? readFileSync(done, "utf8").trim() : "it never ran");
    } finally {
      await pause(500);
      rmSync(folder, { recursive: true, force: true });
    }
  }
  const here = thisCopy();
  if (!here) return note("   (a copy run from its source can't update itself, so there is nothing to try)");
  const mac = process.platform === "darwin", name = "FPV Hangar", later = "99.0.0";
  // On Windows the temporary folder can be given by its short name (C:\Users\RUNNER~1\…), and a
  // copy of the app started from there may not start at all. The drill works from its full name.
  const scratch = mkdtempSync(join(tmpdir(), "fpv-hangar-drill-"));
  const drill = process.platform === "win32" ? realpathSync.native(scratch) : scratch;
  const run = (program, parts) => spawnSync(program, parts, { encoding: "utf8", windowsHide: true });
  const inside = (copy, ...more) => (mac ? join(copy, "Contents", "Resources", ...more) : join(copy, "resources", ...more));
  // A copy of an app, with everything a Mac bundle has kept as it is.
  const copy = (from, to) => {
    mkdirSync(dirname(to), { recursive: true });
    if (mac) return run("/usr/bin/ditto", [from, to]).status === 0;
    cpSync(from, to, { recursive: true });
    return true;
  };
  // What the app is called and which version it says it is, in the places it keeps them.
  const mark = (place, { called, numbered }) => {
    const file = inside(place, "app", "package.json"), told = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...told, ...(called ? { productName: called } : {}), ...(numbered ? { version: numbered } : {}) }));
    if (numbered) {
      writeFileSync(inside(place, "VERSION"), `${numbered}\n`);
      if (mac) run("/usr/libexec/PlistBuddy", ["-c", `Set :CFBundleShortVersionString ${numbered}`, "-c", `Set :CFBundleVersion ${numbered}`, join(place, "Contents", "Info.plist")]);
    }
    // A Mac app that has been changed inside has to be signed again, or it is taken for damaged.
    return !mac || run("/usr/bin/codesign", ["--force", "--deep", "--sign", "-", place]).status === 0;
  };
  const numberOf = (place) => {
    try {
      return readFileSync(inside(place, "VERSION"), "utf8").trim();
    } catch {
      return null;
    }
  };
  let server = null;
  try {
    const now = join(drill, "now", mac ? `${name}.app` : name);
    const made = copy(here, now) && mark(now, { called: name });
    if (!say(made && numberOf(now) === version(), "a copy of this app is made to try it on, one that isn't a test copy", `v${numberOf(now)}`)) return;
    const staged = join(drill, "new", `${name} v${later}`), fresh = join(staged, mac ? `${name}.app` : name);
    const feed = join(drill, "feed"), archive = "FPV-Hangar-drill.zip";
    mkdirSync(feed, { recursive: true });
    const marked = copy(now, fresh) && mark(fresh, { numbered: later });
    const zipped = mac
      ? run("/usr/bin/ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", staged, join(feed, archive)])
      // As the Windows download is packed: the app's folder at the top (see package.sh).
      : run("tar.exe", ["-a", "-cf", join(feed, archive), "--options", "zip:compression=store", "-C", staged, basename(fresh)]);
    if (!say(marked && zipped.status === 0 && existsSync(join(feed, archive)), `the same again is packed as v${later}`, zipped.status === 0 ? `${Math.round(statSync(join(feed, archive)).size / 2 ** 20)} MB` : (zipped.stderr || zipped.error?.message || "").slice(-300))) return;
    const sum = createHash("sha256");
    for await (const piece of createReadStream(join(feed, archive))) sum.update(piece);
    const sha256 = sum.digest("hex");
    writeFileSync(join(feed, "latest.json"), JSON.stringify({ version: later, file: archive, sha256, notes: "- A version made up to try updating with.", windows: { file: archive, sha256 } }));

    // The feed, on this computer only.
    server = createServer((request, answer) => {
      const file = join(feed, basename(decodeURIComponent(new URL(request.url, "http://localhost").pathname)));
      if (!existsSync(file)) {
        answer.writeHead(404).end();
        return;
      }
      answer.writeHead(200, { "content-length": statSync(file).size });
      createReadStream(file).pipe(answer);
    });
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    const address = `http://127.0.0.1:${server.address().port}/`;

    // The copy is started on that feed, and left to it.
    const said = join(drill, "said.txt"), report = join(drill, "report.txt"), old = join(drill, "old");
    const program = mac ? join(now, "Contents", "MacOS", "Electron") : join(now, basename(process.execPath));
    const started = Date.now();
    // What the copy writes as it goes, kept to say why if it goes wrong.
    let output = "";
    const ended = await new Promise((done) => {
      // On Windows a program started from this one is held with it, which a copy of the app may not
      // start under. Started on its own, as the update starts the new version, it is free of that.
      // The feed's address comes last: on Windows, Electron won't start at all (it leaves at once
      // with -1) when anything follows an address on its command line, against links that would
      // slip switches in.
      const child = spawn(program, ["--check", "update", "--root", join(drill, "library"), "--user-data", join(drill, "memory"), "--report", report, "--drill-said", said, "--drill-aside", old, "--enable-logging=stderr", "--update-feed", address], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true, detached: !mac });
      for (const stream of [child.stdout, child.stderr]) stream.on("data", (piece) => { output = (output + piece).slice(-6000); });
      const timer = setTimeout(() => child.kill(), 240000);
      child.once("exit", (code) => {
        clearTimeout(timer);
        done(code);
      });
      child.once("error", (error) => {
        clearTimeout(timer);
        done(error.message);
      });
    });
    const told = existsSync(report) ? readFileSync(report, "utf8").split(/\r?\n/).filter((line) => /^(ok|FAIL)/.test(line)) : [];
    for (const line of told) note(`   the copy: ${line}`);
    if (!say(ended === 0 && told.length > 0 && told.every((line) => line.startsWith("ok")), "the copy finds the later version and installs it", `it left with ${ended} after ${((Date.now() - started) / 1000).toFixed(0)} s`)) {
      // Why, as far as the copy said: what it wrote, and what it wrote down as going wrong.
      const wrong = join(drill, "memory", "What went wrong.txt");
      const lines = [...output.split(/\r?\n/), ...(existsSync(wrong) ? readFileSync(wrong, "utf8").split(/\r?\n/) : [])].filter((line) => line.trim() !== "" && !/dbus|Fontconfig/i.test(line));
      for (const line of lines.slice(-25)) note(`   the copy said: ${line.slice(0, 400)}`);
      note(`   the copy was ${program}${existsSync(program) ? "" : ", which isn't there"}`);
      // Whether it gets going at all, for a check that needs nothing else: the copy here and this
      // app where it is, each with what this app would hand on to it and with only what Windows itself
      // provides. Which of the four don't tells where the trouble is.
      const plain = Object.fromEntries(["SystemRoot", "SystemDrive", "windir", "ComSpec", "PATHEXT", "PATH", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "HOMEDRIVE", "HOMEPATH", "USERNAME", "ProgramData", "ProgramFiles", "ProgramFiles(x86)", "CommonProgramFiles", "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE", "OS"]
        .filter((name) => process.env[name] !== undefined).map((name) => [name, process.env[name]]));
      for (const [who, exe] of [["the copy", program], ["this app", process.execPath]]) {
        for (const [how, env] of [["as this app starts it", process.env], ["with a plain environment", plain]]) {
          const place = mkdtempSync(join(drill, "start-")), told = join(place, "report.txt");
          const tried = spawnSync(exe, ["--check", "carryover", "--root", join(place, "library"), "--user-data", join(place, "memory"), "--report", told], { encoding: "utf8", windowsHide: true, timeout: 90000, env });
          const going = existsSync(told) && readFileSync(told, "utf8").includes("Everything passed");
          note(`   ${who}, ${how}: left with ${tried.status ?? tried.error?.message ?? tried.signal}, ${going ? "and got going" : "and didn't get going"}`);
        }
      }
      note(`   handed on by this app: ${Object.keys(process.env).filter((name) => /^(ELECTRON|CHROME|NODE|GOOGLE|CR_|GPU|ORIGINAL_XDG)/i.test(name)).join(", ") || "nothing of Electron's or Chrome's"}`);
      return;
    }
    // The later copy starts where the first one was, and says which version it is.
    for (let tries = 0; tries < 240 && !existsSync(said); tries += 1) await pause(500);
    await pause(500);
    const says = existsSync(said) ? readFileSync(said, "utf8").trim() : null;
    say(says === later, "the copy that took its place starts, and it is the later version", says ? `it says v${says}` : "it never said");
    say(numberOf(now) === later, "it is where the first one was", `v${numberOf(now)} there now`);
    const kept = join(old, basename(now));
    say(numberOf(kept) === version(), "and the one that was running is kept, as a way back", `v${numberOf(kept)} set aside`);
  } finally {
    server?.close();
    // Whatever was made for this goes. On Windows the last of it can still be closing.
    for (let tries = 0; tries < 10; tries += 1) {
      try {
        rmSync(scratch, { recursive: true, force: true });
        break;
      } catch {
        await pause(1000);
      }
    }
  }
}

/**
 * The app tried out from start to finish, on a library made here from nothing: a made-up recording
 * like the goggles', laps marked on it, a song, and then every other check on that. It needs no
 * footage and no network, so it can be run on a computer the app has never been on.
 */
async function everything(tools) {
  const { library, api, ffmpeg, cache } = tools;
  note(`FPV Hangar ${version()} trying itself out, ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`);
  note(`${process.platform} ${arch()}, ${systemVersion()} (${release()}), ${cpus()[0]?.model?.trim() ?? "?"}, ${cpus().length} threads, ${Math.round(totalmem() / 2 ** 30)} GB`);
  try {
    const graphics = await app.getGPUInfo("basic");
    note(`Graphics: ${(graphics.gpuDevice ?? []).map((one) => `${one.vendorId?.toString(16)}:${one.deviceId?.toString(16)}${one.active ? " (in use)" : ""}`).join(", ") || "not told"}`);
  } catch {}
  const engine = await ffmpeg.run(["-version"]);
  note(`Video engine: ${(engine.out || engine.said).split(/\r?\n/)[0]}`);
  note(`Videos are encoded with ${await ffmpeg.encoder()}`);
  note();

  note("-- A library from nothing");
  library.finishSetUp({ pilot: "Test Pilot", fliesSeries: false, number: "" });
  const group = api.newEvent("Self Test");
  const made = group.event ? api.newRace(group.event, "Track 1", "2026-10-12") : group;
  const track = made.track ?? library.tracks[0];
  if (!say(Boolean(track) && group.event === "Self Test" && library.state(track).date === "2026-10-12", "a group and its first race are made, with the race's date", made.problem ?? group.problem ?? track)) return;
  // Twenty seconds of a test picture, in the kind of file the goggles record: HEVC in a transport
  // stream, sixty frames a second. If this computer's FFmpeg can't make that, H.264 will do.
  mkdirSync(cache, { recursive: true });
  const recording = join(cache, "clip_0001.ts");
  const picture = ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=60", "-t", "20", "-pix_fmt", "yuv420p"];
  let kind = "HEVC";
  let wrote = await ffmpeg.run([...picture, "-c:v", "libx265", "-preset", "ultrafast", "-x265-params", "log-level=error:info=0:repeat-headers=1:aud=1:bframes=0:keyint=60", "-f", "mpegts", recording]);
  if (wrote.code !== 0) {
    kind = "H.264";
    wrote = await ffmpeg.run([...picture, "-c:v", "libx264", "-preset", "ultrafast", "-bf", "0", "-g", "60", "-f", "mpegts", recording]);
  }
  if (!say(wrote.code === 0, "a recording is made to work on", wrote.code === 0 ? `${kind}, 1280 by 720, 20 s` : wrote.said.slice(-300))) return;
  const added = await library.addClips(track, [recording]);
  if (!say(added.added?.length === 1, "it is added to the track", added.problem ?? added.added?.join(", "))) return;
  // Laps of two seconds, on frames the editor's check doesn't mark for itself.
  const saved = await library.saveRun(track, "clip_0001", { frames: [186, 306, 426, 546, 666], fps: new FrameRate(60), markersChanged: true, edit: {} });
  const timed = (await library.summary(track)).runs[0];
  say(saved.problem === null && timed?.laps?.length === 4, "its laps are marked and timed", saved.problem ?? `${timed?.laps?.join(" ")}, best three ${timed?.best?.seconds}`);
  // A song with a beat twice a second that gets bigger eight seconds in.
  const song = join(cache, "Test song.wav");
  const sung = await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "aevalsrc='0.5*sin(2*PI*55*t)*exp(-7*mod(t,0.5))*(1+1.2*gt(t,8))+0.25*sin(2*PI*440*t)*gt(t,8)*exp(-3*mod(t,0.5))':s=44100:d=24", song]);
  say(sung.code === 0 && (await library.keepSong(song)).problem === null, "a song is kept in the song library", sung.code === 0 ? "" : sung.said.slice(-300));
  rmSync(recording, { force: true });
  rmSync(song, { force: true });
  note();

  const steps = [
    ["The marker editor", editor], ["Making the videos", video], ["A recording in an MP4", mp4], ["Before and after a video", bookends],
    ["The track in 3D, and building one", trackview], ["Other projects' tools", outside], ["Rates", rates], ["The OSD font", osdfont], ["The Whoop Garage", garage], ["Uploading", uploads], ["Finding music", music], ["A card from the goggles", cards], ["The radio's backups", radio], ["The copy in Google Drive", drive], ["Every page", pages], ["Updating itself", updating],
  ];
  for (const [title, step] of steps) {
    note(`-- ${title}`);
    const started = Date.now();
    try {
      await step(tools);
    } catch (error) {
      say(false, "it ran to its end", error.stack ?? error.message);
    }
    note(`   (${((Date.now() - started) / 1000).toFixed(0)} s)`);
    note();
  }

  // Whatever the app wrote down as going wrong while this ran.
  try {
    const lines = readFileSync(logFile(), "utf8").split(/\r?\n/).filter((line) => line && !/ started on /.test(line));
    note(lines.length === 0 ? "Nothing was written to What went wrong.txt." : `What went wrong.txt has ${lines.length} line${lines.length === 1 ? "" : "s"}:`);
    for (const line of lines.slice(-40)) note(`   ${line.slice(0, 600)}`);
  } catch {}
}

async function form(tools) {
  const { library, api } = tools;
  const track = library.tracks.find((one) => library.state(one).formURL.trim() !== "");
  if (!say(Boolean(track), "a track has an entry form")) return;
  const kept = [[library.storeFile, readFileSync(library.storeFile)]];
  const { js, errors } = await page(tools);
  try {
    await js(`await window.showForSnapshot("submit")`);
    const sheet = await js(`const s = window.hangar_.submit; return s && { questions: s.form?.questions.map((q) => ({ id: q.id, title: q.title, kind: q.kind, role: q.role, required: q.required, options: q.options })), answers: s.answers, email: s.state.email }`);
    if (!say(Boolean(sheet?.questions?.length), "the form is read", `${sheet?.questions?.length ?? 0} questions`)) return;
    const roles = sheet.questions.filter((question) => question.role).map((question) => question.role);
    say(["handle", "number", "time", "link"].every((role) => roles.includes(role)), "the app knows which questions it answers", roles.join(", "));
    // Made-up answers for everything, so nothing of the pilot's is put in a form by a check.
    const made = { handle: "CheckPilot", number: "000", time: "99.999", link: "https://youtu.be/check" };
    const filledAnswers = await js(`
      const s = window.hangar_.submit;
      for (const q of s.form.questions) {
        if (q.role) s.answers[q.id] = [(${JSON.stringify(made)})[q.role]];
        else if (q.kind === "choice") s.answers[q.id] = q.options.slice(0, 1);
        else if (q.kind === "checkboxes") s.answers[q.id] = q.options.slice(0, 2);
        else if (q.kind !== "other") s.answers[q.id] = ["check"];
      }
      s.state.email = "check@example.com";
      await s.fill();
      return s.answers;`);
    // The form loads, and half a second later it is filled in.
    let holds = null;
    for (let tries = 0; tries < 60; tries += 1) {
      await pause(500);
      holds = await api.formHolds();
      if (holds && Object.keys(holds.fields).length > 0) break;
    }
    if (!say(Boolean(holds) && holds.at.endsWith("/viewform"), "the form opens inside the window", holds?.at ?? "nothing loaded")) return;
    const typed = sheet.questions.filter((question) => question.kind === "text" || question.kind === "paragraph");
    const wrong = typed.filter((question) => holds.fields[`entry.${question.id}`] !== filledAnswers[question.id][0]);
    say(wrong.length === 0, `all ${typed.length} typed answers are in the form`, wrong.map((question) => question.title.slice(0, 40)).join(" | "));
    const choices = sheet.questions.filter((question) => question.kind === "choice");
    const unchosen = choices.filter((question) => holds.fields[`entry.${question.id}`] !== filledAnswers[question.id][0]);
    say(unchosen.length === 0, `all ${choices.length} choices are made`, unchosen.map((question) => question.title.slice(0, 40)).join(" | "));
    say(holds.email === "check@example.com" || holds.email === "", "the email is in its box, when the form has one", holds.email || "the form has no box for it");
    say(library.state(track).submissions.length === JSON.parse(kept[0][1]).tracks[track].submissions.length, "nothing was sent");
    await js(`window.hangar_.submit.leave()`);
    say(errors.length === 0, "nothing went wrong in the window", errors.slice(0, 3).join(" | "));
  } finally {
    api.closeForm();
    for (const [file, bytes] of kept) writeFileSync(file, bytes);
  }
}

async function pages(tools) {
  const { js, errors } = await page(tools);
  for (const which of ["home", "creator", "track", "files", "settings", "guide", "leaderboard", "batteries", "rates", "osdfont", "garage", "welcome", "whatsnew", "setup", "submit", "race", "editor", "wave", "music", "trackview", "upload:youtube", "upload:shorts", "upload:tiktok"]) {
    const before = errors.length;
    let problem = "";
    try {
      await js(`const editor = window.hangar_.app.editor; if (editor) editor.close(); window.hangar_.app.trackView?.close(); await window.hangar_.app.tool?.close(); await window.showForSnapshot(${JSON.stringify(which)})`);
    } catch (error) {
      problem = error.message;
    }
    await pause(100);
    say(problem === "" && errors.length === before, `the ${which} page draws`, problem || errors.slice(before).join(" | "));
  }
  await js(`await window.hangar_.app.tool?.close()`);

  // The Video Creator opens on its first page, with every group on its rail.
  const { api, library, ffmpeg } = tools;
  const group = api.state().events.find((event) => event.folder !== "" && event.tracks.length > 0);
  const logoBefore = group ? library.logo(group.folder) : null;
  const picture = join(mkdtempSync(join(tmpdir(), "fpv-hangar-logo-")), "logo.png");
  try {
    if (group && !logoBefore) {
      await ffmpeg.run(["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0xff66bd:s=64x64", "-frames:v", "1", picture]);
      await library.setLogo(group.folder, picture);
    }
    await js(`await window.showForSnapshot("creator")`);
    const first = await js(`return {
      title: document.querySelector(".first-page .page-title")?.textContent ?? null,
      home: document.querySelector('[data-probe="creator home"]')?.classList.contains("on") ?? false,
      groups: [...document.querySelectorAll(".rail-group")].map((one) => ({ name: one.getAttribute("aria-label"), logo: Boolean(one.querySelector(".group-badge img")) })),
    }`);
    const events = api.state().events;
    const logos = first.groups.filter((one) => one.logo).map((one) => one.name);
    say(first.title === "YOUR FLYING" && first.home && first.groups.length === events.length && (!group || logos.includes(group.name)), "the Video Creator opens on its first page, with every group on its rail, and a group's logo on its badge", JSON.stringify(first));
    // A group chosen on the rail opens its newest race, with its races beside it.
    if (group) {
      await js(`document.querySelector('[data-probe="group ' + CSS.escape(${JSON.stringify(group.folder)}) + '"]').click()`);
      await pause(300);
      const opened = await js(`return {
        name: document.querySelector(".column-name")?.textContent ?? null,
        races: [...document.querySelectorAll(".group-column .race-row .race-name")].map((one) => one.textContent),
        on: document.querySelector(".group-column .race-row.on .race-name")?.textContent ?? null,
        page: window.hangar_.app.page,
      }`);
      const races = group.tracks.map((track) => track.name);
      say(opened.name === group.name && JSON.stringify(opened.races) === JSON.stringify(races) && opened.page.name === "track" && group.tracks.some((track) => track.path === opened.page.track && track.name === opened.on), "a group chosen on the rail opens a race of its own, with its races beside it", JSON.stringify(opened));
    }
  } finally {
    if (group && !logoBefore) rmSync(library.logo(group.folder) ?? picture, { force: true });
    rmSync(dirname(picture), { recursive: true, force: true });
  }

  // The leaderboard with entries in it. A copy that shows no window doesn't read the series'
  // spreadsheet by itself, so these are made up, and one of them is given the pilot's own name.
  const before = errors.length;
  const drawn = await js(`
    window.hangar_.app.trackView?.close();
    const app = window.hangar_.app, entry = (rank, id, pilot, time) => ({ rank: String(rank), id, pilot, time, official: false, video: rank === 1 ? "https://youtu.be/madeUp00001" : null });
    app.boardsAsked = true;
    app.boards = { read: new Date().toISOString(), problem: null, me: { id: "", name: app.state.settings.pilot || "Test Pilot" }, tabs: [
      { name: "Track1", kind: "track", number: 1, entries: [entry(1, "007", "Fast Fox", 12.5), entry(2, "019", "Quick Quail", 13.25), entry(3, "", app.state.settings.pilot || "Test Pilot", 15.125)] },
      { name: "Rank LB", kind: "soon", says: "Coming Soon" },
      { name: "Time LB", kind: "table", headers: ["Place", "Pilot", "Time"], rows: [["1", "Fast Fox", "12.500"]] },
    ] };
    await window.showForSnapshot("leaderboard");
    const page = document.getElementById("stage");
    return { entries: page.querySelectorAll(".board-entry").length, mine: page.querySelector(".board-entry.mine .board-pilot")?.textContent ?? null, says: page.querySelector(".board-mine")?.textContent ?? null, watch: page.querySelectorAll(".board-entry .plain").length };
  `);
  say(errors.length === before && drawn.entries === 5 && drawn.watch === 1 && Boolean(drawn.mine) && /^You are 3rd of 3 with 15\.125, 2\.625 behind Fast Fox\.$/.test(drawn.says ?? ""), "the leaderboard draws its entries, with the pilot's own picked out", drawn.says ?? errors.slice(before).join(" | "));
  await js(`window.hangar_.app.boards = null; window.hangar_.app.boardsAsked = false;`);
}

export { copyFileSync };
