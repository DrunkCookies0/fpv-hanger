# Changelog

Versions are `0.MINOR.PATCH` while the app is young. The middle number goes up when something is added or the way you use the app changes. The last number goes up for fixes only. The number lives in the `VERSION` file.

## v0.38.0 (19 December 2026)

- **RaceGOW6 Tracks 6 and 7 are in 3D**, with their laps. Track 6 has the raised gate flown both ways, the ladder round the tall pole and the corkscrew at the back; Track 7 has its two free-standing rows, the split-S, the ladder and the Immelmann through the double stack. Both were made from the series' own track videos, pipe by pipe against the parts lists, with each gate in the order the flythrough takes it.

## v0.36.0 (6 December 2026)

- **Health now catches a motor that won't spin.** Every arm in a log, however short, is checked for a motor that stays still while Betaflight tells it to spin, from the motor speeds a log keeps with bidirectional DShot. A drone's Health tab names the motor, where it sits on the quad and the arms it stayed still in, and says when it spins again. It keeps saying so until you note what you did about it on the Build tab and it spins, or until it has spun through five flights. A prop strike or a crash that stops a motor for a moment doesn't count, and nor do the two motors turtle mode leaves still.
- Each flight a motor didn't spin in says so in its drone's Flights tab, and those arms are ticked to keep when you read a log, however short, so Health sees them.
- **Runaway takeoff disarms** are on Health too. When a motor that didn't spin caused them, they're named with it; any others say the drone wouldn't take off, with what to check, until it flies again.
- Logs read before this version are checked once you read them again.

## v0.35.0 (6 December 2026)

