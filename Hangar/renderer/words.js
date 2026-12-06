// What the app says: the words that differ between a Mac and Windows, and the longer pieces of
// writing (the tools on the first screen, the welcome note, the walk-through).

export const mac = window.hangar?.platform === "darwin";

/** Where deleted things go, and the program that shows folders, as this kind of computer calls them. */
export const bin = mac ? "the Trash" : "the Recycle Bin";
export const Bin = mac ? "Trash" : "Recycle Bin";
export const fileBrowser = mac ? "Finder" : "Explorer";
export const computer = mac ? "Mac" : "PC";
export const moviesFolder = mac ? "Movies" : "Videos";

/** A key combination as this kind of computer writes it: keys("cmd", "S") is ⌘S or Ctrl+S. */
export function keys(...parts) {
  const names = mac
    ? { cmd: "⌘", shift: "⇧", alt: "⌥", delete: "⌫", left: "←", right: "→", up: "↑", down: "↓" }
    : { cmd: "Ctrl", shift: "Shift", alt: "Alt", delete: "Backspace", left: "←", right: "→", up: "↑", down: "↓" };
  // A Mac writes ⇧⌘M, Windows Ctrl+Shift+M.
  const order = mac ? ["alt", "shift", "cmd"] : ["cmd", "alt", "shift"];
  const modifiers = order.filter((one) => parts.includes(one)).map((one) => names[one]);
  const rest = parts.filter((one) => !order.includes(one)).map((one) => names[one] ?? one);
  return mac ? modifiers.join("") + rest.join("") : [...modifiers, ...rest].join("+");
}

export const season = "RaceGOW6";

/** Planned, not built yet. Each is marked "Coming soon" where it will live. */
export const comingSoon = {
  anyFootage: {
    title: "Video Creator for any footage", icon: "filmStack",
    detail: "The same clipping, lap timer and music for any FPV footage, without a race series or an entry form. For now, the Video Creator under RaceGOW takes any recording: make a group for it.",
  },
};

