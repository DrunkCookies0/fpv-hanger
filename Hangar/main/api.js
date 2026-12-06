// Everything the app's pages can ask the main process to do, by name. A page has no access to
// files or programs of its own: it asks for one of these and gets an answer back.

import { app, dialog, shell, clipboard, screen, session, WebContentsView, powerSaveBlocker } from "electron";
import { spawn } from "node:child_process";
import { existsSync, statSync, statfsSync, readdirSync, readFileSync, writeFileSync, rmSync, utimesSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { eventFolder, trackName, trackNumber, videoExtensions, audioExtensions, pictureExtensions, bookendPictures, removalPhrase, bytes } from "./library.js";
import { analysisOf, keptAnalysisOf, soundOf } from "./songs.js";
import { pictureRect } from "./ffmpeg.js";
import { config, setConfig, version, log, logFile, pointTo, argument } from "./paths.js";
import { shapes, stretch } from "../shared/video.js";
import { FrameRate } from "../shared/timing.js";
import * as series from "../shared/series.js";
import { parseForm, fillScript, isFormAddress } from "../shared/forms.js";
import { readTrack } from "../shared/trackview.js";
import { readBoards } from "../shared/leaderboard.js";
import { stillsOf, pipesIn } from "./trackvideo.js";
import { latest, install, checkIsDue } from "./updates.js";
import { makeTools } from "./tools.js";
import { makeUploads } from "./uploads.js";
import { makeGarage } from "./garage.js";
import { makePrices, shopFetcher } from "./prices.js";
import { makeOsdFonts } from "./osdfonts.js";
import { sites, linkFor, uploadsOf, videoLinkIn, fileName } from "../shared/uploads.js";
import { makeCounts } from "./counts.js";
import { makeMusic } from "./music.js";
import { videoIdOf } from "../shared/counts.js";
import { makePrograms } from "./components.js";
import { makeRadio } from "./radio.js";
import { makeFirmwareCheck } from "./firmware.js";
import { makeDriveCopy } from "./drive.js";
import { measure, moveFolder } from "./move.js";
import { driveHolding, isInDrive, libraryName } from "../shared/drive.js";
import { findCards } from "./cards.js";
import { marked } from "../shared/cards.js";
import { newPack, withTest, limitsChecked, defaultLimits } from "../shared/batteries.js";
import { reworked } from "../shared/whoopstor.js";

const here = dirname(fileURLToPath(import.meta.url));
const mac = process.platform === "darwin";
/** Where deleted things go, as this kind of computer calls it. */
export const bin = mac ? "the Trash" : "the Recycle Bin";

/** The tracks that come with the app, drawn in 3D: each a file made from the series' own track video. */
function tracksWithTheApp() {
  const folder = join(here, "..", "assets", "tracks");
  const found = [];
  try {
    for (const name of readdirSync(folder).filter((one) => one.endsWith(".json")).sort()) {
      try {
        const track = readTrack(JSON.parse(readFileSync(join(folder, name), "utf8")));
        if (track) found.push(track);
      } catch (error) {
        log(`Reading the track ${name}: ${error.message}`);
      }
    }
  } catch {}
  return found;
}

/** True when one version number is later than another: "0.10.0" is later than "0.9.2". */
export function isNewer(one, other) {
  const parts = (text) => String(text).split(".").map((part) => Number.parseInt(part, 10) || 0);
  const a = parts(one), b = parts(other);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) > (b[index] ?? 0);
  }
  return false;
}

/** The changelog's versions, newest first. Each has its lines: points start with "- ", anything
 *  else is a sentence of its own. */
export function changelogIn(text) {
  const found = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("## v")) {
      const [number, ...rest] = line.slice(4).split(" ");
      found.push({ version: number, date: rest.join(" ").replace(/^[( ]+|[) ]+$/g, ""), lines: [] });
    } else if (found.length > 0 && line.trim() !== "") {
      found[found.length - 1].lines.push(line);
    }
  }
  return found;
}

/** VLC, when it is installed. It plays a goggle recording as it is, which not every player does. */
function findVLC() {
  const places = mac
    ? ["/Applications/VLC.app", join(homedir(), "Applications", "VLC.app")]
    : [process.env.ProgramFiles, process.env["ProgramFiles(x86)"]].filter(Boolean).map((folder) => join(folder, "VideoLAN", "VLC", "vlc.exe"));
  return places.find((place) => existsSync(place)) ?? null;
}

/** Logs a run's video as up on a site, with its link there, when it was, or takes it off with
 *  none. A link kept again keeps the time it was first kept. */
function logUpload(state, run, site, link) {
  const ofRun = { ...(state.uploads?.[run] ?? {}) };
  if (link) ofRun[site] = { link, at: ofRun[site]?.link === link ? ofRun[site].at : new Date().toISOString() };
  else delete ofRun[site];
  const all = { ...(state.uploads ?? {}), [run]: ofRun };
  if (Object.keys(ofRun).length === 0) delete all[run];
  state.uploads = all;
}

/**
 * @param {object} with_
 * @param {import("./library.js").Library} with_.library
 * @param {import("./ffmpeg.js").FFmpeg} with_.ffmpeg
 * @param {import("./videos.js").VideoMaker} with_.videos
 * @param {string} with_.cache
 * @param {() => import("electron").BrowserWindow | null} with_.window
 * @param {(kind: string, ...details: any[]) => void} with_.tell sends news to the pages
 * @param {boolean} with_.fixed whether this copy was started on a library given to it
 * @param {boolean} with_.quiet true for a copy that shows no window: it opens no welcome note
 */