- **The Garage, for every drone you own.** The Whoop Garage is now the Garage, under Drones in the sidebar, and holds whoops, cinewhoops, toothpicks, 5-inch quads and anything else. Each drone has its own page, the hangar inside the Hangar. **Add a drone** by hand, from its Betaflight backup (diff all or dump, opened or dropped on the page), or from its first blackbox log. A backup fills in its name, board, Betaflight version, receiver and motor protocol, and the drone it came from is known again by its flight controller, so the same quad isn't added twice.
- **Build**: what it's built from, part by part, with the parts a 5-inch has that a whoop doesn't (ESC, antennas). Give each part the link to the shop's page where you'd buy another, and the price and whether it's in stock are read from the shop each time you open the page, or when you press **Check prices**. A part sold in several kinds (props in two colours, motors in two KV) lets you pick yours. The total of everything priced is at the bottom. Some shops won't let a program read their page (GetFPV is one): the page says so, keeps the last price it found, and the link still opens in your browser. Add a photo of the drone, and other parts that aren't on the list.
- **Rates**: every rate profile in its backup, as curves and the numbers Betaflight shows, with which one the backup was on and which one its newest log flew. **Copy for the CLI** puts a profile's lines on the clipboard, and **Open in Rates** takes it to the Rates page.
- **Radio and video**: your radio model (named from your radio's newest backup), the link, video system, channel and goggles, and from its backup the receiver and its port, the video port, the failsafe and which switch does what, drawn as where each mode sits on its switch.
- **Batteries**: the packs it flies, ticked from your packs in Batteries, each with its RACE, FUN or RETIRE status, and the ones flown on it in its logs. Betaflight's battery settings from its backup are shown, and if it counts against a different pack size from the one you fly, the CLI line to fix it.
- **Spares and wishlist**: what you have on the shelf for it, counted down as you use them, and what to buy next with its shop's page, price and stock. **Got it** moves a wishlist item onto the shelf.
- **Each drone's page has a Tune tab.** Every blackbox log carries the tune it flew, so each change of tune is noticed by itself: the tunes are listed newest flown first, each with what changed from the one before in Betaflight's own words (Damping 1.00 → 1.10, Roll rate 290 → 350 °/s), and how it flew against the last tune flown enough to say: overshoot, delay, motor buzz and propwash.
- **Copy for the CLI** puts every setting of the tune it flies now on the clipboard, ready to paste into Betaflight's CLI tab, and **Go back to this one** only what differs from an older tune.
- **The feel to match**: make one tune, usually the race whoop's, the one the others should answer the sticks like. Every other drone's Tune tab sets itself beside it, says what differs and what to try, and copies its rates across.
- **A full backup**: paste Betaflight's diff all, or open one saved from the CLI tab, and it is kept with the drone in your library, for the modes, ports and OSD a log doesn't carry. It says whether it still holds the tune the drone flies now, and copies it back ending with save.
- A flight's Tune tab now names its gyro filters on Betaflight 4.3 and newer, and logs kept before this version have their tunes read from their files.
- Photos and backups go in the Whoop Garage folder in your library, as logs do, so they're on both computers with a library in Google Drive. The prices last found are kept on each computer, not in the library. Reading a price asks the shop for its page as a browser would and sends nothing of yours.

## v0.34.0 (19 November 2026)

- **Each whoop's page in the Whoop Garage has two new tabs, Build and Health,** beside its flights.
- **Build**: what the whoop is built from. The board, Betaflight, the motor protocol, the receiver and the loop are filled in from its newest log, and you type the frame, motors, props, camera, lead and weight. Note each change you make (new props, a motor swapped, the pack moved) with its day, and see how long it has flown since.
- **Health** compares the whoop with its own earlier flights. It charts how much of the work each motor does and how much each one buzzes, flight by flight, with a line at each change you noted, and says what to check when one moves. One motor working harder points at its prop or the motor, the back or one side at where the pack sits, and one diagonal at the props or a motor that isn't straight. After a change, it compares the flights since with the ones before.

## v0.33.0 (19 November 2026)

- **The Whoop Garage**, a new section in the sidebar: your whoops, and every flight from their blackbox logs with the whoop and the pack it was flown on. After a heat or a practice, save the blackbox in Betaflight (Blackbox tab, Save flash to file) and open the file here, or drop it on the page.
- A log is split into **power-ups**, one pack each, and each arm in them. Say which whoop and which pack each power-up was: a whoop already in the Garage is known by its flight controller, and a pack whose number is in the file's name (track4-014.bbl) is picked for you. Short arms, a hop on the bench or a crash at take-off, are left out unless you tick them.
- **Each flight** has four tabs. **Overview**: how long it flew, the throttle, the lowest voltage, the motor buzz, the overshoot, how much of the yaw rate you used, what it says worst first, and the throttle and the pack over the whole flight. **Tune**: each motor's buzz, the D term and gyro noise, the noise before and after the filters by frequency, which lines move with the motors and which stay put, the step response on each axis, each motor's work, and the PIDs, filters and sliders in the log. **Rates**: each axis's rates as Betaflight shows them, how much of each you used and how often at full stick, with **Open in Rates**. **Battery**: the voltage before arming, as it took off, at its lowest and at the end, the sag at full motor and on punch-outs, the pack's grade and charging resistance from Batteries, and its other flights.
- Change a flight's pack on its page, take a flight out, or rename a whoop on its own page. **Show the log in Finder** opens it in Betaflight's Blackbox Explorer.
- Kept logs go in a Whoop Garage folder in your library, so a library in Google Drive has them on both computers. The Hangar reads them itself, and nothing of yours is sent anywhere.

## v0.32.0 (13 November 2026)

- **OSD font**, under Firmware & setup, for an analog whoop's OSD (the MAX7456 or AT7456E chip on most whoop boards). Every letter, number and icon it draws, and the logo it shows as it starts, comes from a font of 256 little pictures, 12 dots by 18, each dot white, black or see-through. Start from one of Betaflight's own ten fonts, fetched from Betaflight's site the first time, from one you saved, or from a .mcm file.
- See all 256 pictures at once and pick one to change: paint it dot by dot, clear it, swap its white and black, give its white a black outline, or move it a dot. Each says what Betaflight draws it for: the battery, RSSI, link quality, the timers, the crosshair and so on. **Undo** takes changes back.
- **Take from Betaflight's** other fonts: one picture, a set such as the battery icons, all the letters and numbers, or everything but the logo, so you can have one font's numbers with another's icons.
- **The boot logo**, 288 by 72 dots, painted on like the rest, or made from a picture: it is fitted in, light parts become white and dark parts black, a plain background round it becomes see-through, and the white gets a black outline. Or take Betaflight's own logo back.
- **In the goggles** shows the font over a picture like a whoop's camera, flying with the usual numbers or starting up with the logo.
- **Save** keeps it in an OSD fonts folder in your library as a .mcm file. Putting it on the whoop is done in Betaflight's own Font Manager, in the OSD tab: Open Font File, choose it, Upload Font. The page lists the steps and shows the file in its folder. Betaflight's fonts aren't part of the Hangar: they come from Betaflight when you ask for one.
- **Blackbox Explorer**, under Firmware & setup: Betaflight's own log viewer, here in the Hangar beside Betaflight's app. Open a blackbox log from the flight controller or its card and see the gyro, the sticks and the motors through the flight and its noise, beside the flight's video if you have it. It comes from Betaflight's own site each time, so it is always their newest, and works without a connection once it has been opened.
- **Rates**, under Firmware & setup: your rates as curves, how fast the whoop is asked to turn at each point of the stick, and the same feel in any of Betaflight's five rate types: Betaflight, Actual, Quick, KISS and Raceflight. Type them in as Betaflight's app shows them, or paste what Betaflight's CLI prints for diff all and pick the rate profile. The other type's numbers are the nearest its curve can come to yours, matching your fastest turn, and the page says how near that is anywhere on the stick: some types can't take the shape of others exactly. **Copy the lines** puts the lines for Betaflight's CLI on the clipboard, for the rate profile they came from, ending with save.
- **A newer WS3 Unlocked for your WhoopStor shows on Batteries and Home.** Once the WhoopStor says which firmware it has, the Hangar looks at WS3 Unlocked's Releases page on GitHub, at most once a day. Beside the firmware at the top of Batteries it says "the newest", or the newer version and its date as a link to its release notes. Home's Batteries card says so too, even with the charger unplugged. The Hangar never flashes the charger: the release notes say how. It only reads the project's public page and sends nothing of yours.
- **A cycle test carries on if the WhoopStor's USB comes out.** Knock the cable or unplug the hub and the charger goes on with its step by itself, as it always has; now the test waits for it too, for up to 30 minutes. Batteries, Home and the sidebar say the USB is out, with Connect again and Stop the test. Plug it back in and the test picks up where it is: what went in or came out while it was out is worked out from the readings either side, and the step says how long the USB was out. A command the Hangar was sending waits and goes once it's back. If the charger was restarted meanwhile, the test stops, as what it did then isn't known.
- **A graph of each charge and cycle test.** Open a pack in Your packs and its latest graph is at the top: the voltage, and under it the current, over the whole charge or the whole cycle test, rests and all, with each charge and each way down marked with what went in and came out. Point at it (or pick it and use the arrow keys) for the readings at that moment. **Graph** beside any other of its tests shows that one. Each port on the WhoopStor also shows a little line of its pack's voltage while it charges or runs a cycle test. A reading is kept every 10 seconds of a charge and every 15 seconds of a cycle test, so earlier charges have no graph.
- **RACE, FUN and RETIRE from charges measured the same way.** A pack's charging resistance is graded only from cycle tests now: each charge after the first starts from storage after a 5-minute rest, at 2C, so packs compare like for like. Before, a pack's latest charge of any kind counted, and each port's share was worked out from charges unlike each other, so a top-up from nearly full (about 25% low) made a port look better than it is and some packs got the wrong status. Measured this way your ports read alike, so no port is allowed for. **Charging** in Your packs shows the reading a pack is graded on; one with only plain charges shows its latest in grey and says a cycle test will grade it. A step a stopped test was on no longer counts as a whole charge or a whole way down.
- **A cycle test the WhoopStor stops by itself says why**: its input too low, too hot, or stopped at its own button, in place of only "stopped".
- **A pack is in one port at a time.** Give a port a pack that another port with a pack in it already has, and it comes off that port, which asks for its number again; a note at the top says so. Each port's **Change** is a button you can see now, not grey words. A number changed after a cycle test has started goes with that test's results, and a cycle test kept without a pack can be given one in Recent charges.

## v0.29.0 (7 November 2026)

- **A new look, with the tools down the left of every page.** Home and every tool are in a sidebar, by suite: RaceGOW, Firmware & setup, Radio, and Footage & batteries, with Pilot & settings and How it works at its foot. It stays while you mark laps, look at a track in 3D or use Betaflight, so any tool is one press away from anywhere. Going to another tool from the marker editor keeps your work, as Done does. The Video Creator's own rail keeps its groups; its way back, Pilot & settings and How it works are in the sidebar now.
- **Live, at the foot of the sidebar.** While the WhoopStor charges or runs a cycle test, a card shows each port's pack and how full it is, what it is doing and for how long; press it to open Batteries. A video being made shows there with its percentage, in place of the bar that sat at the foot of the window, and so does the copy in Google Drive while files go across. Beside Batteries the sidebar says which step of a cycle test it is on (1/4) or how many packs are charging, and beside Video Creator how far the video has got.
- **The WhoopStor is followed from when the app opens**, if it is plugged in, not only once Batteries has been opened, so its charges are kept and show in the sidebar wherever you are.
- **Find**: press ⌘K (Ctrl+K on Windows), or the box at the top of the sidebar, and type part of a tool's name, a track's or a pack's number. Return opens the one picked out, and a pack opens on Batteries with its tests showing.
- **Home** shows what is running: the WhoopStor's cycle test with its steps, and each port's pack with its status, voltage and current, with Open Batteries and Stop. Below that is a card each for RaceGOW (your latest races, and the next deadline), your packs (how many are RACE, FUN and RETIRE, and which haven't been charged on the WhoopStor yet) and the firmware, setup and radio tools.
- **Batteries** says at its head whether the WhoopStor is connected. Each port shows its pack's number first, with its status beside it, then the voltage, current and resistance, and a bar for how full the pack is by its voltage, six ports to a row in a wide window. **Your packs** can be narrowed to RACE, FUN or RETIRE, or to one size. FUN is now blue and RETIRE orange, everywhere.
- A copy of the app run without a window, for a picture or a check, never connects to a real WhoopStor, which may be in the middle of a test.
- **Batteries**, a new section on the first screen, for your 1S packs by the numbers written on them: 001, 002 and on. **Add packs** fills in the next number.
- **Your WhoopStor V3**, with WS3 Unlocked or OpenWS3 on it, can tell the Hangar what its ports are doing. Plug its USB-C into this computer and the page shows the six ports as they charge: each pack's voltage and current and what has gone in. Each port with a pack in it asks which pack it is: type its number and press Return (9 is 009). A number not seen before is a new pack, the size and make of the last one added, which **Change** in its row can put right. A port remembers its pack until it has been seen empty, so a pack left in through a stopped run, or the app opened again, isn't asked about again. Power the WhoopStor from its XT60 or barrel socket with DISABLE USB POWER set to YES before plugging it into this computer, so only data passes over the USB-C.
- **Start and Stop** on the page. Put the packs in, give each its number, and press Start: it shows what each port will do, sets each port to 2C for the pack in it (0.6 A for a 300 mAh pack, 0.9 A for a 450, never more than 2C, at most 1.3 A), and starts the charger. A port with no number yet charges at the charger's own current. Once the run is stopped, the ports go back to the charger's own current. Stop is always taken. A port charging a pack above 2C says so. These are the firmware's own commands, taken as its buttons would be: how a pack is charged stays the charger's.
- **Cycle test…**, beside Start: each named pack charges to full at 2C, rests 5 minutes with the charger stopped, goes down to storage on the charger's own load (an 18 ohm resistor on each port, about 0.2 A), and does it again for a second cycle if you choose two, so the packs end at storage. LiHV goes between 4.35 V and 3.85 V; with the charger set for LiPo, between 4.20 V and 3.80 V. What each charge puts in is measured; what the load takes out is worked out from the voltage across it. Each pack keeps the result, with where it settled in each rest, and its row says what it took in and gave back. The Hangar starts each step itself, so it stays open and keeps the computer awake meanwhile, and at the end it puts the charger back as it was.
- **RACE, FUN or RETIRE** for each pack, in its row and in its port while it charges: RACE to take to a race, FUN for flying about where sag hardly matters, RETIRE for the ones not worth flying at all. Each measure is against your typical pack of its size: its charging resistance (or sag, on the tester board) and its capacity (from the cycle test, or the tester's full test). It starts with RACE up to 15% above typical resistance and at least 90% of typical capacity, and FUN up to 60% above and at least 70%. **Change the limits…**, at the head of the page and under Your packs, sets your own. Give packs **your own call** (Race, Fun or Retire, from flying them) and it suggests the limits that agree with you best. Once packs have been charged on more than one port, the Hangar learns how much each port's plug and lead add and takes that off, so packs on different ports compare; until then, a pack is only compared with others read on the same port. It needs three packs of a size first. Fixed limits don't do it: the same pack reads differently with the charge rate, how full it is and the port.
- **Each pack's resistance**, worked out by the Hangar as its charge starts, from how its voltage rises as the WhoopStor brings the current up over the first 8 seconds. It includes the port's own plug and lead, and the ports differ, so compare packs on the same port and at the same current.
- **Every charge is kept with its pack** when it is full, or pulled out: the port, the current and what it is for that pack (0.3 A on a 300 mAh pack is 1C), the target voltage, what went in, the resistance, and the start of the charge reading by reading, so the resistance can be worked out again later. **Recent charges** lists them, and asks about any whose pack wasn't said. Each pack's row shows its latest resistance and the port it was on, and says when it has risen since its first on that port.
- **Your own battery tester board**, once there is one, is on the same page: a Raspberry Pi Pico on a board that charges a 1S pack, pulls about 6.5 A from it for 2 seconds to measure how far it sags, and can drain it to measure what it holds. Its sag test goes into the pack's grade too.
- What the page keeps lives in your library (in `hangar.json`), so a library in Google Drive has it on both computers. The app's page may reach two devices by themselves, the WhoopStor and the tester, each picked by its USB maker number. Nothing else is opened.

## v0.28.0 (2 November 2026)

- **The timer counts down to lap 1.** From the start of a video until you cross the start gate, the big time counts down in grey, where it used to wait on 0:00.000. With 5 seconds before lap 1, it starts at 0:05.000. It shows in Markers & music and on 16:9 and 9:16 videos. Make a video again to get it.
- **Video start**, in Markers & music beside Preview, puts the playhead on the frame the finished video starts on, so you can play from there while you mark laps or place music. Shift+I does the same. If the clip is playing, it carries on from there, and a preview starts again.
- Video start and Preview work as soon as the video's start is known: when the start gate is marked, or you have set a start. Preview used to stay off until a lap was marked. Until the video's end is known too, Preview runs on to the end of the clip.
- A marker pressed during a Preview moves the end of the preview, as it moves the end of the video, and the music stays as the video will have it. A preview used to stop where the video ended when it was started, and its music lost its fade.

## v0.27.0 (25 October 2026)

- **Radio**, a new section on the first screen, with **EdgeTX Companion**: EdgeTX's own program for setting a radio up on the computer, such as a RadioMaster TX15 Max. It has the radio's models, mixes, switches, telemetry and screens, a simulator to try them in, and a backup of it all, and it writes them to the radio and updates its firmware and what is on its SD card. For a TX15 Max, choose the RadioMaster TX15 as the radio in Companion's settings.
- The app fetches Companion as it fetches the ExpressLRS Configurator: from EdgeTX's Releases page, checked against the checksum GitHub keeps for it there, and once a day it looks for a newer one. On a Mac it goes in your Applications folder; on Windows the app starts EdgeTX's own installer. Each version family, such as 2.12, is a program of its own, as EdgeTX makes it: a newer family goes in beside the one you have, which stays, and a newer version of the same family takes its place.
- Its sheet has a link to EdgeTX's page on updating a TX15, which is updated differently from older radios, and the Radio section has links to edgetx.org and EdgeTX's manual.
- **Radio backups**, beside Companion. Whenever your radio is plugged in to this computer with USB Storage (SD) chosen on it, the app copies everything on its SD card into a folder of its own in Documents, EdgeTX, backups. EdgeTX keeps all of a radio's models and settings on that card, with its themes, widgets, scripts and sounds. The settings and models are copied first. A file that hasn't changed since the last backup is linked to its copy there, so a backup takes little room, and a backup that finds nothing changed isn't kept. The radio's card is only read.
- The backups' sheet lists them, backs the radio up again with **Back up now**, and says how to put one back: in place of the card's RADIO and MODELS folders, or opened in Companion with Read Models and Settings from SD Path and written with Write Models and Settings to Radio.
- Companion's sheet says when the radio was last backed up, and what carries over: updating Companion keeps its settings, a newer version family takes them from the one before, and writing new firmware leaves the models and settings on the card as they are. It also says where to change a TX15 Max's touch screen, the lights of its six switches and the rings round its gimbals.
- The app makes Documents, EdgeTX, backups when it puts Companion in place or opens it. Companion backs up the radio's firmware there before writing new firmware, and stops without writing it when that folder isn't there.

## v0.26.0 (25 October 2026)

- RaceGOW6 Track 3 is in the Hangar. Open **Track in 3D** on Track 3: its 20 sections, made from the series' video, with the parts lists the video shows (Start/Finish 3, 3 Lower Gates 6, 3 Wide Gap and Flag 6, 2 High Gate 3, Single Gate 2), and the lap as the video talks it through: through the start gate, left through the middle bottom gate and back through the first, up through the three-wide gap, through the two-high gate to the back, a right corkscrew back through the single gate, right through the third bottom gate, up and over back through the three-wide gap, round the back and through the two-high gate backwards, round the pole and over the whole structure, down through the three-wide gap again and round the start gate into the next lap. The video leaves the end to the pilot (over or round the gate); this is one way of it.
- **Read the pipes from the video** gets past YouTube's adverts. An advert before the video could last longer than the reader waited (Track 3's was 2 minutes 42 seconds), and it gave up with "It didn't start playing". It now presses YouTube's own Skip button when YouTube offers one, waits out the rest for up to five minutes, and says it is waiting for an advert. The hidden window the video plays in is no longer slowed down, which could leave it waiting for good once the advert had gone.
- Reading a video whose build chapter opens on something else first. Track 3's opens with the designers as Lego figures, and the reader took the change from those to the parts lists for the start of the build, so it read a half-built track and found 3 sections. It now passes over an opening like that, and takes the track standing from the last seven seconds of the chapter, after a long build as well as a short one. On Track 3 it now finds 9 sections, 8 of them right: like Track 2's, the video shows the track straight on, so the sections that run away from the camera are hard to see. Check what it finds against the picture it shows, and put the rest in by hand.
- When reading a video fails, what went wrong is written in What went wrong.txt.

## v0.25.1 (25 October 2026)

- On a 9:16 video, the race's name is no longer cut short above your name. When the race has a date, or its name and the group's are too long to share a line, the group and the date are on one line and the race on the line under them, as in a 16:9 video's timer box. The two lines are a little smaller than one, and the same size as each other. Your name and ID move down to make room, and the heading stays clear of the apps' buttons. A RaceGOW track keeps its one line. Make the video again to get it.

## v0.25.0 (25 October 2026)

- **Find music**, in Markers & music: songs for the run that is open, from your song library, your Spotify, NCS and SoundScout, ranked for its laps. The app works out the tempos your gates land on the beat at (a lap that lasts a whole number of bars crosses every gate on a bar line) and says them at the top, and puts first the songs that last the whole video with a drop on the start gate and whose beat your gates land on, then those nearest what you listen to. Each song says why: "4 of 4 gates land on a bar line at 120 BPM", "A lap lasts 8 bars", "By an artist you listen to", "In your Liked Songs".
- Every song says what it may be used for: **Free to use** (NCS, with its credit), **With SoundScout** (Copyright Safe, cleared with a SoundScout plan), **Not cleared for videos** (on SoundScout, but not Copyright Safe), **Copyrighted** (anything else from Spotify: expect the video to be claimed, muted or blocked), or **Licence unknown** for a song added from anywhere else. **Only cleared for videos** leaves only the ones you may use.
- **Use it** makes one of your songs the run's song, with the drop that lasts the video best on the start gate.
- NCS's whole catalog is listed, read from its site once a week. **Add to my songs** gets an NCS song into your song library, as NCS's own download does, with the credit NCS asks for. The credit goes into the description of every video that uses the song, in place of "Music: …". NCS's list doesn't give a song's tempo or length: the app hears them once the song is added.
- SoundScout, which is what Monstercat Gold has become, is listed too: Monstercat's music and other labels', with each song's tempo and length, so they are ranked for the run as your own songs are, and whether it is Copyright Safe. Its catalog is read once a week from the address SoundScout's own player reads it from. A song is downloaded on its page on SoundScout, with a plan, and **Add the file…** brings it in, marked as SoundScout's. Its site can also be opened at the tempos that suit the run.
- **Spotify**, in Pilot & settings: connect it with an app of your own from Spotify for Developers, and Find music has your Liked Songs, and ranks NCS's songs by the artists and the kinds of music you listen to. Spotify only lets an app of your own work for an account with Premium. You sign in on Spotify's own page in your browser, and FPV Hangar only reads your Liked Songs and the artists you play most. The key Spotify gives is kept on this computer, not in your library. Spotify's music can't be saved from Spotify or put in a video, so its songs are named and linked to, not added.
- A race's finished videos show the day it was flown. On a 16:9 video it is in the timer box, at the right of the group's name, with the race's name on the line under them. On a 9:16 video it is in the line above your name, after the group and the race; when that line is too long, the race's name is cut short and the date kept whole. Markers & music and the preview in Pilot & settings show it too. The date is the one the race was given when it was made, or later with Rename or move; a race without one shows none. RaceGOW tracks have no date, since each can be flown any day until its deadline.

## v0.24.4 (24 October 2026)

- A finished video made on Windows straight from a recording has each of its frames once. Videos are made that way from a recording whose frames are stored out of order (B-frames), as some cameras store them, or from one that isn't HEVC or H.264; HDZero recordings are neither, and were right. Wherever the camera had dropped a frame, the video showed the frame before it twice, so it ran a frame longer than the stretch chosen and, from there on, a frame behind its music. After a longer gap it stopped for a moment and then skipped frames. The timer stayed with the picture. Videos made on the Mac were right. Make the video again to get it right.
- Every release is now also tried on a recording with B-frames and dropped frames, on Windows and on a Mac: a video made from it has to have each of its frames once.

## v0.24.3 (24 October 2026)

- A finished video made on Windows from an MP4 recording starts where you set it, and its timer starts as you cross the gate. It could start many seconds away from there, with the timer running over the wrong part of the flight, though Markers & music and Preview showed it right. The copy of the recording that videos are made from had its frames in the wrong places: the FFmpeg the Windows app has reads the times in an MP4 differently from the Mac's. Recordings in a transport stream (.ts), and videos made on the Mac, were right. Make the video again to get it right: the copy is made again by itself.
- On Windows, the lighter copy, and the copy made for a computer that can't play a recording, have every frame where it is in the recording. Where the goggles had dropped a frame, the frames after it came a frame late, so a lap marked there could be a frame out.
- Every release is now tried on an MP4 recording with dropped frames, on Windows and on a Mac, before it is published: each copy has to have every frame where it was, and a video has to start on the frame asked for.

## v0.24.2 (19 October 2026)

- A finished video made on the Mac has all its music. Its music stopped several seconds before the end of the video, though Markers & music and Preview played it to the end: the Mac app's FFmpeg stopped the music as well when it was told how many frames the video has. The video is now cut at its last frame another way. Videos made on Windows had all their music. Make a video again to get all of it.
- A song whose file doesn't say how long it is, as some MP3s don't, is measured by reading it through, as Markers & music already did. Its length was guessed from how the song starts, and could be far too short, so the music stopped where the guess ended.
- A clip can stutter without dropping a frame: every frame is shown, but some stay on the screen too long. Markers & music now notices that as well, and a player that stops to wait for the recording, and offers **Play a lighter copy** for them too.
- **Play a lighter copy** is in the speed menu (the **1×** button) whenever you want it, not only when the app has noticed something, and **Play the full picture** goes back.
- Each clip you play for two seconds or more writes down how it played, evenly or not, in What went wrong.txt: frames dropped or up too long, how often the window was drawn, how long the editor took to draw, the screen's refresh rate and what the graphics can do. **Show what went wrong**, in Pilot & settings, shows that file, to send.

## v0.24.1 (14 October 2026)

- Marking laps on a computer that plays recordings unevenly. When a clip you play in Markers & music drops frames, the app says so above it, with **Play a lighter copy**: a smaller copy of the clip, at most 1280×720, made to play smoothly, with every frame where it is in the recording, so the laps are marked just as exactly. That computer keeps to lighter copies for every clip from then on, and **Full picture** goes back. The finished videos are always made from the recording itself.
- When a clip plays unevenly, the app writes down what the computer's graphics can do, in What went wrong.txt. **Show what went wrong**, in Pilot & settings beside Check for updates, shows that file, to send.

## v0.24.0 (13 October 2026)

- The Video Creator tells groups and races apart. Your groups sit down the left as badges: a group's logo when it has one, or its initials in a colour of its own. Choose one, and its races are listed beside it, each with its date and best time, under the group's name and what it is (a series and its tracks, or a group and its races). The + under the groups makes a new group, and New race under its races makes a race. Right-click a group or a race for the rest, as before.
- The Video Creator opens on a page of its own, **Your flying**: how many groups, races and runs you have, your views on YouTube, the season's next track, what is waiting on you (clips to mark, and RaceGOW entries still to send while they are open), and your latest races. The house at the top of the left side comes back to it.
- Pilot & settings and How it works are at the foot of the left side; a dot on the gear says an update is ready.
- On a small window, a race's buttons go under its name rather than squeezing it.

## v0.23.0 (13 October 2026)

- Each run shows how many views its YouTube and YouTube Shorts videos have: **on YouTube · 1,234 views** under its laps, and the likes and comments too under **Uploaded** in its files.
- It needs a YouTube key of your own, which is free: **Views on YouTube** in Pilot & settings has the three steps for making one in Google Cloud, and buttons that open the pages. Paste the key and press **Use this key**; YouTube is asked first whether it works. The key only reads what anyone can see on YouTube, and nothing is signed in to.
- The counts are read when you open a race's page, at most every ten minutes, and again whenever you press **Refresh**. Without a key, a run with a YouTube link says where to add one.

## v0.22.0 (13 October 2026)

- A run keeps a log of where its videos went up. Under **Uploaded**, at the bottom of a run's files, each site the run is on has its link, with when it was kept, and **Open**, **Copy link**, change and take off. The run itself says **on YouTube**, **on TikTok** and so on under its laps; click one to open the video.
- Links get there by themselves when you upload from FPV Hangar: YouTube's and YouTube Shorts' when you copy the link on YouTube and come back, and TikTok's and Instagram's when you paste the link into the new **Its link** box beside their page, once the video is posted. A YouTube link put into Submit this run counts too, and so does one caught by v0.21.0.
- **Add a link…** keeps the link to a video you uploaded some other way, or before this version: choose the site and paste it. A link that is on the clipboard is put in for you.

## v0.21.0 (13 October 2026)

- Uploading to YouTube and YouTube Shorts happens in your own browser now. Google doesn't let anyone sign in inside an app ("This browser or app may not be secure"), so YouTube's upload page opens in your browser, and FPV Hangar shows the steps beside the words it wrote for you: press **Open YouTube**, drag your video onto YouTube's page from the column on the left (or press **Show in Finder**, or Explorer, and drag it from there), paste the title and the description, and press Publish. The video still goes up named for what it is.
- The link comes back by itself. Press the copy button beside the video's link on YouTube and come back to FPV Hangar: the link is put in and kept with the run, so **Submit this run** has it. It can be pasted or typed in too. Only a link copied by itself is taken, never one inside a description.
- TikTok and Instagram stay in the app. Google turns away TikTok's **Continue with Google** in the same way, so log in to TikTok with your email, phone or username. If Google turns you away, the column says so, above **Use my browser instead**.

## v0.20.1 (13 October 2026)

- Updating on Windows no longer opens black windows saying `find /i ".exe"` while FPV Hangar closes and the new version is put in its place. The update's helper now runs out of sight. The update to this version still shows them, because it is the version you had that does the updating; the ones after it won't.
- Every release from now on is tried out on Windows as well as on a Mac before it is published: the Windows download is unzipped on a Windows computer and runs its full self-test, updating itself included.

## v0.20.0 (13 October 2026)

- **Preview** in Markers & music plays the finished video as it will be: from where the video starts to where it ends, wherever the playhead was, and it stops on the video's last frame. The music is the part of the song the video has, eased in and faded out at the end as it is in the video. It is beside the playback speed, and under Finished video, and P does the same. Press it again, or Space, to stop.
- Play still plays the whole clip from the playhead, for marking laps.

## v0.19.0 (13 October 2026)

- Upload to YouTube, YouTube Shorts, TikTok and Instagram from the app. In a run's files, each finished video has an **Upload** button, and the menu of the run's video button has the same: the 16:9 video goes to YouTube, the 9:16 video to YouTube Shorts, TikTok or Instagram. The **Upload** tile on the first screen takes any video.
- It is each site's own upload page, shown in the app, so there is nothing to set up and no account of FPV Hangar's: sign in on the site's page the first time, and it remembers you. The video goes into the page by itself as soon as the page asks for one, or drag it onto the page from the column on the left. You press the site's own Publish, Post or Share.
- The words are written for you, for each site, from the run: the race and its group, the day, your best laps in a row, your best lap and every lap, your name and number, the song, and hashtags that suit the site. YouTube and YouTube Shorts get a title and a description, each with a Copy button, and the title is on the clipboard as the page opens. TikTok and Instagram get a caption of their own, on the clipboard. Change any of it in the column before you copy it.
- The video goes up named for what it is, such as "RaceGOW6 Track 1 - 28.316 best 3 laps - your name", rather than clip_0001-1, so YouTube's title and TikTok's caption start out right. Your files keep their names.
- **On every one**: lines of your own, such as your gear or your channels, that go on the end of every description and caption, on every site. They are kept for next time.
- On YouTube, the video's link shows on the left as soon as the video starts going up, and is kept with the run: **Submit this run** has it filled in already. In Submit this run, **Upload to YouTube** does the upload from there and comes back with the link in.
- Leaving a page while a video is still going up would stop it, so the app asks first, and closing the window does the same.
- If a site won't let you sign in inside the app, **Use my browser instead** opens its upload page in your own browser, with the video shown in its folder and the caption on the clipboard.

## v0.18.0 (13 October 2026)

- Groups and races. What were events are groups now: a race series or a club you fly with, such as Circle City FPV. **New group** asks for its name, then for its first race. Each race in a group has a name of its own and the day it was flown: **New race** asks for both, and today is filled in for you. Races are listed in the order they were flown, and a race's page shows its group and its date above its name.
- RaceGOW6 works as it did: its tracks appear by themselves, numbered, with their dates and their entry forms. It is the only group with an entry form.
- **Rename or move** a race with the pencil on its page, or by right-clicking it in the sidebar: change its name or its date, or move it to another group. Its recordings, markers, music and videos go with it, and so does everything the app remembered about it. A race that was made as an event of its own, with a Track 1 inside, can be moved into its group this way and given its own name; the empty group it leaves can then be deleted.
- Long names fit on the timer. On a 16:9 video, a group and a race whose names are too long for one line get a line each in the timer box. On a 9:16 video, the line above your name is made smaller to fit, keeping clear of the apps' buttons.

## v0.17.2 (13 October 2026)

- A track that isn't in RaceGOW6 no longer shows the submission form, the Submitted box or Submit this run: a race or a day's flying of your own has no form to send. A track that already has a form link or an entry sent keeps them.

## v0.17.1 (13 October 2026)

- Recordings go into a library in Google Drive. Adding clips to a track that had just been made could fail with "couldn't be added: ENOENT", because Drive was still taking in the new folders while the recordings were being copied into them. A recording is now copied into a folder of FPV Hangar's own first and moved into your library whole, and if Drive has a folder away for a moment, it tries again by itself. A clip that failed before can just be added again: the ones already in the track are skipped.
- The same goes for the rest of what FPV Hangar puts in your library: finished videos, saved markers, an event's logo, the clip or picture before and after a video, songs added to your song library, and the files that hold what the app remembers.

## v0.17.0 (12 October 2026)

- One library on both your computers. In **Pilot & settings**, under **Google Drive**, press **Keep my library in Google Drive** on the computer that has your tracks. FPV Hangar moves your library into a folder called FPV Hangar Library in your Drive and uses it from there. Then press the same button on your other computer: it finds that library and opens it. From then on your Mac and your PC see the same tracks, recordings, markers, music and videos.
- Google's own **Drive for desktop** carries it, on both computers: it uploads what you do on one and brings it down on the other, whether or not FPV Hangar is open. What the other computer did shows when you come back to FPV Hangar's window, or press **Refresh**. A free Google account holds 15 GB, and recordings are most of a library's size.
- Both computers can save at once. When each has changed something different, both changes are kept: a song placed on one and an email typed on the other, say. Only if both change the same thing before Drive has passed it across is the one saved last kept.
- A recording made on the other computer comes down from Drive the first time you open it, which takes as long as downloading it.
- If Drive isn't open or isn't signed in, the Video Creator says so instead of showing an empty library, and nothing is made in its place. It looks again when you come back to the window.
- This takes over from the copy kept in Google Drive in v0.16.0, which only ever went one way. Moving your library stops that copy. Its folder in your Drive, called FPV Hangar, isn't needed once your library is in FPV Hangar Library, and can be deleted to free the space. **Keep a copy in another folder…** still keeps a second copy anywhere else, another disk say.

## v0.16.0 (12 October 2026)

- A second copy of your library in Google Drive. In **Pilot & settings**, under **Google Drive**, press **Keep a copy in Google Drive**. From then on every recording you add and every video you make is copied into a folder called FPV Hangar in your Drive, with its markers and music, laid out as your library is: the event, then the track, then Raw files, landscape, vertical and the rest. It happens by itself after you add recordings, make a video or save markers, and **Copy now** does it when you ask.
- It needs Google's own **Drive for desktop** on your computer, signed in. That program does the uploading, whether or not FPV Hangar is open, so FPV Hangar never signs in to Google and never sees a password. If Drive isn't on the computer the card says so and links to Google's page for it. **Use another folder…** keeps the copy anywhere else instead: another service's folder, or another disk.
- The copy only grows. A file that is new or has changed is copied; one you delete from your library stays in the copy until you delete it there. Recordings are most of a library's size, and a free Google account holds 15 GB, so **Copy the recordings too** can be unticked to leave them out.
- A track's page says how the copy is doing beside its buttons: copying, all copied, or not copied and why, such as Drive not being open.
- Recordings straight from the card. With the card from your goggles or a camera plugged in, a track's page says so, and **Add from the card…** lists the recordings on it, the newest first. The ones you haven't got from your last day of flying are ticked already; one that is in your library already says which track it is in. **Add clips…** offers the card as well as choosing files. The card is only read, never changed.

## v0.15.0 (12 October 2026)

- Betaflight, in the Hangar. Under **Firmware & setup** on the first screen, **Betaflight** opens Betaflight's own app inside FPV Hangar: plug a flight controller in to set it up, tune it and flash it. It comes from Betaflight's own site, so it is always their newest release, and it works without a connection once it has been opened.
- The ExpressLRS Web Flasher, in the Hangar. ExpressLRS's own flasher, the same way: update a transmitter module, a receiver or a backpack over USB or through the flight controller.
- The ExpressLRS Configurator, kept up to date for you. Its tile says which version is on your computer and tells you when ExpressLRS brings out a newer one. **Update** fetches it from ExpressLRS's own Releases page and checks it against the checksum published there. On a Mac it then swaps it in, and the copy you had goes to the Trash. On Windows it starts ExpressLRS's own installer. **Open** starts the Configurator, which stays a program with a window of its own.
- Choosing a device. When one of these tools asks which serial port, USB device or Bluetooth device to use, FPV Hangar shows you the list, and anything you plug in while it is up joins it. On a Mac, the first time one of them looks for devices, macOS asks whether FPV Hangar may use Bluetooth.
- These three tools are Betaflight's and ExpressLRS's, not FPV Hangar's. A link out of one of them, to its documentation or its community, opens in your own browser.

## v0.14.0 (12 October 2026)

- RaceGOW6 Track 2 has its lap. Open **Track in 3D** on Track 2 and it is flown as the series' video flies it: through the start gate and round the back, back through the bottom of the cube, up and sideways through the top, round the pole and in through the roof, sideways through the bottom, up and back through the top, then round and over the start gate into the next lap.
- A lap that passes over itself can be drawn. Through a stack of gates the lap crosses one spot on the floor at several heights, and on the plan from above those points lay on top of each other, where they couldn't be told apart or added to. **Height on the plan** now shows one height at a time: pick 0–1, 1–2 and so on, and only the points that high can be picked and moved, and a click adds one at that height. Picking out a point in the 3D picture brings the plan to its height.
- More ways round a crowded plan. Hold Option (Alt on Windows) and click to put a point right on top of another. Click twice on a pile of points to go from one to the next. Scroll over the plan to zoom in on a tight corner, and **Reset view** brings it back.

## v0.13.1 (9 October 2026)

- Reading a track from its video finds its own way round the video. It works out where the parts lists fade and the build starts, and where anything is laid over the picture afterwards, and looks at the track in between. On RaceGOW6 Track 1 it now finds all 14 sections without being told how many there are. A video that shows a track straight on, as Track 2's does, hides the sections that run away from the camera, and it finds only some of them there: check what it finds against the picture it shows you, and put the rest in by hand.
- RaceGOW6 Track 2 has its parts list and its start gate, from the series' video. Its pipes were right already: they add up to the video's parts lists, part by part.

## v0.13.0 (9 October 2026)

- FPV Hangar for Windows. The app now runs on Windows 10 and 11 as well as on a Mac, and it is the same app on both: the same screens, the same videos, the same library folder. On Windows it comes as a folder you unzip and open, and it updates itself from there.
- On a Mac, this version is that same new app. Your copy updates into it by itself, and your tracks, markers, songs and settings are where you left them. It needs a Mac with Apple silicon (an M1 or later) and macOS 13 or newer: an Intel Mac can't open it, and should stay on v0.12.1. The app is bigger than it was, and a 9:16 video takes about twice as long to make.
- Before and after. A short clip or a picture can go before and after every video you make in an event: a title card, a sign-off. 16:9 and 9:16 videos each have their own pair, so each can be made to fit. A clip keeps its own sound. Choose them in Pilot & settings, under the event.
- The timer's colour is yours to choose. In Pilot & settings, under **The timer on your videos**, pick one of nine colours or any other. It colours the lap bars, the labels, your ID, and the fill when your time is set.
- The track in 3D. A track's page has **Track in 3D**: its pipes on their grid, with the lap flown round them at the pace of your own best lap. Drag to look from any side. RaceGOW6 Track 1 comes with its lap, and Track 2 with its pipes.
- Build a track yourself. **Edit** in the 3D view lets you click sections into place and draw the lap on a plan of the track from above. Or press **Read the pipes from the video**: the app watches the build in the track's video and finds the pipes in it. Tell it how many sections the video's parts list adds up to and it finds more of them.
- The season's leaderboards. The Leaderboard page lists every entry on each track as the series' own spreadsheet has it, with yours picked out and how far you are behind the leader. The season's standings will show there once the series fills them in.

## v0.12.1 (8 October 2026)

- 9:16 videos keep clear of the apps' buttons. On a phone, YouTube Shorts, TikTok and Reels fill the screen with your video, which trims a strip off each side, and they put their own buttons over it. Your name, your ID and the logo now sit further in from the sides and below the bar the apps put across the top, so none of it is cut off or covered. The timer box starts further in on the left and stops short of the column of buttons down the right, which is why it sits a little left of centre when you watch the file on your Mac.

## v0.12.0 (8 October 2026)

- An event's logo goes on its 16:9 videos too, across the head of the timer box. The timer over the picture in Markers & music shows it there as well. Choose the logo in Pilot & settings, under the event.

## v0.11.0 (8 October 2026)

- The timer shows on the picture while you mark laps. In Markers & music the lap timer sits over your clip exactly as the 16:9 video will have it, and reads what it will read on the frame you are on. Add, move or remove a marker and it changes at once, so you can check a run before making its video. The timer button beside the playback speed hides it.
- A bigger timer box on 9:16 videos, built around your best 3 laps in a row. One big time for the three together: it waits at zero until the first of them starts, runs through them, and stops on your result. Those three laps sit under it with their own times, and the other laps are under those, smaller. The box sits centred under the picture, nearly as wide as the video, and fills the room down to the part of the screen the apps cover with their captions.
- An event can have a logo. In Pilot & settings, choose a picture for an event, such as the series' own logo, and it goes at the top of that event's 9:16 videos, beside your name.
- A song library. A song you add is kept in one Songs folder, and every clip on every track can use it. The marks you put in a song stay with the song, so they are there the next time you use it. A song that is in a track's own music folder joins the library the first time you open a run that uses it.
- Drops and your own marks are different colours. Drops the app found are blue and marks you made are pink, on the timeline and in the sound wave window.
- **Done** saves. In Markers & music, Done keeps your work and takes you back, with nothing to answer first. **Discard changes** leaves without keeping it, and ⌘S still saves while you carry on. The separate Save button is gone.
- A recording you add by itself opens straight into marking its laps. Add several at once and they wait on the track page.
- Clips you haven't marked can be moved to the Trash from the track page, with the Trash button beside Mark laps.
- When a 16:9 or 9:16 video is made, the app asks whether you want to watch it now.
- Submitting asks for your email in a box of its own the first time, since the entry form needs one, and keeps it for the next track. Fixed: the email box used to fold away after the first letter you typed.

## v0.10.0 (8 October 2026)

- A new first screen. FPV Hangar now opens on a hangar of tools, grouped by what they are for. The tool you know is **Video Creator**, under RaceGOW, and **Hangar** at its top left brings you back. Tools that aren't built yet say Coming soon.
- Set up in two questions. A new copy asks your pilot name and whether you fly RaceGOW6. If you do, it finds your registration number on the series' own pilot list, by your name or your number. **Ask me the setup questions** in Pilot & settings runs it again.
- RaceGOW6's tracks fill themselves in. If you fly the season, each track appears on the day it opens, with its deadline, sponsor and designer from the series' schedule, and its entry form as soon as racegow.com posts it. The next track to open shows in the list with its date. Every track has a form of its own, so there is nothing to paste.
- Submitting starts with a smaller window that checks your answers. The app fills in your handle, registration number, lap time and email. The questions it can't know are listed one line each with the answer that will go in, kept from your last entry. Look them over, press **Change** on any that differ for this track, and a question the form has never asked you before opens up by itself.
- It keeps to the middle of a wide screen. On an ultrawide monitor the app no longer sits on the left with empty space to the right, and the marker editor stays as wide as its picture needs.
- Fixed: a brand-new library showed no event, so there was nowhere to put a first track. The setup questions now make the RaceGOW6 event if you fly it, and the Video Creator offers **New event** when there is none.
- The app listens to your song. Pick one in Markers & music and it works out the tempo and finds the drops, the moments the song suddenly gets bigger. Each drop has an **On the start gate** button: press it and the song slides so the drop lands as you cross the gate. Then press Space to hear it.
- A sound wave window. Double-click the song on the timeline, or press **Sound wave**, to see it big: how loud it is in yellow, its bass in red, the beat as thin lines, and the drops and the gates marked. Play the song by itself with Space, click to move along it, and double-click or press **M** to mark it. Drag a mark to move it. **Put this on the start gate** works on any moment you pick.
- Marks and the playhead in that window catch on the beat, so a mark lands exactly on a drum. Untick **Catch on the beat** to place them freely. Scroll to move along the song, and pinch, or scroll with Option held, to zoom.
- The song on the timeline shows its bass in red too, so a drop is something you can see. Its drops are drawn on it and catch on a lap marker when you drag the song, the way your own marks do.
- Music you set to come in at a point now comes in at once in the finished video, not faded in, so a drop put there lands whole. The video now matches what the editor plays.
- Clicking the song without moving it no longer counts as a change to undo.

## v0.9.0 (7 October 2026)

- The music has ends you can drag, like a clip in Premiere. Drag the white ends of the song on the timeline to choose where the music comes in and where it stops. **Music in** and **Music out** do the same from the playhead.
- Marks in the music: press **B**, or **Mark the music here**, on a point in the song such as a drop. When you drag the song, the mark catches on a lap marker so the two line up exactly. Right-click the music for more.
- The pointer turns into a resize arrow over any end that can be dragged, on the Video bar and on the music.
- The Premiere overlay button is gone. The timer is drawn into every finished video, so there is nothing extra to make.
- The side of the editor scrolls, so the laps list always has room.

## v0.8.0 (7 October 2026)

- Deleting is harder to do by accident. An empty track goes to the Trash straight away. A track with anything in it asks you to type **I UNDERSTAND** first. An event can only be deleted once its tracks are.
- Right-click a marker, in the laps list or on the timeline, to delete it or to delete all markers.
- Premiere's marker keys work in the editor: M adds a marker, ⇧M and ⇧⌘M go to the next and the previous, ⌥M clears the one you are on, and ⌥⌘M clears them all. They are in a new Markers menu too.

## v0.7.0 (7 October 2026)

- **Add clips** on a track's page copies your recordings into the track. Choose them, or drop them onto the page. The originals stay where they are.
- Tracks and events can be moved to the Trash from the app: the bin button on a track's page, the bin beside an event in Pilot & settings, or a right-click in the sidebar. It asks first and says what is inside. If you put one back from the Trash, what the app remembered about it comes back too.
- Submitting has its own step for the YouTube link. The form can't be sent until the video is online, so the link gets a box at the top with a Paste button, a check that it is a YouTube link, and a shortcut to YouTube's upload page. The link is kept as you type it.
- Fixed: multiple-choice questions that mention a lap time were mistaken for the lap time itself, which left them unanswered on the form.
- A new event can't take the name of one you already have.

## v0.6.0 (7 October 2026)

- Tracks are now grouped into **events**. An event is a race or a series, with its own tracks, its own name on the timer and its own ID number. **New event** in the sidebar makes one.
- Pilot & settings has an Events section, where each event's name on the timer and your ID for it are set.
- Tracks you already had show under their event as before. In Pilot & settings, **Give it its own folder** moves them into a folder like any other event's. That part is up to you.

## v0.5.0 (7 October 2026)

- Pilot & settings shows a preview of the timer in the corner you pick, with your name, ID and event on it, over a frame of your own footage when there is one. Click a corner of the preview to move the timer there.

## v0.4.0 (7 October 2026)

- A welcome note opens the first time you run the app, with how to get started.
- After an update, a **What's new** note opens with what changed.
- Both notes stay under How it works, where you can open them again.

## v0.3.1 (7 October 2026)

- New versions now come from the repository's Releases page. A copy of v0.3.0 can't see them and has to be downloaded once more.

## v0.3.0 (7 October 2026)

The first version packaged to share.

- The app is self-contained: the lap timer is inside it, and it runs from the Applications folder.
- Your tracks live in a library folder, "FPV Hangar" in Movies to start with. Pilot & settings shows it and can change it.
- Check for updates in Pilot & settings downloads a newer version and installs it in place. The app also looks when it opens.
- Features that are planned but not built are marked "Coming soon": uploading to YouTube, TikTok and Instagram, season leaderboards, and events other than RaceGOW.
- The version number shows in the sidebar and in Pilot & settings.
- Built for both Apple silicon and Intel Macs.
- A new track gets its `overlays` folder when the first video is made, so finished videos land in the right place.

## v0.2.0 (7 October 2026)

- Mark laps inside the app: step through a clip frame by frame and press M on each gate crossing. Premiere is no longer needed.
- Markers & music: move markers, choose the stretch a finished video shows, and place a song against the laps on a timeline.
- Renamed from RaceGOW Dashboard to FPV Hangar, with a new icon.

## v0.1.0 (7 October 2026)

- RaceGOW Dashboard: ranks a track's runs by best three laps in a row from Premiere marker exports.
- Makes timer overlays for Premiere and finished 16:9 and 9:16 videos.
- Fills in a track's Google Form for you to submit.