/** One tile on the first screen. */
export const tools = {
  videoCreator: {
    title: "Video Creator", icon: "film", soon: null,
    summary: "For each track in the series: time your laps on the recording, put the timer and music on, make the videos, and fill in the entry form.",
  },
  leaderboards: {
    title: "Leaderboards", icon: "listNumber", soon: null,
    summary: "Every entry on each track as the series has it, with yours picked out, next to your own best times.",
  },
  anyFootage: {
    title: "Video Creator", icon: "filmStack", soon: comingSoon.anyFootage,
    summary: "Clip a flight, time its laps and add music, without a race series or an entry form.",
  },
  garage: {
    title: "Garage", icon: "quad", soon: null,
    summary: "Every drone you own, each with its own page: its parts and where to buy them at today's price, its rate profiles, radio and video, batteries, spares and wishlist; and every flight from its blackbox logs, with its tunes and health.",
  },
  upload: {
    title: "Upload", icon: "upload", soon: null,
    summary: "Send any video to YouTube, Shorts, TikTok or Instagram, through each site's own upload page, with the words for it written for you.",
  },
  betaflight: {
    title: "Betaflight", icon: "chip", soon: null,
    summary: "Betaflight's own app, here in the Hangar: plug a flight controller in to set it up, tune it and flash it. It is always their newest release.",
  },
  blackbox: {
    title: "Blackbox Explorer", icon: "trace", soon: null,
    summary: "Betaflight's own log viewer, here in the Hangar: open a blackbox log from the flight controller or its card, and see the gyro, the sticks and the motors through the flight, beside its video if you have it. It is always their newest release.",
  },
  rates: {
    title: "Rates", icon: "curve", soon: null,
    summary: "Your rates as curves, and the same feel in another rate type: Betaflight, Actual, Quick, KISS or Raceflight. Paste them from Betaflight's CLI and get the lines to paste back.",
  },
  osdFont: {
    title: "OSD font", icon: "glyph", soon: null,
    summary: "For an analog whoop: the letters, icons and boot logo its OSD draws with, changed dot by dot or made from a picture, starting from one of Betaflight's fonts, and saved for Betaflight's Font Manager to put on the whoop.",
  },
  elrsFlasher: {
    title: "ExpressLRS Web Flasher", short: "ExpressLRS Flasher", icon: "bolt", soon: null,
    summary: "ExpressLRS's own flasher, here in the Hangar: update a transmitter module, a receiver or a backpack over USB or through the flight controller.",
  },
  elrsConfigurator: {
    title: "ExpressLRS Configurator", icon: "antenna", soon: null,
    summary: "The full Configurator, fetched and kept up to date for you: flashing over WiFi, and building firmware yourself. It opens in a window of its own.",
    about: "for flashing over WiFi and building firmware yourself",
  },
  edgetxCompanion: {
    title: "EdgeTX Companion", icon: "radio", soon: null,
    summary: "Set your radio up on the computer: its models, mixes, switches, telemetry and screens, tried out in a simulator, then written to it. Fetched and kept up to date for you.",
    about: "for setting a radio up on the computer: its models, mixes, switches, telemetry and screens, tried out in a simulator, then written to the radio, with a backup of it all. It also updates the radio's firmware and what is on its SD card",
    tip: "For a RadioMaster TX15 Max, choose the RadioMaster TX15 as the radio in Companion's settings. Its firmware is written from Companion's Radio menu, with a USB-A to USB-C cable, and it is updated differently from older radios.",
    guide: { title: "Updating a TX15", address: "https://manual.edgetx.org/installing-and-updating-edgetx/updating-your-stm32h7-radio" },
    // What carries over, beside the radio's backups (renderer/views/radio.js).
    keeps: [
      "Updating Companion keeps its settings and radio profiles. A newer version family, such as 3.0, takes them from the one before the first time it opens, and the one before stays.",
      "Writing new firmware leaves the models and settings on the radio's card as they are. Before it writes new firmware, Companion backs up the radio's firmware into the same folder as the card's backups, unless you untick that.",
    ],
    changes: {
      title: "WHAT YOU CAN CHANGE ON A TX15 MAX",
      items: [
        ["The touch screen.", "On the radio itself: its theme, and each model's top bar and screens, with their layouts and widgets. New themes and widgets are folders added to THEMES and WIDGETS on its card."],
        ["The switches' lights.", "The colours of the six customizable switches, on and off, for each model: in Companion under the model's Setup, Customizable Switches, or on the radio under Model Setup."],
        ["The gimbals' lights.", "The ring round each gimbal is lit by a script from SCRIPTS/RGBLED on the card, which a model's special function RGB leds runs. EdgeTX's SD card content has some: gimbal.lua lights each ring as its stick moves, and there are plain colours."],
      ],
    },
  },
  radioBackups: {
    title: "Radio backups", icon: "copies", soon: null,
    summary: "Everything on your radio's SD card, its models and settings with its screens, themes, scripts and sounds, copied whenever it is plugged in with USB Storage chosen.",
  },
  batteryTester: {
    title: "Batteries", icon: "battery", soon: null,
    summary: "Your 1S packs by their numbers: each charge on your WhoopStor kept with its pack, with what went in and the pack's resistance, so the tired ones stand out.",
  },
};