export function makeApi({ library, ffmpeg, videos, cache, window, tell, fixed = false, quiet = false }) {
  let job = null;
  let pilots = null;
  /** The tracks that come with the app, once they have been read. */
  let givenTracks = null;
  /** The season's leaderboards as last read, and the reading under way if there is one. */
  let boards = null, readingBoards = null;
  const boardsFile = join(cache, "leaderboard.json");
  /** True while a track video is being read. One at a time: it is a window and a lot of work. */
  let readingVideo = false;
  /** Where looking for a newer version has got to: { kind: "idle" | "checking" | "current" |
   *  "available" | "installing" | "failed" }, with the release or the problem. */
  let update = { kind: "idle" };
  // A copy run from its source, or one built to try things in, says so and leaves updates alone.
  const isTestCopy = () => Boolean(process.defaultApp) || /test/i.test(app.getName());
  /** The entry form, while it is open in the window to be checked and sent. */
  let formView = null;
  /** Other projects' tools: the ones shown inside the window, and the program that is fetched and kept up to date. */
  // A copy that shows no window is trying itself out: it opens a tool's place without calling on
  // the project's site, unless it was asked to (`--live`).
  /** The radio's SD card, backed up whenever it is plugged in. It is looked for once EdgeTX
   *  Companion, which sets a radio up, has been put in place or opened. */
  const radio = makeRadio({ tell, quiet });
  /** Whether WS3 Unlocked, the WhoopStor's firmware, has a newer release, looked at once a day. */
  const firmware = makeFirmwareCheck({ tell, quiet });
  const outside = makeTools({ window, tell, still: quiet && !process.argv.includes("--live") }), kept = makePrograms({ tell, quiet, used: (program) => program.backups && radio.watchForRadios() });
  /** A finished video going up through a site's own upload page. Its link there is kept with its run. */
  const uploads = makeUploads({ window, tell, quiet, staging: join(cache, "Uploading"), still: quiet && !process.argv.includes("--live"), keepLink: (track, run, site, link) => api.keepUpload(track, run, site, link ?? "") });
  /** OSD fonts for an analog flight controller: Betaflight's, fetched when asked for, and the pilot's own. */
  const osdFonts = makeOsdFonts({ library, cache, quiet });
  /** The Garage: the pilot's drones, and blackbox logs read and kept with the drone and pack each
   *  flight was on. */
  const garage = makeGarage({ library, window, tell });
  /** Parts' prices, read from each shop's page; the last found are kept in the app's own folder. */
  const prices = makePrices({ file: join(app.getPath("userData"), "Part prices.json"), fetcher: shopFetcher(session) });
  /** How many views, likes and comments the runs' YouTube videos have, with the pilot's own key. */
  const counts = makeCounts({ key: () => library.settings.youtubeKey ?? "", quiet });
  /** The pilot's Spotify and NCS's catalog of music free for videos, for Find music. A copy trying
   *  itself out opens nothing in the pilot's browser: it notes the page it would have opened. */
  let openedForMusic = null;
  const music = makeMusic({ cache, quiet, tell, open: (address) => (quiet ? (openedForMusic = address) : shell.openExternal(address)) });
  /** A video from anywhere that the pilot chose to upload. Any other has to be in the library. */
  let chosenToUpload = null;
  /** The copy of the library kept in Google Drive, when the pilot has asked for one. */
  const drive = makeDriveCopy({ library, tell, quiet, busy: () => job !== null });
  let greeted = false;
  const vlc = findVLC();
  /** Each track's runs as last timed, so the lists and tiles have their times without timing again. */
  const summaries = new Map();
  let summarising = null, timeAgain = false;

  /** One long piece of work at a time. The pages hear how far along it is. */
  async function working(title, work) {
    if (job) return { problem: "Wait for what is being made to finish first." };
    job = { title, progress: 0 };
    tell("job", job);
    try {
      return await work((fraction) => {
        if (!job) return;
        job.progress = fraction;
        tell("job", job);
      });
    } finally {
      job = null;
      tell("job", null);
      // Whatever was made or added goes into the copy in Google Drive.
      drive.soon();
    }
  }

  /** Times the tracks one after another, behind what the pilot is doing: those not timed yet, or
   *  with `again` all of them. The pages hear when a time has changed. */
  function summariseAll(again = false) {
    if (again) timeAgain = true;
    summarising ??= (async () => {
      const times = (summary) => JSON.stringify(summary?.runs.map((run) => [run.name, run.best?.seconds ?? null]) ?? null);
      let changed = false;
      do {
        const all = timeAgain;
        timeAgain = false;
        for (const track of [...library.tracks]) {
          if (!all && summaries.has(track)) continue;
          try {
            const summary = await library.summary(track);
            if (times(summary) !== times(summaries.get(track))) changed = true;
            summaries.set(track, summary);
          } catch {}
        }
      } while (timeAgain);
      for (const track of [...summaries.keys()]) if (!library.tracks.includes(track)) summaries.delete(track);
      summarising = null;
      if (changed) tell("changed");
    })();
    return summarising;
  }

  /** The pilot's details and the timer's look for a track's videos. */
  function look(track) {
    const details = library.details(eventFolder(track));
    return {
      accent: library.settings.accent || "#FFD60A",
      title: library.settings.pilot || null,
      badge: details.id ? (details.idLabel ? `${details.idLabel} ${details.id}` : details.id) : null,
      event: details.name || null,
      track: trackName(track),
      // The day the race was flown. A season's tracks have none: each is flown any day up to its deadline.
      date: eventFolder(track) === library.seasonEvent ? null : library.state(track).date ?? null,
      position: library.settings.corner || "tr",
      logoFile: library.logo(eventFolder(track)),
    };
  }

  /** A recording's copy for the player and for making videos from: the same pictures in an MP4 with
   *  exact frame times, or a plainer one when that can't be made or the player can't show it. The
   *  three used most recently are kept. */
  async function copyOf(clip, facts, { plain = false, light = false, onProgress = null } = {}) {
    const file = statSync(clip);
    const folder = join(cache, "Clip copies");
    mkdirSync(folder, { recursive: true });
    const stamp = `${basename(clip, extname(clip))}-${file.size}-${Math.round(file.mtimeMs)}`;
    const canWrap = !facts.reorders && ["hevc", "h264"].includes(facts.codec);
    const kind = light ? "light" : plain || !canWrap ? "plain" : "wrapped";
    // "-2": copies made before then could have their frames in the wrong places, and are made again.
    const to = join(folder, `${stamp}-${kind}-2.mp4`);
    if (!existsSync(to)) {
      // The copy is about as big as the clip.
      try {
        const disk = statfsSync(folder);
        if (Number(disk.bavail) * Number(disk.bsize) < file.size * 1.2) return { problem: `There isn't enough free disk space to open this clip. It needs about ${bytes(file.size)}.` };
      } catch {}
      const made = kind === "wrapped" ? await ffmpeg.rewrap(clip, to, facts) : kind === "light" ? await ffmpeg.lightCopy(clip, to, facts, onProgress) : await ffmpeg.plainCopy(clip, to, facts, onProgress);
      if (!made.ok) return { problem: made.problem };
    }
    const now = new Date();
    utimesSync(to, now, now);
    // Each is as big as its clip. Older ones go, and are made again in a moment if wanted.
    const kept = readdirSync(folder).filter((name) => name.endsWith(".mp4")).map((name) => ({ name, used: statSync(join(folder, name)).mtimeMs })).sort((a, b) => b.used - a.used);
    for (const old of kept.slice(3)) rmSync(join(folder, old.name), { force: true });
    return { file: to, kind, problem: null };
  }

  const fileFacts = (path, kind, more = {}) => {
    const facts = statSync(path);
    return { path, name: basename(path), kind, size: bytes(facts.size), modified: facts.mtimeMs, ...more };
  };

  /** What some tracks hold, in a sentence, for the question before they go. */
  function holdingsOf(tracks) {
    const held = library.holdings(tracks);
    const some = (number, one, many) => (number === 0 ? null : `${number} ${number === 1 ? one : many}`);
    const parts = [some(held.clips, "clip", "clips"), some(held.runs, "marked run", "marked runs"), some(held.videos, "finished video", "finished videos")].filter(Boolean);
    if (parts.length === 0) return held.bytes > 0 ? `It has ${bytes(held.bytes)} of files in it.` : "It has files in it.";
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
    return `${tracks.length === 1 ? "It holds" : "They hold"} ${list}, ${bytes(held.bytes)} in all.`;
  }

  const busy = () => (job ? { problem: "Wait for what is being made to finish first." } : null);
  /** The batteries as kept, with any WhoopStor charge worked out an older way worked out again
   *  from its readings, and kept so. */
  function batteriesNow() {
    const kept = library.batteries;
    let changed = false;
    for (const [id, test] of Object.entries(kept.tests)) {
      const again = reworked(test);
      if (again !== test) {
        kept.tests[id] = again;
        changed = true;
      }
    }
    if (changed) library.keepBatteries(kept);
    return kept;
  }

  /** The program standing in for the battery tester, while one is running (see testerSim). */
  let testerSim = null;
  /** The computer kept awake while a cycle test runs on the WhoopStor (see stayAwake). */
  let awake = null;

  const api = {
    /** What every page needs to draw itself. */
    state() {
      const seasonEvent = library.seasonEvent;
      // The fastest run on the first track that has one lends the timer preview its laps and a frame.
      let preview = null;
      for (const track of library.tracks) {
        const run = summaries.get(track)?.runs[0];
        if (!run) continue;
        const crossings = run.crossings.slice(0, 9);
        preview = { track, run: run.name, clip: run.clip, crossings: crossings.map((crossing) => crossing - crossings[0]), moment: crossings.length > 1 ? (crossings[0] + crossings[1]) / 2 : 1 };
        break;
      }
      return {
        preview,
        version: version(),
        platform: process.platform,
        testCopy: isTestCopy(),
        library: library.root,
        libraryIsFixed: fixed,
        /** Why the library's folder isn't there just now, or null when it is. */
        libraryAway: library.away ? library.whyAway() : null,
        settings: library.settings,
        email: library.store.email ?? "",
        answers: library.store.answers ?? {},
        uploadLines: library.store.uploadLines ?? "",
        season: series.season,
        idLabel: series.idLabel,
        lastTrack: config().lastTrack ?? null,
        vlc: vlc !== null,
        /** True for a copy that shows no window. Such a copy makes no sound. */
        quiet,
        snapToBeat: config().snapToBeat !== false,
        showsTimer: config().showsTimer !== false,
        update,
        automaticUpdates: config().noAutomaticUpdates !== true,
        /** This computer plays the marker editor's lighter copies, having played recordings unevenly. */
        lightPlayback: config().lightPlayback === true,
        programs: kept.programsNow(),
        radio: radio.radioNow(),
        batteries: batteriesNow(),
        garage: library.garage,
        garagePhotos: garage.garagePhotos(),
        ws3: firmware.ws3Now(),
        /** Started with `--tester-sim <command>`: the battery page talks to that program in place of a tester. */
        testerSim: Boolean(argument("--tester-sim")),
        /** Started with `--whoopstor-sim <speed>`: the battery page has a pretend WhoopStor charger. */
        whoopstorSim: argument("--whoopstor-sim") ? Number(argument("--whoopstor-sim")) || 1 : null,
        spotify: music.spotifyNow(),
        drive: drive.now(),
        job,
        events: library.events.map((event) => {
          const next = library.nextSeasonTrack(event.folder);
          const logo = library.logo(event.folder);
          return {
            folder: event.folder,
            ...library.details(event.folder),
            isSeason: event.folder === seasonEvent,
            hasSeason: event.folder === seasonEvent && library.season(event.folder).length > 0,
            next: next ? { number: next.number, release: next.release, deadline: next.deadline } : null,
            logo: logo ? `${pathToFileURL(logo).href}?${Math.round(statSync(logo).mtimeMs)}` : null,
            bookends: Object.fromEntries(Object.entries(library.bookends(event.folder)).map(([shape, pair]) => [shape, Object.fromEntries(Object.entries(pair).map(([which, end]) => [which, end && { name: end.name, kind: end.kind, seconds: end.seconds, picture: end.kind === "picture" ? `${pathToFileURL(end.file).href}?${Math.round(statSync(end.file).mtimeMs)}` : null }]))])),
            tracks: event.tracks.map((path) => {
              const summary = summaries.get(path);
              const kept = library.state(path);
              const season = library.seasonTrack(path);
              const timed = new Set(summary?.runs.map((run) => run.name.toLowerCase()) ?? []);
              return {
                path, name: trackName(path),
                best: summary?.best?.best?.seconds ?? null,
                // For the Video Creator's first page: how much is marked, and what is still to do.
                runs: summary?.runs.length ?? 0,
                unmarked: summary ? library.clips(path).filter((clip) => !timed.has(basename(clip, extname(clip)).toLowerCase())).length : 0,
                submissions: kept.submissions.length,
                submitted: kept.submissions.at(-1) ?? null,
                deadline: season?.deadline ?? null,
                date: kept.date ?? null,
              };
            }),
          };
        }),
      };
    },

    /** Looks at the library again, and reads the season again when that is due. */
    async refresh() {
      library.refresh();
      summariseAll(true);
      library.readSeasonIfDue().then((made) => {
        if (made.length > 0) {
          summariseAll();
          tell("changed");
        }
      });
      return api.state();
    },

    remember(patch) {
      setConfig(patch);
    },

    /** Comes back once every track has been timed, with the library as it then is. */
    async whenTimed() {
      await summariseAll();
      return api.state();
    },

    /** What to open with: the welcome note on the very first run, or what is new the first time a
     *  newer version is run. Asked once, when the window first shows. */
    greet() {
      // A copy that is only drawing a page or checking itself greets nobody.
      if (greeted || quiet) return {};
      greeted = true;
      const kept = config();
      const last = kept.lastVersion ?? null, current = version();
      let answer = {};
      if (last === null && kept.welcomed !== true) {
        answer = { note: { kind: "welcome" } };
      } else if (last !== null && isNewer(current, last)) {
        answer = api.changelog(last).length === 0 ? { notice: `Updated to FPV Hangar v${current}.` } : { note: { kind: "whatsNew", since: last } };
      }
      setConfig({ welcomed: true, lastVersion: current });
      return answer;
    },

    /** Every version in the changelog that isn't later than this one, newest first. With `since`,
     *  only those after that version. */
    changelog(since = null) {
      const places = [join(process.resourcesPath ?? "", "CHANGELOG.md"), resolve(here, "..", "CHANGELOG.md"), resolve(here, "..", "..", "CHANGELOG.md")];
      const file = places.find((place) => existsSync(place));
      if (!file) return [];
      const current = version();
      return changelogIn(readFileSync(file, "utf8")).filter((entry) => !isNewer(entry.version, current) && (since === null || isNewer(entry.version, since)));
    },

    /** One track's page: its runs fastest first, and its recordings that aren't marked yet. */
    async track(track) {
      if (!library.tracks.includes(track)) return null;
      const summary = await library.summary(track);
      summaries.set(track, summary);
      const timed = new Set(summary.runs.map((run) => run.name.toLowerCase()));
      const state = library.state(track);
      const runs = summary.runs.map((run) => {
        const song = state.edits?.[run.name]?.song ?? null;
        const songFile = song ? library.songFile(song, track) : null;
        return {
          ...run,
          song,
          // The credit a song from a catalog asks for, for the descriptions of the run's videos.
          songCredit: song ? library.songSources[song]?.creditLine ?? null : null,
          // Finished videos first, newest on top, then what they were made from.
          files: [
            ...run.landscapes.toReversed().map((path) => fileFacts(path, "16:9 video", { output: "landscape" })),
            ...run.uprights.toReversed().map((path) => fileFacts(path, "9:16 video", { output: "upright" })),
            ...(run.clip ? [fileFacts(run.clip, "Race clip")] : []),
            ...(songFile && existsSync(songFile) ? [fileFacts(songFile, "Music")] : []),
          ],
        };
      });
      return {
        track, name: trackName(track), event: library.details(eventFolder(track)), state,
        season: library.seasonTrack(track),
        summary: { ...summary, runs, best: runs.find((run) => run.best) ?? null },
        unmarked: library.clips(track).filter((clip) => !timed.has(basename(clip, extname(clip)).toLowerCase())).map((clip) => fileFacts(clip, "Race clip")),
        hasClips: library.clips(track).length > 0,
        hasView: api.trackView(track) !== null,
        folder: library.place(track),
      };
    },

    // Setting up.

    async lookUpPilot(query) {
      try {
        pilots ??= await series.readPilots();
        return { found: series.findPilots(query, pilots), problem: null };
      } catch (error) {
        return { found: [], problem: error.message };
      }
    },

    async finishSetUp({ pilot, fliesSeries, number }) {
      library.finishSetUp({ pilot, fliesSeries, number });
      if (fliesSeries) await library.readSeasonIfDue({ force: true });
      summariseAll();
      const name = pilot.trim();
      let notice = null;
      if (name !== "") {
        const id = fliesSeries && library.seasonEvent ? library.details(library.seasonEvent).id : "";
        notice = `You are set up, ${name}${id === "" ? "" : `, ${series.idLabel} ${id}`}. Open Video Creator to start on a track.`;
      }
      return { notice, state: api.state() };
    },

    setSettings(patch) {
      Object.assign(library.settings, patch);
      library.saveSettings();
      return api.state();
    },

    setEmail(email) {
      library.store.email = email;
      library.saveStore();
    },

    setDetails(event, details) {
      library.setDetails(event, details);
      return api.state();
    },

    // The library.

    async chooseLibrary() {
      if (fixed || job) return { state: api.state() };
      const picked = await dialog.showOpenDialog(window(), {
        title: "Use another folder",
        message: "Choose the folder to keep your tracks, markers and videos in.",
        buttonLabel: "Use this folder",
        defaultPath: library.root,
        properties: ["openDirectory", "createDirectory"],
      });
      if (picked.canceled || resolve(picked.filePaths[0]) === resolve(library.root)) return { state: api.state() };
      const folder = picked.filePaths[0];
      setConfig({ library: folder, lastTrack: null });
      library.use(folder);
      summaries.clear();
      await api.refresh();
      return { notice: `Now using ${folder}. Nothing was moved: anything in the old folder is still there.`, state: api.state(), moved: true };
    },

    gatherLooseTracks() {
      if (job) return { notice: "Let the video finish first.", state: api.state(), moved: {} };
      const gathered = library.gatherLooseTracks();
      summaries.clear();
      summariseAll();
      return { notice: gathered.problem, state: api.state(), moved: gathered.moved };
    },

    // Events and tracks.

    newEvent(name) {
      const made = library.newEvent(name);
      return { ...made, state: api.state() };
    },

    newTrack(event) {
      const made = library.newTrack(event);
      return { ...made, state: api.state() };
    },

    /** Makes a race in a group, with its name and the day it was flown. */
    newRace(event, name, date = "") {
      const made = library.newRace(event, name, date);
      return { ...made, state: api.state() };
    },

    /** Gives a race another name, date or group. What was read about it under its old name goes. */
    moveRace(track, change) {
      if (job) return busy();
      const made = library.moveRace(track, change);
      if (made.track && made.track !== track) {
        summaries.delete(track);
        if (config().lastTrack === track) setConfig({ lastTrack: made.track });
        summariseAll();
      }
      return { ...made, state: api.state() };
    },

    /** Deletes a track. An empty one goes straight away. One with anything in it comes back as a
     *  question, and goes once its phrase has been typed. */
    async removeTrack(track, typed = null) {
      if (job) return busy();
      if (!library.tracks.includes(track)) return { state: api.state() };
      const name = trackName(track);
      if (library.holdsAnything(library.place(track))) {
        const question = {
          title: `Move ${name} to ${bin}?`,
          detail: `${holdingsOf([track])} Everything in it goes too, your recordings included. You can put it back from ${bin}.`,
          phrase: removalPhrase,
        };
        if (typed === null || typed.trim().toUpperCase() !== removalPhrase) return { question };
      }
      const removed = await library.removeTrack(track);
      summaries.delete(track);
      return { notice: removed.problem ? `Couldn't move ${removed.problem}` : `Moved ${name} to ${bin}.`, state: api.state() };
    },

    /** Deletes an event, which has to be empty of tracks first. */
    async removeEvent(event, typed = null) {
      if (job) return busy();
      const one = library.events.find((found) => found.folder === event);
      if (!one || event === "") return { state: api.state() };
      const name = library.details(event).name;
      if (one.tracks.length > 0) {
        return { notice: `${name} still has ${one.tracks.length === 1 ? "a track" : `${one.tracks.length} tracks`} in it. Delete ${one.tracks.length === 1 ? "that" : "those"} first, then the group.`, state: api.state() };
      }
      if (library.holdsAnything(join(library.root, event), library.logo(event))) {
        const question = {
          title: `Move ${name} to ${bin}?`,
          detail: `It has no tracks, but there are other files in its folder, and they go too. You can put it back from ${bin}.`,
          phrase: removalPhrase,
        };
        if (typed === null || typed.trim().toUpperCase() !== removalPhrase) return { question };
      }
      const removed = await library.removeEvent(event);
      return { notice: removed.problem ? `Couldn't move ${removed.problem}` : `Moved ${name} to ${bin}.`, state: api.state() };
    },

    // Recordings.

    async chooseClips(track) {
      if (job) return { notice: "Wait for what is being made to finish, then add the clips." };
      const picked = await dialog.showOpenDialog(window(), {
        title: `Add recordings to ${trackName(track)}`,
        message: `Choose the recordings to add to ${trackName(track)}. They are copied in, and the originals stay where they are.`,
        buttonLabel: "Add",
        properties: ["openFile", "multiSelections"],
        filters: [{ name: "Recordings", extensions: [...videoExtensions] }],
      });
      return picked.canceled ? {} : api.addClips(track, picked.filePaths);
    },

    /** The cards from the goggles or a camera that are plugged in, with the recordings on each and
     *  where the library has one already, as seen from a track. */
    async cards(track, { again = false } = {}) {
      const cards = await findCards({ quiet, again });
      if (cards.length === 0) return { cards: [] };
      // Every recording the library holds, by name.
      const held = new Map();
      for (const one of library.tracks) {
        for (const clip of library.clips(one)) {
          try {
            const name = basename(clip).toLowerCase();
            held.set(name, [...(held.get(name) ?? []), { size: statSync(clip).size, track: one }]);
          } catch {}
        }
      }
      return { cards: cards.map((card) => ({ name: card.name, folder: card.folder, recordings: marked(card.recordings, held, track).map((recording) => ({ ...recording, size: bytes(recording.bytes) })) })) };
    },

    /** Copies recordings into a track. The originals are left alone. */
    async addClips(track, paths) {
      if (job) return { notice: "Wait for what is being made to finish, then add the clips." };
      if (!library.tracks.includes(track) || paths.length === 0) return {};
      const name = trackName(track);
      return working(paths.length === 1 ? `Adding ${basename(paths[0])} to ${name}` : `Adding ${paths.length} clips to ${name}`, async (progress) => {
        const result = await library.addClips(track, paths, progress);
        if (result.problem) return { notice: result.problem };
        const lines = [];
        if (result.added.length > 0) lines.push(result.added.length === 1 ? `Added ${result.added[0]} to ${name}.` : `Added ${result.added.length} clips to ${name}.`);
        if (result.present.length > 0) lines.push(`${result.present.join(", ")} ${result.present.length === 1 ? "was" : "were"} already there.`);
        lines.push(...result.failed);
        if (result.left > 0) lines.push(`${result.left} other file${result.left === 1 ? " isn't a video and was" : "s aren't videos and were"} left out.`);
        // One recording added by itself goes straight to having its laps marked. Several are left
        // on the page, for the pilot to pick which to mark first.
        const one = result.added.length + result.present.length === 1 && result.failed.length === 0 ? result.added[0] ?? result.present[0] : null;
        return { notice: lines.join("\n"), open: one ? join(result.folder, one) : null };
      });
    },

    /** Gets a recording ready for the marker editor: what it holds, and a copy the player can open:
     *  `light` for a lighter one, for a computer that plays the recording itself unevenly. */
    async openClip(clip, { plain = false, light = false } = {}) {
      if (!existsSync(clip)) return { problem: `${basename(clip)} isn't there any more. Press Refresh.` };
      const facts = await library.facts(clip);
      if (!facts) return { problem: `${basename(clip)} can't be read as a video.` };
      const copy = await copyOf(clip, facts, { plain, light, onProgress: (fraction) => tell("copy", fraction) });
      if (copy.problem) return { problem: `${basename(clip)} couldn't be made ready: ${copy.problem}` };
      return {
        problem: null, kind: copy.kind, url: pathToFileURL(copy.file).href,
        facts: { ...facts, fps: { num: facts.fps.num, den: facts.fps.den, value: facts.fps.value, label: facts.fps.label }, claimedFPS: undefined },
      };
    },

    /** What the marker editor starts from for a run: what was decided about its videos, the songs
     *  there are to choose from, and the pilot's marks in each. */
    editorData(track, run) {
      return { edit: library.state(track).edits?.[run] ?? {}, songMarks: library.songMarks, ...library.songs(track, run), window: 3 };
    },

    async saveRun(track, run, what) {
      drive.soon(5000);
      const saved = await library.saveRun(track, run, { ...what, fps: new FrameRate(what.fps.num, what.fps.den) });
      summaries.delete(track);
      return saved;
    },

    // Songs.

    songs(track, run) {
      return library.songs(track, run);
    },

    /** Asks for an audio file and puts a copy in the song library. */
    async chooseSong() {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Add a song",
        message: "Choose a song. A copy goes into your song library, where every track can use it.",
        properties: ["openFile"],
        filters: [{ name: "Songs", extensions: [...audioExtensions] }],
      });
      if (picked.canceled) return { name: null, problem: null };
      const kept = await library.keepSong(picked.filePaths[0]);
      return { name: kept.name, problem: kept.problem ? `${kept.name} couldn't be added to your songs: ${kept.problem}` : null };
    },

    /** A song as the editor plays and draws it: its sound, its length and its sound wave. */
    async songSound(track, name) {
      // A song that is only in this track's folder, from before there was a library, joins the
      // library when it is used, so the next track has it too. The track's copy is left where it is.
      const own = join(library.folder(track, "music"), name);
      if (existsSync(own)) await library.keepSong(own, name);
      const sound = await soundOf(library.songFile(name, track), ffmpeg);
      return sound ?? { problem: `${name} isn't among your songs any more, or can't be read.` };
    },

    /** What the app hears in a song: its tempo, its beat and its drops. Null when it can't listen. */
    async songAnalysis(track, name) {
      const file = library.songFile(name, track);
      return existsSync(file) ? analysisOf(file, { ffmpegPath: ffmpeg.binary, cache }) : null;
    },

    /** The songs a run can choose from, each with what the app has heard in it already (null when it
     *  hasn't listened to it yet) and where it came from, when it was added from Find music. */
    librarySongs(track, run) {
      const sources = library.songSources;
      return library.songs(track, run).songs.map((name) => {
        const file = library.songFile(name, track);
        return { name, heard: existsSync(file) ? keptAnalysisOf(file, cache) : null, from: sources[name] ?? null };
      });
    },

    /**
     * Asks for the file of a song found in Find music, from Spotify or SoundScout, puts a copy
     * in the song library and keeps where it came from with it: its page, what it may be used for
     * and the credit it asks for, which goes into the descriptions of videos that use it. A song
     * bought on SoundScout without picking it from its list is any file the pilot chooses, and is
     * called what its file is.
     */
    async addFoundSong(song) {
      const fromSoundScout = song?.source === "soundscout";
      const title = String(song?.title ?? "").trim();
      // A song of NCS's is added from NCS itself (addNcsSong), with its credit.
      if ((title === "" && !fromSoundScout) || !["spotify", "soundscout"].includes(song?.source)) return { name: null, problem: null };
      const picked = await dialog.showOpenDialog(window(), {
        title: fromSoundScout ? "Add a song from SoundScout" : `Add ${title}`,
        message: fromSoundScout
          ? `Choose ${title ? `the file of ${title}${song.credit ? ` by ${song.credit}` : ""}` : "the song"} you downloaded from SoundScout. A copy goes into your song library, where every track can use it, marked as SoundScout's.`
          : `Choose the file of ${title}${song.credit ? ` by ${song.credit}` : ""}. A copy goes into your song library, where every track can use it.`,
        defaultPath: app.getPath("downloads"),
        properties: ["openFile"],
        filters: [{ name: "Songs", extensions: [...audioExtensions] }],
      });
      if (picked.canceled) return { name: null, problem: null };
      const kept = await library.keepSong(picked.filePaths[0]);
      if (kept.problem) return { name: kept.name, problem: `${kept.name} couldn't be added to your songs: ${kept.problem}` };
      const text = (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
      library.keepSongSource(kept.name, {
        source: song.source, key: text(song.key), title: title || basename(kept.name, extname(kept.name)), credit: text(song.credit),
        artists: Array.isArray(song.artists) ? song.artists.filter((one) => typeof one === "string") : [],
        genre: text(song.genre), tempo: Number.isFinite(song.tempo) ? song.tempo : null, link: text(song.link),
        // A song from SoundScout's list says whether it is Copyright Safe; one chosen by itself is taken to be.
        licence: fromSoundScout ? (song.licence === "notcleared" ? "notcleared" : "soundscout") : "claimed", creditLine: null, added: new Date().toISOString(),
      });
      drive.soon();
      return { name: kept.name, problem: null };
    },

    /**
     * Gets a song from NCS into the song library, as NCS's own Download does, with the credit NCS
     * asks for kept with it: it goes into the descriptions of videos that use it.
     */
    async addNcsSong(song) {
      const id = String(song?.id ?? "");
      if (!/^[0-9a-z-]{8,64}$/i.test(id)) return { name: null, problem: "That isn't one of NCS's songs." };
      const got = await music.fromNcs(id);
      if (got.problem) return { name: null, problem: got.problem };
      const title = String(song.title ?? "").trim() || "NCS song";
      // Called what NCS calls it, as a song downloaded from NCS's site is, made fit to be a file's name.
      const given = got.name && /\.mp3$/i.test(got.name) ? fileName(got.name.replace(/\.mp3$/i, "")) : "";
      const name = `${given || fileName([song.credit, title].filter(Boolean).join(" - ")) || "NCS song"}.mp3`;
      const fetched = join(cache, "Music", "Fetched", name);
      try {
        mkdirSync(dirname(fetched), { recursive: true });
        writeFileSync(fetched, got.bytes);
        const kept = await library.keepSong(fetched, name);
        if (kept.problem) return { name: null, problem: `${name} couldn't be added to your songs: ${kept.problem}` };
      } finally {
        rmSync(fetched, { force: true });
      }
      const text = (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
      library.keepSongSource(name, {
        source: "ncs", key: `ncs:${id}`, title, credit: text(song.credit),
        artists: Array.isArray(song.artists) ? song.artists.filter((one) => typeof one === "string") : [],
        genre: text(song.genre), tempo: null, link: text(song.link), licence: "free", creditLine: got.credit, added: new Date().toISOString(),
      });
      drive.soon();
      return { name, problem: null };
    },

    // Finding music.

    /** The pilot's Spotify, for Find music: their Liked Songs and the artists they play most. */
    spotifyMusic({ again = false } = {}) {
      return music.spotifyMusic({ again: Boolean(again) });
    },

    /** The songs of a catalog of music for videos: "ncs" or "soundscout". */
    musicCatalog(which, { again = false } = {}) {
      return music.catalog(String(which), { again: Boolean(again) });
    },

    /** Connects the pilot's Spotify, in their browser, with the Client ID of their own app. */
    async connectSpotify(clientId) {
      const answer = await music.connectSpotify(clientId);
      return { ...answer, state: api.state() };
    },

    cancelSpotify() {
      music.cancelSpotify();
    },

    disconnectSpotify() {
      music.disconnectSpotify();
      return api.state();
    },

    async revealSongs() {
      mkdirSync(library.songLibrary, { recursive: true });
      await shell.openPath(library.songLibrary);
    },

    beep() {
      shell.beep();
    },

    // The battery tester (shared/batteries.js). The page talks to the tester itself, over serial;
    // these keep the pilot's packs and what was measured on each.

    /** Adds a pack: { name, mah, brand }. */
    addPack(details) {
      const made = newPack(details ?? {});
      if (made.problem) return { problem: made.problem };
      const kept = library.batteries;
      kept.packs[made.pack.id] = made.pack;
      library.keepBatteries(kept);
      return { state: api.state(), pack: made.pack };
    },

    /** Renames a pack, changes its size, or retires it (retired: true) or brings it back (false). */
    changePack(id, patch = {}) {
      const kept = library.batteries;
      const pack = kept.packs[id];
      if (!pack) return { problem: "That pack isn't there any more." };
      const next = { ...pack };
      if (typeof patch.name === "string" && patch.name.trim() !== "") next.name = patch.name.trim();
      if (Number.isFinite(Number(patch.mah)) && Number(patch.mah) >= 50 && Number(patch.mah) <= 5000) next.mah = Math.round(Number(patch.mah));
      if (typeof patch.brand === "string") next.brand = patch.brand.trim();
      if (patch.retired === true && !pack.retired) next.retired = new Date().toISOString();
      if (patch.retired === false) next.retired = null;
      if (Object.hasOwn(patch, "call")) next.call = ["race", "fun", "retire"].includes(patch.call) ? patch.call : null;
      kept.packs[id] = next;
      library.keepBatteries(kept);
      return { state: api.state() };
    },

    /** Forgets a pack and everything measured on it. */
    removePack(id) {
      const kept = library.batteries;
      delete kept.packs[id];
      for (const [testId, test] of Object.entries(kept.tests)) if (test.pack === id) delete kept.tests[testId];
      library.keepBatteries(kept);
      return { state: api.state() };
    },

    /** Keeps what a test measured on a pack (from shared/batteries.js's keptFrom, or a charge on the
     *  WhoopStor from shared/whoopstor.js's keptCharge, which may not have a pack yet). */
    keepBatteryTest(test) {
      const kinds = new Set(["sag", "capacity", "charge", "storage", "cycle"]);
      const waiting = test?.source === "whoopstor" && test.pack === null;
      if (!test || !kinds.has(test.kind) || (!waiting && !library.batteries.packs[test.pack])) return { problem: "That test isn't for a pack the Hangar knows." };
      library.keepBatteries(withTest(library.batteries, test));
      return { state: api.state() };
    },

    /** Keeps the computer from sleeping while a cycle test runs on the WhoopStor, which needs the app
     *  to send the charger its next step, and lets it sleep again. */
    stayAwake(on) {
      if (on && awake === null) awake = powerSaveBlocker.start("prevent-app-suspension");
      if (!on && awake !== null) {
        powerSaveBlocker.stop(awake);
        awake = null;
      }
      return { awake: awake !== null };
    },

    /** Sets where a pack's status changes (shared/batteries.js's defaultLimits), or puts them back
     *  to the starting points with null. */
    setBatteryLimits(limits) {
      const checked = limits === null ? { ...defaultLimits } : limitsChecked(limits);
      if (!checked) return { problem: "Those limits don't go together: FUN has to be looser than RACE, resistance between half and 3 times typical, and capacity between 30% and 100%." };
      library.keepBatteries({ ...library.batteries, limits: checked });
      return { state: api.state() };
    },

    /** Says which pack a charge on the WhoopStor was, or with null that it isn't known after all. */
    assignBatteryTest(id, pack) {
      const kept = library.batteries;
      if (!kept.tests[id]) return { problem: "That charge isn't there any more." };
      if (pack !== null && !kept.packs[pack]) return { problem: "That pack isn't there any more." };
      library.keepBatteries(withTest(kept, { ...kept.tests[id], pack }));
      return { state: api.state() };
    },

    /** Forgets one charge or test, such as a charge of a pack that isn't one of the pilot's. */
    forgetBatteryTest(id) {
      const kept = library.batteries;
      delete kept.tests[id];
      library.keepBatteries(kept);
      return { state: api.state() };
    },

    /** A program standing in for the tester, for trying the battery page without one: started with
     *  `--tester-sim <command>`. It reads the tester's commands a line at a time and answers as the
     *  tester would. "start" starts it, "send" passes it a line, "stop" ends it. */
    testerSim(action, line = "") {
      const command = argument("--tester-sim");
      if (!command) return false;
      if (action === "start" && !testerSim) {
        testerSim = spawn(command, { shell: true, stdio: ["pipe", "pipe", "ignore"] });
        let partial = "";
        testerSim.stdout.setEncoding("utf8");
        testerSim.stdout.on("data", (text) => {
          partial += text;
          const lines = partial.split("\n");
          partial = lines.pop();
          for (const one of lines) tell("testerLine", one);
        });
        testerSim.on("exit", () => {
          testerSim = null;
          tell("testerLine", null);
        });
      }
      if (action === "send" && testerSim) testerSim.stdin.write(`${line}\n`);
      if (action === "stop" && testerSim) {
        testerSim.kill();
        testerSim = null;
      }
      return true;
    },

    /** A clip played unevenly in the marker editor: written down with what the computer's graphics
     *  can do, so whoever is fixing it can tell why. */
    async playbackReport(report) {
      let device = "";
      try {
        const info = await app.getGPUInfo("basic");
        const gpu = info.gpuDevice?.find((one) => one.active) ?? info.gpuDevice?.[0];
        if (gpu) device = `, graphics ${Number(gpu.vendorId).toString(16)}:${Number(gpu.deviceId).toString(16)}${gpu.driverVersion ? ` driver ${gpu.driverVersion}` : ""}`;
      } catch {}
      let hertz = "unknown";
      try {
        const shown = window();
        const frequency = shown && !shown.isDestroyed() ? screen.getDisplayMatching(shown.getBounds()).displayFrequency : 0;
        if (frequency > 0) hertz = `${Math.round(frequency)} Hz`;
      } catch {}
      const status = app.getGPUFeatureStatus();
      const said = (value) => String(value ?? "unknown").slice(0, 40);
      const count = (value) => (Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0);
      const ms = (value) => (value !== null && value !== undefined && Number.isFinite(Number(value)) ? `${Number(value).toFixed(1)} ms` : "unknown");
      const most = Array.isArray(report.most) ? report.most : [];
      log(`Played ${said(report.clip)} ${report.because ? `unevenly (${said(report.because)})` : "evenly"} for ${Number(report.seconds).toFixed(1)} s at ${Number(report.speed)}x, from the ${said(report.kind)} copy (${said(report.codec)}, ${count(report.width)}x${count(report.height)} at ${said(report.fps)}): `
        + `${count(report.decoded)} frames, ${count(report.dropped)} dropped, ${count(report.held)} up too long (longest one up ${ms(report.longest)}), ${count(report.skipped)} never shown, ${count(report.waits)} waits for the recording (${ms(report.waited)}). `
        + `The window was drawn every ${ms(report.every)} (most between ${ms(most[0])} and ${ms(most[1])}), ${count(report.late)} of ${count(report.draws)} draws late (longest ${ms(report.longestDraw)}). `
        + `The editor took ${ms(report.drawing)} a frame to draw (longest ${ms(report.drawingMost)}); the page was held up ${count(report.holdUps)} times (longest ${ms(report.longestHoldUp)}). `
        + `Screen ${hertz}. Decoded by the graphics card: ${said(report.hardware)}. Video decoding ${said(status.video_decode)}, compositing ${said(status.gpu_compositing)}${device}. Window ${count(report.window?.[0])}x${count(report.window?.[1])} at ${Number(report.window?.[2])}x.`);
    },

    /** Something went wrong in a page: it is written down with everything else that has. */
    log(text) {
      log(`A page: ${text}`);
    },

    /** Shows the file where what went wrong is written down. */
    showLog() {
      if (!existsSync(logFile())) log("Nothing has gone wrong so far.");
      shell.showItemInFolder(logFile());
    },

    // Finished videos.

    makeVideo(track, runName, shapeName) {
      const shape = shapes[shapeName];
      return working(`Making the ${shape.title} for ${runName}`, async (progress) => {
        const summary = await library.summary(track);
        const run = summary.runs.find((one) => one.name === runName);
        if (!run?.clip) return { notice: `There's no recording called ${runName} to make it from.` };
        const facts = await library.facts(run.clip);
        if (!facts) return { notice: `${basename(run.clip)} can't be read.` };
        const edit = library.state(track).edits?.[runName] ?? {};
        const span = stretch(run.crossings, edit, facts.frames / facts.fps.value);
        if (!span) return { notice: "The stretch to show ends before it starts. Open Markers & music and set it again." };
        let music = null;
        if (edit.song) {
          const file = library.songFile(edit.song, track);
          const songLength = existsSync(file) ? await ffmpeg.soundLength(file) : null;
          if (!songLength) return { notice: `${edit.song} isn't among your songs any more. Open Markers & music for ${runName} and pick the song again.` };
          music = { file, songLength, songStart: edit.songStart ?? span.start, musicIn: edit.musicIn ?? null, musicOut: edit.musicOut ?? null };
        }
        const copy = await copyOf(run.clip, facts);
        if (copy.problem) return { notice: copy.problem };
        let picture = null;
        if (shapeName === "upright") {
          const grey = await ffmpeg.greyFrame(copy.file, span.start + 3, facts);
          picture = grey ? pictureRect(grey, facts.width, facts.height) : null;
        }
        const output = library.nextNumbered(library.folder(track, shape.folder), runName, "mp4");
        const already = (shapeName === "landscape" ? run.landscapes : run.uprights).length;
        // A plain copy is a second encoding of the pictures. A video is made from the recording itself then.
        const job = {
          shape: shapeName, facts: { ...facts, fps: { num: facts.fps.num, den: facts.fps.den } },
          source: copy.kind === "wrapped" ? copy.file : run.clip, exactTimes: copy.kind === "wrapped",
          start: span.start, end: span.end, crossings: run.crossings, window: summary.window, look: look(track), picture, music, output,
        };
        // What the event puts before and after its videos. A clip that can't be read is left off, and said so.
        const left = [];
        job.bookends = {};
        // Each shape of video has its own.
        for (const [which, end] of Object.entries(library.bookends(eventFolder(track))[shapeName] ?? {})) {
          if (!end) continue;
          if (end.kind === "picture") {
            job.bookends[which] = { file: end.file, kind: "picture", seconds: end.seconds, hasSound: false };
            continue;
          }
          const found = await ffmpeg.probe(end.file);
          if (found) job.bookends[which] = { file: end.file, kind: "clip", seconds: found.duration, hasSound: found.hasSound, matrix: found.matrix, fullRange: found.fullRange, hdr: found.hdr };
          else left.push(`${end.name} can't be read as a video, so it was left off.`);
        }
        const encoder = await ffmpeg.encoder();
        let made = await videos.make({ ...job, encoder }, progress);
        if (!made.ok && encoder !== "libx264") {
          // The computer's video chip let it down. FFmpeg's own encoder is slower and always there.
          log(`Making a video with ${encoder}: ${made.problem}`);
          ffmpeg.distrustEncoder();
          made = await videos.make({ ...job, encoder: "libx264" }, progress);
        }
        if (!made.ok) return { notice: `No ${shape.name} video for ${runName}: ${made.problem}.` };
        const notes = [`Made ${basename(output)}`, ...left];
        if (already > 0) notes.push(`There are now ${already + 1} versions of the ${shape.title} for ${runName}. Open them and keep the right one.`);
        return { notice: notes.join("\n"), made: { path: output, title: shape.title, run: runName }, crowded: already > 0, seconds: made.seconds };
      });
    },

    // Files.

    async trash(paths) {
      const moved = [], stuck = [];
      for (const path of paths) {
        try {
          await shell.trashItem(path);
          moved.push(basename(path));
        } catch {
          stuck.push(basename(path));
        }
      }
      const lines = [];
      if (moved.length > 0) lines.push(`Moved ${moved.join(", ")} to ${bin}.`);
      if (stuck.length > 0) lines.push(`Couldn't move ${stuck.join(", ")}.`);
      return { notice: lines.join("\n") };
    },

    /** Plays a file in VLC, or in whatever opens it by default when VLC isn't installed. */
    async play(path) {
      if (!existsSync(path)) return { notice: `${basename(path)} isn't there any more. Press Refresh.` };
      if (vlc) {
        const child = mac ? spawn("/usr/bin/open", ["-a", vlc, path], { stdio: "ignore", detached: true }) : spawn(vlc, [path], { stdio: "ignore", detached: true });
        child.on("error", () => {});
        child.unref();
        return {};
      }
      const problem = await shell.openPath(path);
      return { notice: problem || null };
    },

    reveal(path) {
      if (existsSync(path)) shell.showItemInFolder(path);
    },

    async openFolder(path) {
      mkdirSync(path, { recursive: true });
      await shell.openPath(path);
    },

    openLink(address) {
      // Only pages on the web, never a program or a file.
      if (/^https:\/\//i.test(address)) shell.openExternal(address);
    },

    /** A frame of a recording as a picture a page can show. */
    async frameOf(clip, seconds) {
      if (!existsSync(clip)) return null;
      const picture = await ffmpeg.frame(clip, seconds);
      return picture ? `data:image/jpeg;base64,${picture.toString("base64")}` : null;
    },

    // An event's logo.

    async chooseLogo(event) {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Choose a logo",
        message: "Choose a picture for this group's logo. A copy is kept with the group. One with a see-through background looks best.",
        properties: ["openFile"],
        filters: [{ name: "Pictures", extensions: [...pictureExtensions] }],
      });
      if (picked.canceled) return { state: api.state() };
      const set = await library.setLogo(event, picked.filePaths[0]);
      return { notice: set.problem, state: api.state() };
    },

    async removeLogo(event) {
      const name = library.details(event).name;
      try {
        await library.removeLogo(event);
        return { notice: `Moved ${name}'s logo to ${bin}.`, state: api.state() };
      } catch (error) {
        return { notice: `The logo couldn't be moved to ${bin}: ${error.message}`, state: api.state() };
      }
    },

    // Updates.

    /** Looks for a newer packaged version. `quietly` is the check made as the app opens, which
     *  says nothing unless there is one. */
    async checkForUpdates({ quietly = false } = {}) {
      if (isTestCopy() || update.kind === "checking" || update.kind === "installing") return api.state();
      const before = update;
      if (!quietly) {
        update = { kind: "checking" };
        tell("changed");
      }
      try {
        const release = await latest(library.fetch);
        setConfig({ lastUpdateCheck: Date.now() / 1000 });
        update = release && isNewer(release.version, version()) ? { kind: "available", ...release } : { kind: "current" };
      } catch (error) {
        update = quietly ? before : { kind: "failed", problem: `Couldn't check for updates: ${error.message}.` };
      }
      tell("changed");
      return api.state();
    },

    /** The check as the app opens: once a day at most, and not at all when it has been switched off. */
    checkForUpdatesIfDue() {
      if (!quiet && !isTestCopy() && checkIsDue()) api.checkForUpdates({ quietly: true });
      // The programs the app keeps up to date are looked for on the same round, a test copy's too:
      // they are other projects' programs, not this app.
      for (const id of kept.programsAreDue()) kept.checkProgram(id).then(() => tell("changed"));
    },

    // Other projects' tools.

    ...outside,
    ...kept,
    ...radio,
    ...garage,
    ...prices,
    ...firmware,
    ...osdFonts,

    // Uploading to YouTube, TikTok and Instagram.

    ...uploads,

    /**
     * Opens a site's upload page for a video: a run's finished video, which is in the library, or
     * one the pilot chose. It goes up as `name`. `copy`, the first words the site asks for, goes on
     * the clipboard, ready to paste.
     */
    async openUpload(site, place, { file, name = "", track = null, run = null, copy = "" }) {
      const path = resolve(String(file ?? ""));
      const inLibrary = path.startsWith(resolve(library.root) + sep);
      if (!inLibrary && path !== chosenToUpload) return { problem: "That video isn't one FPV Hangar can upload." };
      if (!videoExtensions.has(extname(path).slice(1).toLowerCase())) return { problem: "That isn't a video." };
      if (copy) await clipboard.writeText(copy);
      const ofRun = inLibrary && library.tracks.includes(track) && typeof run === "string";
      const link = ofRun ? uploadsOf(library.state(track), run)[site]?.link ?? null : null;
      return uploads.openUpload(site, place, { file: path, name, track: ofRun ? track : null, run: ofRun ? run : null, link });
    },

    /**
     * How many views, likes and comments the YouTube and YouTube Shorts videos of a track's runs
     * have: { counts: { [video id]: { views, likes, comments, read } }, problem, needsKey }.
     * YouTube is only asked again after ten minutes, or with `again`.
     */
    async youtubeCounts(track, { again = false } = {}) {
      if (!library.tracks.includes(track)) return { counts: {}, problem: null, needsKey: false };
      const state = library.state(track);
      const runs = Object.keys({ ...(state.uploads ?? {}), ...(state.links ?? {}) });
      const ids = runs.flatMap((run) => {
        const done = uploadsOf(state, run);
        return ["youtube", "shorts"].map((site) => videoIdOf(done[site]?.link)).filter(Boolean);
      });
      if (ids.length === 0) return { counts: {}, problem: null, needsKey: false };
      return counts.countsOf(ids, { again });
    },

    /** How many views all the runs' YouTube and YouTube Shorts videos have between them, for the
     *  Video Creator's first page: { views, videos, problem, needsKey }. */
    async youtubeTotals() {
      const ids = library.tracks.flatMap((track) => {
        const state = library.state(track);
        return Object.keys({ ...(state.uploads ?? {}), ...(state.links ?? {}) }).flatMap((run) => {
          const done = uploadsOf(state, run);
          return ["youtube", "shorts"].map((site) => videoIdOf(done[site]?.link)).filter(Boolean);
        });
      });
      if (ids.length === 0) return { views: 0, videos: 0, problem: null, needsKey: false };
      const read = await counts.countsOf(ids);
      const known = Object.values(read.counts);
      return { views: known.reduce((sum, one) => sum + (one.views ?? 0), 0), videos: new Set(ids).size, problem: read.problem, needsKey: read.needsKey };
    },

    /** Keeps the pilot's YouTube key, once YouTube has said it works. An empty one takes it away. */
    async setYouTubeKey(key) {
      const mine = String(key ?? "").trim();
      const problem = await counts.tryKey(mine);
      if (problem) return { problem, state: api.state() };
      if (mine === "") delete library.settings.youtubeKey;
      else library.settings.youtubeKey = mine;
      library.saveSettings();
      counts.forget();
      return { problem: null, state: api.state() };
    },

    /** Lines of the pilot's own that go on every upload's description, such as their gear or links. */
    setUploadLines(text) {
      library.store.uploadLines = String(text ?? "");
      library.saveStore();
    },

    /** Any video to upload, chosen by the pilot. */
    async chooseVideoToUpload() {
      const picked = await dialog.showOpenDialog(window(), {
        title: "Upload a video",
        message: "Choose the video to upload.",
        buttonLabel: "Choose",
        defaultPath: library.root,
        properties: ["openFile"],
        filters: [{ name: "Videos", extensions: [...videoExtensions] }],
      });
      if (picked.canceled) return null;
      chosenToUpload = resolve(picked.filePaths[0]);
      return { file: chosenToUpload, name: basename(chosenToUpload) };
    },

    /** Replaces this copy of the app with the newer one, and starts it. */
    async installUpdate() {
      if (update.kind !== "available") return { state: api.state() };
      if (job) return { notice: "Let the video finish before updating.", state: api.state() };
      const release = { version: update.version, file: update.file, sha256: update.sha256, notes: update.notes };
      update = { kind: "installing", ...release, share: 0 };
      tell("changed");
      let last = 0;
      const problem = await install(release, { fetcher: library.fetch, heard: (share) => {
        // Told a hundredth at a time: the download arrives in thousands of pieces.
        if (share - last < 0.01) return;
        last = share;
        update = { ...update, share };
        tell("changed");
      } });
      if (problem) {
        log(`Updating to v${release.version}: ${problem}`);
        update = { kind: "failed", problem };
        tell("changed");
        return { state: api.state() };
      }
      // The new copy starts by itself once this one has gone.
      videos.close();
      setTimeout(() => app.quit(), 300);
      return { state: api.state() };
    },

    // The season's leaderboards.

    /**
     * The leaderboards as the series' spreadsheet has them, with who the pilot is so their own
     * entry can be picked out. They are read again when asked for, or when the last reading is
     * more than ten minutes old. A reading that fails leaves the last one, and says so. A copy
     * that shows no window never reads them by itself.
     */
    async leaderboards({ again = false } = {}) {
      if (!boards) {
        try {
          boards = JSON.parse(readFileSync(boardsFile, "utf8"));
        } catch {}
      }
      let problem = null;
      const stale = !boards || Date.now() - Date.parse(boards.read) > 10 * 60 * 1000;
      if (again || (stale && !quiet)) {
        try {
          boards = await (readingBoards ??= readBoards(library.fetch));
          mkdirSync(cache, { recursive: true });
          writeFileSync(boardsFile, JSON.stringify(boards));
        } catch (error) {
          log(`Reading the leaderboards: ${error.message}`);
          problem = boards ? `The leaderboards couldn't be read just now (${error.message}). These are from the last time they could.` : `The leaderboards couldn't be read (${error.message}). Check that this computer is online, then press Refresh.`;
        }
        readingBoards = null;
      }
      const event = library.seasonEvent;
      return { read: boards?.read ?? null, tabs: boards?.tabs ?? [], problem, me: { id: (event ? library.details(event).id : library.settings.id) ?? "", name: library.settings.pilot ?? "" } };
    },

    // The track in 3D.

    /** A track drawn in 3D: the pilot's own when they have made one, or else the one that comes
     *  with the app for that track of the season. Null when there is neither. */
    trackView(track) {
      const event = eventFolder(track), number = trackNumber(trackName(track));
      // The season's event, whatever its folder is called, or any event that has the season's name.
      const names = [event === library.seasonEvent ? series.season : null, library.details(event).name, event].filter(Boolean).map((name) => name.toLowerCase());
      const given = number === null ? null : (givenTracks ??= tracksWithTheApp()).find((one) => one.track === number && names.includes(one.event.toLowerCase())) ?? null;
      const own = readTrack(library.ownTrackView(track));
      if (own) return { view: own, own: true, given: Boolean(given) };
      return given ? { view: given, own: false, given: true } : null;
    },

    /**
     * Reads a track's pipes out of the series' video of it: the chapter in which it is built in
     * front of a fixed camera. `from` and `to` are that chapter's times, for a video whose
     * description doesn't give them, and `sections` is how many pipes the video's parts list adds
     * up to, when the pilot has said.
     *
     * Gives { pipes, readings, picture, chapters, shot }, where `readings` are the other ways the
     * picture can be seen, one for each number of pipes, or { problem }. News of how it is going
     * is sent as "trackvideo".
     */
    async readTrackVideo({ link, from = null, to = null, sections = null, moments = null } = {}) {
      if (readingVideo) return { problem: "A video is being read already. Wait for that to finish." };
      readingVideo = true;
      try {
        const shot = Number.isFinite(from) && Number.isFinite(to) ? { from, to } : null;
        const stills = await stillsOf(link, { shot, moments, said: (stage) => tell("trackvideo", stage) });
        if (stills.problem) {
          log(`Reading the track out of ${link}: ${stills.problem}`);
          return stills;
        }
        tell("trackvideo", "Looking for the pipes");
        const found = await pipesIn(stills, Number.isInteger(sections) && sections > 0 ? sections : null);
        if (found.problem) {
          log(`Reading the track out of ${link}: ${found.problem}`);
          return { problem: `No track was found in the video's build (${found.problem}) You can still build it by hand.`, chapters: stills.chapters, shot: stills.shot, picture: stills.picture };
        }
        return { pipes: found.pipes, readings: found.readings, leftOut: found.leftOut, picture: stills.picture, chapters: stills.chapters, shot: stills.shot, start: stills.start, looked: stills.looked, title: stills.title };
      } finally {
        readingVideo = false;
      }
    },

    /** Keeps a track the pilot built, or changed, as that track's view. */
    saveTrackView(track, view) {
      if (!library.tracks.includes(track)) return { problem: "That track isn't in your library any more." };
      const event = eventFolder(track);
      const tidy = readTrack({ ...view, event: library.details(event).name || event, track: trackNumber(trackName(track)) });
      if (!tidy) return { problem: "A track needs at least one section before it can be kept. Click one of the faint lines under Pipes." };
      try {
        library.saveTrackView(track, tidy);
      } catch (error) {
        log(`Keeping the 3D view of ${track}: ${error.message}`);
        return { problem: `It couldn't be kept: ${error.message}` };
      }
      return { problem: null, ...api.trackView(track) };
    },

    /** Sends the pilot's own view of a track to the Trash. Gives what the track is left with. */
    async removeTrackView(track) {
      const file = library.trackViewFile(track);
      if (existsSync(file)) await library.trash(file);
      return api.trackView(track);
    },

    // What goes before and after an event's videos.

    async chooseBookend(event, shape, which) {
      const shaped = shape === "upright" ? "9:16" : "16:9";
      const picked = await dialog.showOpenDialog(window(), {
        title: `${which === "before" ? "Before" : "After"} the ${shaped} video`,
        message: `Choose a short clip or a picture to put ${which} every ${shaped} video of this group. A copy is kept with the group.`,
        properties: ["openFile"],
        filters: [{ name: "Clips and pictures", extensions: [...videoExtensions, ...bookendPictures] }],
      });
      if (picked.canceled) return { state: api.state() };
      const set = await library.setBookend(event, shape, which, picked.filePaths[0]);
      return { notice: set.problem, state: api.state() };
    },

    async removeBookend(event, shape, which) {
      const old = library.bookends(event)[shape]?.[which];
      try {
        await library.removeBookend(event, shape, which);
        return { notice: old ? `Moved ${old.name} to ${bin}.` : null, state: api.state() };
      } catch (error) {
        return { notice: `It couldn't be moved to ${bin}: ${error.message}`, state: api.state() };
      }
    },

    setBookendSeconds(event, shape, which, seconds) {
      library.setBookendSeconds(event, shape, which, seconds);
      return api.state();
    },

    // Entry forms.

    /** Reads a track's form. Its deadline comes back as a moment, when the form states one. */
    async form(track) {
      const read = await library.form(track, parseForm);
      return { ...read, address: library.state(track).formURL };
    },

    setForm(track, address) {
      library.update(track, (state) => { state.formURL = address.trim(); });
      return library.state(track).formURL;
    },

    /** What submitting a run starts from: the form, and everything already known that goes in it. */
    async submitData(track, run) {
      const read = await library.form(track, parseForm);
      const state = library.state(track);
      return {
        form: read.form, problem: read.problem,
        email: library.store.email ?? "", kept: library.store.answers ?? {},
        pilot: library.settings.pilot ?? "", number: library.details(eventFolder(track)).id ?? "",
        link: state.links?.[run] ?? "",
      };
    },

    /** Keeps the video's link as it is typed, so closing the window doesn't lose it. A YouTube
     *  video's link is the run's YouTube upload too. */
    setLink(track, run, link) {
      library.update(track, (state) => {
        state.links = { ...(state.links ?? {}), [run]: link.trim() };
        logUpload(state, run, "youtube", videoLinkIn(link));
      });
    },

    /**
     * Keeps a run's video's link on a site, as the run's log of where it went up, or takes it off
     * with an empty one. YouTube's is the link the run's entry form gets too. `{ link }`, or
     * `{ problem }` when what was given isn't a link to a video on that site.
     */
    keepUpload(track, run, site, text) {
      if (!library.tracks.includes(track) || typeof run !== "string" || run === "" || !Object.hasOwn(sites, site)) return { problem: "There is no such run." };
      const typed = String(text ?? "").trim();
      const link = linkFor(site, typed);
      if (typed !== "" && !link) return { problem: `That isn't a link to a video on ${sites[site].title}.` };
      library.update(track, (state) => {
        logUpload(state, run, site, link);
        if (sites[site].keepsLink) state.links = { ...(state.links ?? {}), [run]: link ?? "" };
      });
      return { link };
    },

    /** Keeps what was answered, for the next entry: the email, and each answer under its question's words. */
    rememberAnswers(track, run, { email, answers, link }) {
      library.store.email = email.trim();
      library.store.answers = { ...(library.store.answers ?? {}), ...answers };
      library.saveStore();
      if (link !== null) api.setLink(track, run, link);
    },

    clipboardText() {
      return clipboard.readText();
    },

    /**
     * Opens the track's real Google Form inside the window, over the place given, and fills it in
     * when it loads. Sending it is left to the Submit button on the form itself. The pages hear
     * "formSent" once Google has accepted it.
     */
    openForm(track, { answers, email }, place) {
      api.closeForm();
      const address = library.state(track).formURL.trim();
      if (!isFormAddress(address) || !window()) return { problem: "This track's form link isn't a Google Form." };
      // Its own corner of the browser, kept between runs, so a Google sign-in is remembered. It can
      // do nothing but show pages: no access to files, to the app, or to the app's own pages.
      const view = new WebContentsView({ webPreferences: { partition: "persist:forms", sandbox: true, contextIsolation: true, nodeIntegration: false } });
      const contents = view.webContents;
      // Google turns away a browser that says it is an app with a browser inside it.
      contents.setUserAgent(contents.getUserAgent().replace(/\s(Electron|fpv-hangar|FPVHangar)\/\S+/gi, ""));
      contents.setWindowOpenHandler(({ url }) => {
        if (/^https:\/\//i.test(url)) contents.loadURL(url);
        return { action: "deny" };
      });
      contents.on("will-navigate", (event, url) => { if (!/^https:\/\//i.test(url)) event.preventDefault(); });
      let reported = false;
      const script = fillScript(answers, email);
      contents.on("did-finish-load", () => {
        let path = "";
        try {
          path = new URL(contents.getURL()).pathname;
        } catch {}
        if (path.endsWith("/formResponse")) {
          // Google only moves to this page once it has accepted the answers.
          if (!reported) {
            reported = true;
            tell("formSent", track);
          }
        } else if (path.endsWith("/viewform")) {
          setTimeout(() => { if (!contents.isDestroyed()) contents.executeJavaScript(script, true).catch(() => {}); }, 500);
        }
      });
      window().contentView.addChildView(view);
      formView = view;
      api.placeForm(place);
      contents.loadURL(address);
      return { problem: null };
    },

    /** Moves the form to where the page says it goes, when the window changes size. */
    placeForm(place) {
      if (!formView || !place) return;
      formView.setBounds({ x: Math.round(place.x), y: Math.round(place.y), width: Math.max(1, Math.round(place.width)), height: Math.max(1, Math.round(place.height)) });
    },

    closeForm() {
      if (!formView) return;
      const view = formView;
      formView = null;
      try {
        window()?.contentView.removeChildView(view);
      } catch {}
      if (!view.webContents.isDestroyed()) view.webContents.close();
    },

    /** For the app's checks of itself: what the open form holds now. Nothing is sent. */
    async formHolds() {
      if (!formView) return null;
      return formView.webContents.executeJavaScript(`JSON.stringify({ at: location.pathname, fields: Object.fromEntries([...document.querySelectorAll('input[type=hidden][name^="entry."]')].filter((i) => i.value).map((i) => [i.name, i.value])), email: (document.querySelector('input[type=email]') || {}).value || "" })`, true).then(JSON.parse).catch(() => null);
    },

    recordSubmission(track, run, time, link) {
      library.recordSubmission(track, { run, time, link });
    },

    // The copy in Google Drive.

    /** Looks again for where Google Drive is on this computer. */
    async lookForDrive() {
      await drive.look();
      return { state: api.state() };
    },

    /** Keeps a copy of the library in a folder from now on: the one given, which is one Drive was
     *  found at, or one the pilot picks. */
    async keepCopy(folder = null) {
      let place = folder;
      if (!place) {
        const picked = await dialog.showOpenDialog(window(), {
          title: "Keep a copy in another folder",
          message: `Choose where to keep a copy of your library. It goes in a folder called FPV Hangar inside the one you choose.`,
          buttonLabel: "Keep a copy here",
          properties: ["openDirectory", "createDirectory"],
        });
        if (picked.canceled) return { state: api.state() };
        place = picked.filePaths[0];
      } else if (!drive.now().found.some((one) => one.folder === place)) {
        return { problem: "That isn't where Google Drive is on this computer." };
      }
      const problem = await drive.use(place, Boolean(folder));
      return problem ? { problem, state: api.state() } : { state: api.state() };
    },

    /** Stops keeping the copy. What is in it stays. */
    async stopCopy() {
      await drive.stop();
      return { notice: "No copy is kept from now on. What was copied is still where it was.", state: api.state() };
    },

    /** Copies now whatever the copy hasn't got. */
    copyNow() {
      drive.pass();
      return { state: api.state() };
    },

    /** Whether recordings go in the copy. */
    copyRecordings(wanted) {
      drive.setRecordings(Boolean(wanted));
      return { state: api.state() };
    },

    /** Comes back when the copy has everything, for the app's checks of itself. */
    async whenCopied() {
      await drive.pass();
      return drive.now();
    },

    // The library in Google Drive.

    /** What there is in Google Drive for the library, for the pilot to decide on: whether another
     *  computer keeps its library there already (`there`), and whether Drive has brought enough of
     *  it down to open (`ready`). `mine` is what this computer's own library holds. On a Mac, this
     *  is the first look inside Drive's folder, which macOS may ask the pilot about. */
    async lookInDrive(folder) {
      if (!drive.now().found.some((one) => one.folder === folder)) return { problem: "That isn't where Google Drive is on this computer." };
      if (driveHolds()) return { problem: "Your library is in Google Drive already." };
      const place = join(folder, libraryName), there = existsSync(place);
      if (!there && insideDrive()) return { problem: insideDriveProblem() };
      let mine = { files: 0, recordings: 0, bytes: 0 };
      try {
        if (!library.away) mine = await measure(library.root);
      } catch {}
      return { place, there, ready: there && existsSync(join(place, "dashboard.json")), mine: { ...mine, size: bytes(mine.bytes), tracks: library.tracks.length } };
    },

    /** Moves the library into a folder of its own in Google Drive and uses it from there. */
    async moveLibraryToDrive(folder) {
      if (!drive.now().found.some((one) => one.folder === folder)) return { problem: "That isn't where Google Drive is on this computer." };
      if (job) return { problem: "Wait for what is being made to finish first." };
      if (library.away) return { problem: library.whyAway() };
      if (driveHolds()) return { problem: "Your library is in Google Drive already." };
      const place = join(folder, libraryName), from = library.root;
      if (existsSync(place)) return { problem: "Another computer keeps its library in your Google Drive already. Use that one instead.", state: api.state() };
      if (insideDrive()) return { problem: insideDriveProblem(), state: api.state() };
      const usual = !fixed && !config().library;
      if (drive.copiesToDrive()) await drive.stop();
      let moved;
      try {
        moved = await working("Moving your library into Google Drive", (progress) => moveFolder(from, place, { progress, trash: (path) => library.trash(path) }));
      } catch (error) {
        log(`Moving the library into Google Drive: ${error.stack ?? error.message}`);
        return { problem: `Your library couldn't be moved into Google Drive: ${error.message}. Nothing was changed, and it is still in ${from}.`, state: api.state() };
      }
      if (moved.problem) return { ...moved, state: api.state() };
      await useLibrary(place, usual);
      const left = moved.how === "copied" ? (moved.trashed ? ` The library as it was on this ${mac ? "Mac" : "PC"} is in ${bin}, in case it is wanted.` : ` The library as it was on this ${mac ? "Mac" : "PC"} couldn't be sent to ${bin}, and is still in ${from}.`) : "";
      return { notice: `Your library is in Google Drive now. Drive for desktop uploads it by itself.${left}`, state: api.state(), moved: true };
    },

    /** Uses the library another computer keeps in Google Drive. This computer's own library stays
     *  where it is. */
    async useLibraryInDrive(folder) {
      if (!drive.now().found.some((one) => one.folder === folder)) return { problem: "That isn't where Google Drive is on this computer." };
      if (job) return { problem: "Wait for what is being made to finish first." };
      const place = join(folder, libraryName);
      if (!existsSync(join(place, "dashboard.json"))) return { problem: "Google Drive hasn't brought the library down from your other computer yet. Give it a few minutes and try again.", state: api.state() };
      const usual = !fixed && !config().library;
      if (drive.copiesToDrive()) await drive.stop();
      await useLibrary(place, usual);
      return { notice: "This computer uses the library in Google Drive now.", state: api.state(), moved: true };
    },
  };

  /** True when the library is the one kept in Google Drive, and is there. */
  function driveHolds() {
    return drive.now().library.inDrive && !library.away;
  }

  /** True when the library is some other folder in Google Drive: the copy an older version kept
   *  there, chosen with Use another folder, say. That isn't moved: it could be a copy, and the
   *  computer with the tracks has to go first. */
  function insideDrive() {
    return !drive.now().library.inDrive && (isInDrive(library.root) || driveHolding(library.root, drive.now().found) !== null);
  }

  const insideDriveProblem = () => `Your library here is a folder in Google Drive already (${library.root}), so it isn't moved. Press Keep my library in Google Drive on the computer that has your tracks first, then here, to open that library.`;

  /** Turns to the library in a folder from now on. A copy started on a folder (`--root`) remembers
   *  nothing of it. Otherwise this copy remembers it, and when the library was in the usual place,
   *  word is left there, so the other copies of the app on this computer find it as well. */
  async function useLibrary(place, usual) {
    if (!fixed) {
      setConfig({ library: place });
      try {
        if (usual) pointTo(place);
      } catch (error) {
        log(`Leaving word of where the library is: ${error.message}`);
      }
    }
    library.use(place);
    summaries.clear();
    await api.refresh();
  }

  // Only a copy that is trying itself out can stand a page of its own in for YouTube's service.
  if (quiet) api.useCountsStandIn = (address) => counts.useStandIn(address);
  if (quiet) {
    api.useMusicStandIn = (address) => music.useStandIn(address);
    api.openedForMusic = () => openedForMusic;
  }

  summariseAll();
  drive.start();
  return api;
}