/** The first screen lays the tools out by suite: what a set of tools is for. */
export const suites = [
  {
    title: "RaceGOW",
    summary: "The whoop racing series judged from video. One entry for each track: your fastest three laps in a row.",
    tools: ["videoCreator", "leaderboards"],
    links: [["racegow.com", "home"], ["Tracks", "tracks"], ["Submissions", "submissions"], ["Leaderboards", "leaderboards"]].map(([title, page]) => ({ title, address: `https://www.racegow.com/${page}` })),
  },
  {
    title: "Firmware & setup",
    summary: "The flight controller's and the radio link's own tools, your rates and your OSD font. Betaflight, its Blackbox Explorer and ExpressLRS's tools are theirs, not FPV Hangar's: open source projects, each kept current from its own site.",
    tools: ["betaflight", "blackbox", "rates", "osdFont", "elrsFlasher", "elrsConfigurator"],
    links: [{ title: "betaflight.com", address: "https://betaflight.com/" }, { title: "expresslrs.org", address: "https://www.expresslrs.org/" }],
  },
  {
    title: "Radio",
    summary: "For a RadioMaster TX15 Max or any radio that runs EdgeTX: its own setup program, and a backup of its card each time it is plugged in. Companion is EdgeTX's, not FPV Hangar's: open source, and kept current from its own Releases page.",
    tools: ["edgetxCompanion", "radioBackups"],
    links: [
      { title: "edgetx.org", address: "https://edgetx.org/" },
      { title: "Manual", address: "https://manual.edgetx.org/" },
      { title: "Updating a TX15", address: "https://manual.edgetx.org/installing-and-updating-edgetx/updating-your-stm32h7-radio" },
    ],
  },
  { title: "Any footage", summary: "For flying that isn't part of a series.", tools: ["anyFootage", "upload"], links: [] },
  { title: "Batteries", summary: "Your packs, and which of them still hold up.", tools: ["batteryTester"], links: [] },
];

/** The sidebar down the left of every page lists the tools that can be opened, by suite. The last
 *  two suites share a heading, as each has only one tool to open so far. */
export const sideGroups = [
  { title: "RaceGOW", tools: ["videoCreator", "leaderboards"] },
  { title: "Drones", tools: ["garage"] },
  { title: "Firmware & setup", tools: ["betaflight", "blackbox", "rates", "osdFont", "elrsFlasher", "elrsConfigurator"] },
  { title: "Radio", tools: ["edgetxCompanion", "radioBackups"] },
  { title: "Footage & batteries", tools: ["upload", "batteryTester"] },
];

/** What a new pilot needs to know, written once. The welcome note shows it the first time the app is opened. */
export const readMeFor = (mac) => ({
  summary: "A hangar of tools for FPV pilots. The first one is the Video Creator: lap times, finished videos with the timer and music on them, and race entry forms, straight from your goggle recordings. Right now it is set up for the RaceGOW whoop series.",
  sections: [
    {
      title: "Getting started",
      items: [
        ["step", `Answer the two questions the app asks first: your pilot name, and whether you fly ${season}. If you do, it finds your registration number on the series' pilot list. Both go on every timer and video and into the entry form, and both can be changed in Pilot & settings.`],
        ["step", `On the first screen, open Video Creator, under RaceGOW. If you fly ${season} its open tracks are there already. Otherwise press New group, name it, then name the race and give its date. Press Add clips and choose your recordings, or drop them onto the race's page.`],
        ["step", "Press Mark laps on a clip. A recording you add by itself opens there straight away. Step to the frame where you cross the start/finish gate and press M. Do that for every crossing, then press Done, which saves it."],
        ["step", "Press Make 16:9 video for YouTube, or Make 9:16 video for Shorts, TikTok and Reels. Markers & music lets you add a song, put one of its drops on the start gate, and choose where the video starts and ends."],
        ["step", "Press Upload beside a finished video and choose where it goes: YouTube for the 16:9 video, and YouTube Shorts, TikTok or Instagram for the 9:16. TikTok's and Instagram's own upload page opens in the app with your video in it. YouTube's opens in your own browser, since Google doesn't let anyone sign in inside an app: drag your video onto it from the app. Either way the title and description, or the caption, are written for that site. Sign in the first time, paste them in, and press the site's own Publish, Post or Share. Paste the video's link back into the app, and the run keeps it: its files list where each video went up. With a YouTube key in Pilot & settings, each run shows its views on YouTube too."],
        ["step", `For a ${season} track, press Submit this run. The YouTube link is already in it if you copied it on YouTube while uploading from the app. The app fills the track's entry form in, and you press Submit on the form yourself.`],
        ["paragraph", "The full walk-through and the editor's keys are in the app under How it works."],
      ],
    },
    { title: "Where your files are", library: true, items: [] },
    {
      title: "Updates",
      items: [
        ["paragraph", `The app looks for a newer version when it opens. When there is one, a yellow update button appears on the first screen. It downloads the new version and swaps it in${mac ? ", and the previous copy goes to the Trash" : ""}.`],
        ...(mac ? [["paragraph", "Keep the app in your Applications folder. From anywhere else it may not be able to replace itself."]] : []),
      ],
    },
    {
      title: "Betaflight, ExpressLRS and EdgeTX",
      items: [
        ["paragraph", "Under Firmware & setup and Radio on the first screen are five tools that are not FPV Hangar's own. They belong to the Betaflight, ExpressLRS and EdgeTX projects, which are open source, and FPV Hangar only brings them to you."],
        ["point", "Betaflight, its Blackbox Explorer and the ExpressLRS Web Flasher open inside the app, from each project's own site. They are always that project's newest release, and they work without a connection once they have been opened."],
        ["point", "Rates and OSD font are FPV Hangar's own. OSD font starts from one of Betaflight's fonts, fetched from Betaflight's own site when you ask for it and kept on this computer after that: the fonts are Betaflight's, and none of them comes with the app."],
        ["point", "When one of them asks which serial port, USB device or Bluetooth device to use, the app shows you the list to choose from."],
        ["point", `The ExpressLRS Configurator is a program of its own. The app fetches it from ExpressLRS's Releases page, checks it against the checksum published there, opens it, and tells you when a newer one is out.${mac ? " It goes in your Applications folder, and updating it sends the copy you had to the Trash." : " On Windows the app starts ExpressLRS's own installer, and you follow that through."}`],
        ["point", `EdgeTX Companion, under Radio, is fetched the same way, from EdgeTX's Releases page, and checked against the checksum GitHub keeps for it there. It sets up a radio that runs EdgeTX, such as a RadioMaster TX15 Max: its models, mixes, switches and screens, tried out in a simulator and then written to the radio. Each version family, such as 2.12, is a program of its own: a newer family goes in beside the one you have, which stays.${mac ? "" : " On Windows the app starts EdgeTX's own installer."}`],
        ...(mac ? [["point", "The first time one of them looks for devices, macOS asks whether FPV Hangar may use Bluetooth. Say yes if you connect to anything that way. USB works either way."]] : []),
      ],
    },
    {
      title: "Your radio's backups",
      items: [
        ["paragraph", "EdgeTX keeps all of a radio's models and settings on its SD card, with its themes, widgets, scripts and sounds. Whenever the radio is plugged in to this computer with USB Storage (SD) chosen on its screen, FPV Hangar copies everything on that card into a folder of its own, in Documents, EdgeTX, backups. Radio backups, under Radio on the first screen, lists them."],
        ["point", "The radio's card is only read. A file that hasn't changed since the last backup is linked to its copy there, so a backup takes little room, and a backup that finds nothing changed isn't kept."],
        ["point", "To put one back, plug the radio in with USB Storage (SD) chosen, delete the RADIO and MODELS folders on its card, and copy the backup's in their place. Or open the backup in EdgeTX Companion with File, Read Models and Settings from SD Path, then write it with Radio, Write Models and Settings to Radio."],
        ["point", "Updating Companion keeps its settings. A newer version family takes them from the one before when it first opens. Writing new firmware leaves the card as it is, and Companion backs up the radio's firmware first, into the same folder."],
      ],
    },
    {
      title: "The Garage",
      items: [
        ["paragraph", "The Garage has every drone you own, whoops, cinewhoops, toothpicks and 5-inches, each with a page of its own. Press Add a drone, name it and say what kind it is. Add it from a Betaflight backup and its board, Betaflight, rate profiles, switches, receiver and video are filled in for you: in Betaflight's CLI tab, type diff all, press Return, then Save to file, and open that file when adding it, or drop it on the Garage's page. A dump works too, but holds only the profiles it was on."],
        ["point", "Build lists what it's built from. Paste the shop's page for any part, and its price and whether it's in stock are read from the shop each time you open the drone's page; Check prices reads them again. A shop that sells several kinds on one page asks which one. A few shops don't let programs read their pages: the link still opens in your browser."],
        ["point", "Rates shows each rate profile in its backup as curves, with the one flown in its newest log, to copy into Betaflight's CLI or open in Rates. Radio and video has what you type about its radio, receiver, video and goggles, with what its backup says: the receiver and video ports, the video channel, failsafe and which switch does what."],
        ["point", "Batteries has the packs it flies, Betaflight's battery alarms, and which of your packs in Batteries are its own. Spares and wishlist keeps what's on the shelf for it, with − as you use one, and what to buy next with its price; Got it puts a bought one on the shelf."],
        ["paragraph", "Betaflight's blackbox keeps a log of every flight on the flight controller. After a heat or a practice, plug the drone in, open Betaflight, and in its Blackbox tab press Save flash to file. Open that file in the Garage, or drop it on the page."],
        ["point", "A log holds every arm since the flash was last erased, across each pack you flew. The Garage splits it into power-ups, one pack each, and asks which whoop and which pack each was. A drone already in the Garage is known by its flight controller, or by its craft name until its first log. A pack whose number is in the file's name is picked for you."],
        ["point", "Each flight shows how long it flew, the throttle, the pack's sag, the motors' noise and how the whoop follows the sticks, how much of the rates you use, and anything alarming. What it says is worst first: orange to look at now, yellow worth knowing, green fine."],
        ["point", "Kept, the log goes in your library's Garage folder, called Whoop Garage, so a library in Google Drive has it on both computers, with each drone's backups and photo. Erase the flash in Betaflight once it is kept, so the next log holds only new flights."],
        ["point", "A whoop's Tune tab has each tune its logs carry, newest flown first: what changed from the tune before, in Betaflight's own words, and how it flew against the last one flown enough to say, by overshoot, delay, buzz and propwash. Copy for the CLI puts every setting of the tune flying now on the clipboard; Go back to this one puts only what differs. Paste them into Betaflight's CLI tab and press Return."],
        ["point", "Make one tune the feel to match, usually the race whoop's, and every other whoop's Tune tab sets itself beside it, says what to try, and copies its rates across. A full backup keeps Betaflight's diff all with the whoop, for the modes, ports and OSD a log doesn't carry, and says whether it still holds the tune it flies now."],
        ["point", "On Build, note each change you make, like new props or a motor swapped, with the day you made it."],
        ["point", "Health compares the whoop with itself, once it has about five flights of ten seconds or more. It follows how much of the work each motor does and how much each one buzzes, flight by flight, and says when one moves: one motor working harder is usually its prop, the back pair the pack sitting further back, one diagonal the props or a crooked motor. After a change you noted, it compares the flights since with the ones before."],
        ["point", "Health also watches every arm, however short, for a motor that stays still while Betaflight tells it to spin, from the motor speeds a log keeps with bidirectional DShot, and for runaway takeoff disarms. It names the motor, where it sits and the arms, and keeps saying so until you note what you did on Build and it spins, or it has spun through five flights. Those arms are ticked to keep when a log is read."],
      ],
    },
    {
      title: "Coming soon", soon: true,
      items: [["paragraph", 'These are marked "Coming soon" in the app and do nothing yet:'], ...Object.values(comingSoon).map((one) => ["point", one.title])],
    },
    {
      title: "Good to know",
      items: [
        ["point", "Flying with a club, or another series? In the Video Creator, press + under the groups on the left for a new group, then New race in its column for each race, with its name and date. Each group has its own name on the timer, its own ID and its own logo, which is its badge on the left. Only RaceGOW's tracks have an entry form: no other race needs one."],
        ["point", "Lap times are as exact as your markers: one video frame, which is about 0.017 seconds at 60 frames a second."],
        ["point", "It has been used most with HDZero recordings (.ts). An .mp4 recording has been tested once. Other formats have not been tried."],
        ["point", `If you fly ${season}, its tracks appear by themselves: each one on the day it opens, with its deadline and, once the series posts it, its entry form. Every track has a form of its own.`],
        ["point", `The app goes online for these things only: to read your Google Form, to check for a newer version, to read what the series publishes if you say you fly ${season} (its pilot list, its schedule, its entry forms and its leaderboards), to watch a track's video on YouTube when you ask it to read the track out of it, to open Betaflight's app, its Blackbox Explorer and the ExpressLRS flasher from their own sites when you open them (what those tools then send is theirs to say), to fetch one of Betaflight's OSD fonts from Betaflight when you start from it, at most once a week, to show TikTok's and Instagram's own upload pages when you upload to them (what you post there, and how, is theirs; YouTube's opens in your own browser), to ask YouTube how many views, likes and comments your runs' videos have, if you give it a YouTube key of your own (only the videos' links go, with the key), to read NCS's and SoundScout's lists of songs when you open Find music, at most once a week, and to fetch a song from NCS when you add it, to read your Liked Songs and the artists you play most if you connect your Spotify (nothing in it is changed), and to look at ExpressLRS's and EdgeTX's Releases pages for a newer Configurator and Companion, once a day for the ones you have and whenever you open their tiles.`],
        ["point", "With two computers, Pilot & settings can keep your library in Google Drive, so both open the same one. It needs Google's own Drive for desktop on each computer: FPV Hangar keeps the library in Drive's folder and Drive uploads it and brings down what the other computer did, so the app itself never signs in to Google or sends your files anywhere."],
        ["point", "Uploading goes through each site's own page, and you sign in on that page, as you would in a browser. FPV Hangar never sees your password and never posts anything: the site's own button does. Each site's sign-in is kept in a corner of the app of its own. Leaving a page while a video is still going up stops it, so the app asks first."],
        ["point", "With the card from your goggles plugged in, a track's page offers the recordings on it. The card is only read."],
        ["point", "It never sends your entry for you. Nothing goes to RaceGOW until you press Submit on the form."],
        ["paragraph", "Something not working? Tell whoever sent you this."],
      ],
    },
  ],
});

/** The read-me for the computer the app is on. */
export const readMe = readMeFor(mac);

/** A short walk through the whole job, from a raw clip to a submitted time. */
export const guide = {
  steps: [
    ["Set up the race",
      `On the first screen, open Video Creator, under RaceGOW. Down the side are your groups, each a series or a club, with their races. ${season}'s tracks appear by themselves, each with its entry form. For anything else, press New group, then New race under it, and give the race its name and date. Press Add clips on the race's page and choose your recordings, or drop them onto the page.`],
    ["Mark the laps",
      `Press Mark laps on a clip. A recording you add by itself opens there straight away. Play or drag to just before a start/finish gate crossing, step to the exact frame with the arrow keys, and press M. The first marker starts lap 1; each later one ends a lap. The lap timer shows over the picture as the 16:9 video will have it, and changes with every marker; the timer button beside the playback speed hides it. To fix one, go to it with the up and down arrows and move it a frame at a time with ${keys("cmd", "left")} and ${keys("cmd", "right")}. Right-click a marker, in the list or on the timeline, to delete it or all of them. The marker keys are Premiere's: M, ${keys("shift", "M")} and ${keys("shift", "cmd", "M")} for the next and previous, ${keys("alt", "M")} to clear one and ${keys("alt", "cmd", "M")} to clear all${mac ? ", and they are in the Markers menu too" : ""}. Press Done, which saves it, and the run appears on the track page, ranked by its best 3 laps in a row. Discard changes leaves without keeping them, and ${keys("cmd", "S")} saves while you carry on.`],
    ["Choose what the video shows",
      `A finished video runs from 3 seconds before lap 1 to 8 seconds after the finish. To change that, open Markers & music on the run and drag the ends of the Video bar, or press I and O on the frames where it should start and end. Press Preview, or P, to watch it as it will be: from its start to its end, with its music, faded out at the end. Play plays the whole clip from wherever the playhead is, and Video start, or ${keys("shift", "I")}, puts the playhead on the frame the video starts on, to play from there while you mark laps or place music. Until lap 1 starts, the timer counts down to it in grey.`],
    ["Add music, if you want it",
      "In Markers & music, pick one of your songs or add one. A song you add is kept in your song library, for every clip on every track, and the marks you put in it stay with it. The app listens to it and lists its drops, the moments it suddenly gets bigger: press On the start gate beside one and the song slides so the drop lands as you cross the gate, then press Space to hear it with the picture. The song lies under the laps with its loudness in yellow and its bass in red, and you can drag it yourself: a drop, or a point you marked with B, catches on a lap marker. The drops the app found are blue and your own marks are pink. Double-click the song to open its sound wave, where it is big enough to mark by eye, plays by itself, and any moment can be put on the start gate. Drag the white ends of the song, or use Music in and Music out, to choose where the music starts and stops. Not sure what to use? Press Find music: songs from your library, your Spotify, NCS and SoundScout (Monstercat's), ranked for the run. It works out the tempos your gates land on the beat at (a lap that lasts a whole number of bars crosses every gate on a bar line) and puts first the songs that last the whole video with a drop on the start gate, and those nearest what you listen to. Each says whether it is free to use, cleared with a SoundScout plan, not cleared, or copyrighted. Use it puts one of your songs on the run with its drop on the start gate. Add to my songs gets an NCS song with the credit NCS asks for, which goes into your videos' descriptions. A SoundScout song is downloaded on its own page there, with a plan, then Add the file brings it in."],
    ["Make the videos",
      "Make 16:9 video is for YouTube. Make 9:16 video is for Shorts, TikTok and Reels. Both carry the timer, your name and ID, the event and track, the race's date, and the music. A RaceGOW track has no date, as it can be flown any day until its deadline. The 9:16 timer is built around your best 3 laps in a row: one big time for the three together, those laps under it, and the others smaller. It keeps clear of the buttons those apps put over a video. An event's logo, chosen in Pilot & settings, goes on its videos: at the head of the timer box on 16:9, and at the top beside your name on 9:16. A short clip or a picture can go before and after every video of an event too, such as a title card or a sign-off: choose them under the event in Pilot & settings, one pair for 16:9 videos and one for 9:16. When a video is made the app asks whether to watch it."],
    ["Check them",
      `Click a run to see its files and open any of them. If there are two versions of something, press Keep only this one on the right one and the other goes to ${bin}. A clip you haven't marked has a ${Bin} button of its own on the track page.`],
    ["Upload",
      `Press Upload beside a finished video in a run's files, or choose it from the menu of the run's video button. The 16:9 video goes to YouTube; the 9:16 video to YouTube Shorts, TikTok or Instagram. TikTok's and Instagram's own upload page opens in the app: sign in the first time, and it is remembered. Your video goes in by itself as soon as the page asks for one, named for the race, your time and you, or drag it onto the page from the left. YouTube's opens in your own browser, since Google doesn't let anyone sign in inside an app: drag your video onto it from the app, or from Show in ${fileBrowser}. The words are written for that site from the run: a title and a description for YouTube, a caption for TikTok and Instagram, with the race and its group, the day, your laps, your name, the song and hashtags. The first of them is on the clipboard: paste it, copy the next with its button, change any of it first if you like, and press the site's own Publish, Post or Share. Lines of your own, such as your gear or your channels, go under On every one, and on the end of everything from then on. Copy the video's link on the site once it is up and bring it back (on YouTube it comes in by itself when you come back to the app; on TikTok and Instagram paste it under Its link), and the run keeps it, with its views on YouTube when you have a YouTube key. On TikTok and Instagram, stay on the page until the site says the video is up: leaving stops it, so the app asks first. If one won't let you sign in inside the app, Use my browser instead opens its page in your own browser, with the video shown in its folder.`],
    ["Submit",
      "Press Submit this run, on a track with an entry form. If you uploaded from the app the link is there already; if the video isn't on YouTube yet, press Upload to YouTube in it. Otherwise paste the link, type your email the first time, since the form asks for one, and look over the answers: the app fills in your handle, number and time, and for the questions it can't know it shows what you answered last time, one line each, with Change beside it. Press Fill in the form, check the Google Form, and press Submit at the bottom of it yourself. The track page then shows what you sent."],
  ],
  notes: [
    "Lap times are only as exact as the markers: one frame, which is about 0.017 seconds at 60 frames a second. A run shows a warning when its markers aren't on exact frames.",
    `A song's tempo and drops are worked out from the song file itself, on your ${computer}, the first time you pick it. The tempo can read as double or half what you would call it. A song whose beat wanders, as a band playing without a click does, gets no beat lines, though its drops are still found. A drop is a guess at what will hit hardest: listen before you trust it.`,
    "Find music says what each song may be used for, as its catalog or label has it. NCS's music is free in your own videos with its credit in the description. SoundScout's (Monstercat's, which was Monstercat Gold) is cleared with a SoundScout plan when it is marked Copyright Safe: Personal for your own accounts, Creator for monetised channels. Anything else from Spotify belongs to its label: YouTube's Content ID and the other sites' own checks recognise it, and claim, mute or block the video, however little of the song is used and why. Connect Spotify in Pilot & settings with an app of your own from Spotify for Developers, which needs Spotify Premium.",
    "Markers exported from Premiere work too. Export a sequence's markers as CSV into the track's csv markers folder, named after the clip. Place those markers while the clip still starts at the very beginning of its sequence.",
    `Saving markers here for a run that had a Premiere export moves that export to ${bin}, so the run isn't timed twice.`,
    "Add clips copies your recordings into the track's Raw files folder and leaves the originals where they were. Putting files in that folder yourself works too.",
    "With the card from your goggles plugged in, the track's page says so and Add from the card lists what is on it, the newest first. The recordings you haven't got from your last day of flying are ticked for you. The card itself is never changed.",
    "Pilot & settings can keep your library in Google Drive, so that your Mac and your PC open the same one. It needs Google's own Drive for desktop on each computer, which does the uploading and brings down what the other computer did. Press Keep my library in Google Drive on the computer that has your tracks first: it moves the library there. Then press it on the other, which opens that same library.",
    "Everything lives in the track's folder: Raw files, csv markers and music go in; landscape and vertical are what gets made. The tracks sit in your library folder, which Pilot & settings shows and can change.",
    "New versions are picked up from Pilot & settings, where Check for updates downloads and installs one in place.",
    "Batteries, on the first screen, keeps your 1S packs by the numbers written on them. With a WhoopStor V3 that has WS3 Unlocked or OpenWS3 on it plugged into this computer's USB, it shows the six ports as they charge, asks which pack is in each, and keeps every charge with its pack: the port, the current, what went in and the pack's resistance, worked out as the charge starts. Start sets each port to 2C for the pack in it and starts the charger; Stop stops it; Cycle test charges, rests, takes each pack down to storage on the charger's own load and back, to see what each takes in and gives back. How a pack is charged stays the charger's own. Each pack is RACE, FUN or RETIRE against your typical pack of its size, by limits you can change, and the Hangar suggests limits from your own calls on your packs. Packs are graded on their charging resistance from cycle tests, whose charges after the first all start from storage after a rest, so packs compare like for like on any port. Power the WhoopStor from its XT60 or barrel socket with DISABLE USB POWER set to YES before plugging it into this computer. If the WhoopStor's USB comes out during a cycle test, the test waits up to 30 minutes for it and picks up where it is. Open a pack for a graph of its charges and cycle tests: the voltage and current over the whole of each. Once a day the Hangar looks at WS3 Unlocked's Releases page and says beside the firmware, and on Home, when a newer version is out; flashing it stays with the project's own instructions.",
    "The same page works with a battery tester board of your own, once there is one: a Raspberry Pi Pico on a board that charges a 1S pack, pulls about 6.5 A from it for 2 seconds to measure how far it sags, and can drain it to measure what it holds.",
  ],
};
