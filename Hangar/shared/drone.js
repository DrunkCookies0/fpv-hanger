// A drone in the Garage, of any kind, and what a Betaflight backup says about it. A backup is what
// Betaflight's CLI tab prints for `diff all` (only what differs from Betaflight's own settings, for
// every profile) or `dump` (every setting, for the profiles chosen), copied or saved to a file.
// Here: the kinds of drone and the parts each is built from; what a backup says about the board, the
// receiver and the video, the switches, and the battery alarms. The names and numbers are Betaflight
// 2026.6's (its CLI and its Modes tab); older versions are read too where they differ. Nothing here
// touches a page or a file, so it can be tested by itself.

// ---- Kinds of drone and their parts

/** The kinds of drone, in the order offered. */
export const kinds = [
  { key: "whoop", label: "Whoop", hint: "65 or 75 mm, ducted, 1S" },
  { key: "cinewhoop", label: "Cinewhoop", hint: "2 to 3.5 inch, ducted" },
  { key: "toothpick", label: "Toothpick", hint: "2 to 3 inch, light, no ducts" },
  { key: "five", label: "5-inch", hint: "freestyle or racing" },
  { key: "other", label: "Other", hint: "long range, a wing, anything else" },
];
export const kindOf = (drone) => (kinds.some((one) => one.key === drone?.kind) ? drone.kind : "whoop");
export const kindLabel = (drone) => kinds.find((one) => one.key === kindOf(drone)).label;

/** Whether a kind has its flight controller and ESCs on one board. */
const allInOne = (kind) => kind === "whoop" || kind === "cinewhoop" || kind === "toothpick";

/**
 * The parts a drone is built from, in the order they're shown, with a hint of what to type for its
 * kind. Those with `log` are filled in from its newest blackbox log or Betaflight backup until the
 * pilot types over them.
 */
export function partFieldsFor(kind = "whoop") {
  const hint = (whoop, cine, pick, five) => ({ whoop, cinewhoop: cine, toothpick: pick, five, other: five })[kind] ?? whoop;
  const fields = [
    { key: "frame", label: "Frame", hint: hint("65 mm, its make", "the frame and its ducts", "3-inch, its make", "5-inch, its make") },
    { key: "motors", label: "Motors", hint: hint("0702 25000 KV, their make", "1104 7200 KV, their make", "1303 5000 KV, their make", "2207 1950 KV, their make"), log: true },
    { key: "props", label: "Props", hint: hint("31 mm 3-blade, 1 mm shaft", "45 mm 4-blade", "3-inch tri-blade", "5.1-inch tri-blade") },
    { key: "board", label: allInOne(kind) ? "Board" : "Flight controller", hint: allInOne(kind) ? "the flight controller, ESCs and receiver in one" : "its make and size", log: true },
    !allInOne(kind) && { key: "esc", label: "ESC", hint: "4-in-1, its amps" },
    { key: "escFirmware", label: "ESC firmware", hint: hint("Bluejay, 48 kHz", "Bluejay or BLHeli_S", "Bluejay or BLHeli_S", "BLHeli_32 or AM32") },
    { key: "motorProtocol", label: "Motor protocol", log: true },
    { key: "receiver", label: "Receiver", hint: "its make, or on the board", log: true },
    { key: "video", label: "Camera and video", hint: hint("analog or HDZero, its camera and VTX", "the air unit or camera and VTX", "the air unit or camera and VTX", "the air unit or camera and VTX") },
    kind !== "whoop" && { key: "antennas", label: "Antennas", hint: "the video's and the receiver's" },
    { key: "canopy", label: kind === "whoop" ? "Canopy" : "Mounts and TPU", hint: kind === "whoop" ? "its make and colour" : "camera mount, antenna mounts" },
    { key: "lead", label: "Battery lead", hint: hint("BT2.0, PH2.0", "XT30", "XT30", "XT60") },
    { key: "weight", label: "Weight, dry", hint: hint("21.4 g", "60 g", "50 g", "350 g") },
    { key: "firmware", label: "Betaflight", log: true },
    { key: "loop", label: "Gyro and PID loop", log: true },
  ];
  return fields.filter(Boolean);
}

/** Every part's key any kind has, for checking one the pages hand in. */
export const allPartKeys = new Set(kinds.flatMap((kind) => partFieldsFor(kind.key).map((field) => field.key)));

/** What the pilot types on a drone's Radio and video tab, with words offered as they type. */
export const radioFields = [
  { key: "radioModel", label: "Model on the radio", hint: "its name in the radio's model list" },
  { key: "link", label: "Radio link", hint: "ExpressLRS 2.4 GHz", ideas: ["ExpressLRS 2.4 GHz", "ExpressLRS 900 MHz", "ExpressLRS Gemini (dual band)", "TBS Crossfire", "TBS Tracer", "FrSky ACCST", "Ghost"] },
  { key: "rxFirmware", label: "Receiver firmware", hint: "ExpressLRS 4.1.0" },
  { key: "videoSystem", label: "Video system", hint: "DJI O4, HDZero, Walksnail or analog", ideas: ["DJI O4 Pro", "DJI O4", "DJI O3", "HDZero", "Walksnail Avatar", "Analog"] },
  { key: "channel", label: "Video channel", hint: "R1, or its HD channel" },
  { key: "goggles", label: "Goggles", hint: "DJI Goggles 3", ideas: ["DJI Goggles 3", "DJI Goggles N3", "DJI Goggles 2", "DJI Goggles Integra", "HDZero Goggle 2", "Walksnail Avatar HD Goggles X", "Skyzone", "Fat Shark"] },
  { key: "notes", label: "Notes", hint: "anything else about its setup" },
];

/** What the pilot types on a drone's Batteries tab. */
export const batteryFields = [
  { key: "cells", label: "Cells", hint: "1S", ideas: ["1S", "2S", "3S", "4S", "6S"] },
  { key: "size", label: "Pack size", hint: "300 mAh" },
  { key: "make", label: "Make and model", hint: "the packs you fly on it" },
  { key: "lead", label: "Connector", hint: "BT2.0, XT30, XT60", ideas: ["BT2.0", "PH2.0", "A30", "XT30", "XT60"] },
  { key: "owned", label: "How many you have", hint: "6" },
  { key: "flightTime", label: "Flight time", hint: "about 2:30" },
];

// ---- What Betaflight calls things

/** Betaflight's modes by the number its CLI's aux lines use (msp_box.c's permanent ids), as its
 *  Modes tab names them. */
export const modeNames = {
  0: "ARM", 1: "ANGLE", 2: "HORIZON", 3: "ALTHOLD", 4: "ANTI GRAVITY", 5: "MAG", 6: "HEADFREE", 7: "HEADADJ", 8: "CAMSTAB",
  11: "POS HOLD", 12: "PASSTHRU", 13: "BEEPER", 15: "LEDLOW", 17: "CALIB", 19: "OSD DISABLE", 20: "TELEMETRY",
  23: "SERVO1", 24: "SERVO2", 25: "SERVO3", 26: "BLACKBOX", 27: "FAILSAFE", 28: "AIR MODE", 29: "3D DISABLE",
  30: "FPV ANGLE MIX", 31: "BLACKBOX ERASE", 32: "CAMERA CONTROL 1", 33: "CAMERA CONTROL 2", 34: "CAMERA CONTROL 3",
  35: "FLIP OVER AFTER CRASH", 36: "PREARM", 37: "GPS BEEP SATELLITE COUNT", 39: "VTX PIT MODE",
  40: "USER1", 41: "USER2", 42: "USER3", 43: "USER4", 44: "PID AUDIO", 45: "PARALYZE", 46: "GPS RESCUE",
  47: "ACRO TRAINER", 48: "VTX CONTROL DISABLE", 49: "LAUNCH CONTROL", 50: "MSP OVERRIDE", 51: "STICK COMMANDS DISABLE",
  52: "BEEPER MUTE", 53: "READY", 54: "LAP TIMER RESET", 55: "CHIRP", 56: "AUTOPILOT", 57: "WP CAPTURE",
};
/** What a few of the modes are called by pilots. */
const modeAlso = { 35: "turtle", 13: "find it when lost", 39: "the video off on the bench", 45: "a lost-model lock", 15: "the lights dimmed", 28: "keeps control at zero throttle" };

/** What a serial port is used for, by the bits of its function number in the CLI's serial lines. */
const portUses = [
  [1 << 0, "MSP"], [1 << 1, "GPS"], [1 << 2, "FrSky hub telemetry"], [1 << 3, "HoTT telemetry"], [1 << 4, "LTM telemetry"],
  [1 << 5, "SmartPort telemetry"], [1 << 6, "Receiver"], [1 << 7, "Blackbox"], [1 << 9, "MAVLink telemetry"],
  [1 << 10, "ESC telemetry"], [1 << 11, "VTX (SmartAudio)"], [1 << 12, "iBus telemetry"], [1 << 13, "VTX (Tramp)"],
  [1 << 14, "Camera control"], [1 << 15, "Rangefinder"], [1 << 16, "FrSky OSD"], [1 << 17, "VTX (MSP + DisplayPort)"],
  [1 << 18, "Gimbal"], [1 << 19, "Rangefinder"], [1 << 20, "OSD text"],
];
export const functionReceiver = 1 << 6, functionSmartAudio = 1 << 11, functionTramp = 1 << 13, functionVtxMsp = 1 << 17;

/** A serial port's name from its CLI identifier: numbers before Betaflight 2025.12, names since. */
export function portName(id) {
  const text = String(id ?? "").trim();
  if (!/^\d+$/.test(text)) return text.toUpperCase().replace(/^USART/, "UART").replace(/^VCP$/, "USB");
  const n = Number(text);
  if (n < 20) return `UART${n + 1}`;
  if (n === 20) return "USB";
  if (n >= 30 && n < 40) return `SOFTSERIAL${n - 29}`;
  if (n >= 40 && n < 50) return `LPUART${n - 39}`;
  if (n >= 50) return `UART${n - 50}`;
  return `port ${n}`;
}

const motorProtocolWords = { PWM: "PWM", ONESHOT125: "OneShot125", ONESHOT42: "OneShot42", MULTISHOT: "MultiShot", BRUSHED: "Brushed", DSHOT150: "DShot150", DSHOT300: "DShot300", DSHOT600: "DShot600", PROSHOT1000: "ProShot1000", DISABLED: "None" };
const receiverWords = { CRSF: "CRSF (ExpressLRS or Crossfire)", SBUS: "SBUS", IBUS: "iBUS", FPORT: "FPort", SRXL2: "SRXL2", GHST: "Ghost", SPEK2048: "Spektrum", SPEK1024: "Spektrum", SUMD: "SUMD" };
/** The motor KV Betaflight starts with, which says nothing about the motors fitted. */
const defaultKv = 1960;

// ---- Reading a backup

/**
 * What a backup says: `{ version, mcu, board, manufacturer, mcuId, craft, diff, profiles, features,
 * serial, aux, vtxTable, settings }`, or `{ problem }` when it isn't one. `settings` are those that
 * apply: the flight controller's, its battery profile's and the PID and rate profiles it was left
 * on. `diff` is true when only changes are listed. `mcuId` is the chip's own number, which a
 * blackbox log calls its DeviceUID: how a drone's logs and backups are known to be the same drone.
 */
export function readBackup(text) {
  const all = String(text ?? "");
  if (all.length > 2 * 1024 * 1024) return { problem: "That's far longer than a Betaflight backup." };
  const lines = all.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const head = lines.map((line) => /^#\s*(?:Betaflight|BTFL)\s*\/\s*(\S+)(?:\s+\([^)]*\))?\s+(\d{1,4}\.\d+\.\d+(?:-[\w.]+)?)\b/i.exec(line)).find(Boolean);
  const sets = lines.filter((line) => /^set\s+[a-z0-9_]+\s*=/i.test(line));
  if (!head && sets.length < 3) return { problem: "That doesn't look like a Betaflight backup. In Betaflight's CLI tab, type diff all and press Return, then copy everything it printed, or press Save to file." };
  const read = {
    version: head?.[2] ?? null, mcu: head?.[1] ?? null, board: null, manufacturer: null, mcuId: null, craft: null,
    diff: lines.some((line) => /^defaults\s+nosave$/i.test(line)), features: { on: [], off: [] }, serial: [], aux: [],
    vtxTable: { bands: [], powerLabels: [] }, profiles: { pid: [], rate: [] }, settings: {},
  };
  const sections = { master: {} };
  let section = "master", pid = null, rate = null, battery = null;
  const on = new Set(), off = new Set();
  for (const line of lines) {
    let m;
    if ((m = /^board_name\s+(\S+)/i.exec(line))) read.board = m[1];
    else if ((m = /^manufacturer_id\s+(\S+)/i.exec(line))) read.manufacturer = m[1];
    else if ((m = /^mcu_id\s+([0-9a-f]{8,})$/i.exec(line))) read.mcuId = m[1].toLowerCase();
    else if ((m = /^#\s*name:\s*(.+)$/i.exec(line))) read.craft ??= m[1].trim();
    else if ((m = /^feature\s+(-?)([A-Z0-9_]+)$/i.exec(line))) {
      const name = m[2].toUpperCase();
      if (m[1]) { on.delete(name); off.add(name); } else { off.delete(name); on.add(name); }
    } else if ((m = /^serial\s+(\S+)\s+(\d+)\b/i.exec(line))) read.serial.push({ port: portName(m[1]), functions: Number(m[2]) });
    else if ((m = /^aux\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)(?:\s+(\d+))?/i.exec(line))) {
      const [, index, mode, channel, low, high, logic, linked] = m.map(Number);
      read.aux.push({ index, mode, channel, low, high, logic, linked: linked || 0 });
    } else if ((m = /^vtxtable\s+band\s+(\d+)\s+(\S+)\s+(\S)\s+(?:FACTORY|CUSTOM)\s+([\d\s]+)$/i.exec(line))) {
      read.vtxTable.bands.push({ number: Number(m[1]), name: m[2], letter: m[3].toUpperCase(), frequencies: m[4].trim().split(/\s+/).map(Number) });
    } else if ((m = /^vtxtable\s+powerlabels\s+(.+)$/i.exec(line))) read.vtxTable.powerLabels = m[1].trim().split(/\s+/);
    else if ((m = /^(profile|rateprofile|battery_profile)\s+(\d+)$/i.exec(line))) {
      const which = m[1].toLowerCase(), n = Number(m[2]);
      section = `${which} ${n}`;
      sections[section] ??= {};
      if (which === "profile") { pid = n; if (!read.profiles.pid.includes(n)) read.profiles.pid.push(n); }
      else if (which === "rateprofile") { rate = n; if (!read.profiles.rate.includes(n)) read.profiles.rate.push(n); }
      else battery = n;
    } else if ((m = /^set\s+([a-z0-9_]+)\s*=\s*(.*)$/i.exec(line))) sections[section][m[1].toLowerCase()] = m[2].trim();
  }
  read.features = { on: [...on], off: [...off] };
  read.settings = { ...sections.master, ...(sections[`battery_profile ${battery ?? 0}`] ?? {}), ...(sections[`profile ${pid ?? 0}`] ?? {}), ...(sections[`rateprofile ${rate ?? 0}`] ?? {}) };
  read.chosen = { pid, rate, battery };
  // Betaflight 2025.12 renamed name to craft_name; the comment at the top has it either way.
  const named = read.settings.craft_name ?? read.settings.name;
  if (named && named !== "-") read.craft = named;
  if (read.craft === "-" || read.craft === "") read.craft = null;
  return read;
}

/** Whether text is a Betaflight backup rather than a blackbox log: a log starts with its header's
 *  "H Product:" line, a backup with the CLI's comments and commands. */
export function looksLikeBackup(start) {
  const text = String(start ?? "");
  if (/^H Product:/m.test(text.slice(0, 200))) return false;
  return /#\s*(?:Betaflight|BTFL)\s*\//i.test(text) || /^(?:batch start|defaults nosave|board_name\s)/m.test(text);
}

// ---- What it says

const settingOf = (read, name) => read?.settings?.[name];
const words = (value, table) => table[String(value ?? "").toUpperCase()] ?? String(value ?? "");

/** The parts a backup fills in, with the same keys and words as a blackbox log's (shared/whoop.js). */
export function partsFromBackup(read) {
  if (!read || read.problem) return {};
  const out = {};
  if (read.version) out.firmware = read.mcu ? `${read.version} on an ${read.mcu}` : read.version;
  if (read.board) out.board = read.board;
  const protocol = settingOf(read, "motor_pwm_protocol");
  if (protocol) {
    const poles = Number(settingOf(read, "motor_poles"));
    const bidir = String(settingOf(read, "dshot_bidir") ?? "").toUpperCase() === "ON";
    out.motorProtocol = [words(protocol, motorProtocolWords), bidir ? "bidirectional" : null, poles > 0 && poles !== 14 ? `${poles} poles` : null].filter(Boolean).join(", ");
  }
  const receiver = receiverOf(read);
  if (receiver) out.receiver = receiver.short;
  const kv = Number(settingOf(read, "motor_kv"));
  if (kv > 0 && kv !== defaultKv) out.motors = `${kv} KV`;
  return out;
}

/** How the receiver is connected: on the board, or a serial port with its protocol. */
function receiverOf(read) {
  const spi = read.features.on.includes("RX_SPI") || settingOf(read, "rx_spi_protocol");
  if (spi && !read.features.off.includes("RX_SPI")) {
    const protocol = settingOf(read, "rx_spi_protocol");
    return { short: "On the board (SPI)", long: `On the board (SPI)${protocol ? `, ${protocol === "EXPRESSLRS" ? "ExpressLRS" : protocol}` : ""}` };
  }
  const port = read.serial.find((one) => one.functions & functionReceiver);
  const provider = settingOf(read, "serialrx_provider");
  if (!port && !provider) return null;
  const protocol = provider ? words(provider, receiverWords) : null;
  return { short: protocol ?? `On ${port.port}`, long: [protocol, port && `on ${port.port}`].filter(Boolean).join(" ").replace(/^on /, "On ") };
}

/** A whole number of tenths or hundredths of a volt as volts. */
const voltsOf = (value, per) => (Number.isFinite(Number(value)) && value !== undefined && value !== "" ? `${(Number(value) / per).toFixed(2)} V` : null);
/** Cell voltages are kept in hundredths of a volt since Betaflight 4.1, tenths before. */
const cellVolts = (value) => voltsOf(value, Number(value) > 60 ? 100 : 10);

/**
 * The receiver, the video and the failsafe as a backup sets them: `{ label, value }` each, in the
 * order shown. A diff leaves out what Betaflight sets by itself, so those are told as that.
 */
export function radioFacts(read) {
  if (!read || read.problem) return [];
  const facts = [];
  const receiver = receiverOf(read);
  facts.push({ label: "Receiver", value: receiver?.long ?? (read.diff ? "As the board came set up" : "None set up") });
  const video = read.serial.find((one) => one.functions & (functionVtxMsp | functionSmartAudio | functionTramp));
  if (video) {
    const how = video.functions & functionVtxMsp ? "MSP DisplayPort: DJI, HDZero or Walksnail" : video.functions & functionSmartAudio ? "SmartAudio: an analog VTX" : "Tramp: an analog VTX";
    facts.push({ label: "Video port", value: `${video.port}, ${how}` });
  }
  const system = settingOf(read, "vcd_video_system");
  const device = settingOf(read, "osd_displayport_device");
  const toWords = { MSP: "the air unit (MSP)", MAX7456: "the analog OSD chip", AUTO: "whichever it finds", FRSKYOSD: "a FrSky OSD" };
  if (system || device) facts.push({ label: "OSD", value: [device && device !== "NONE" ? `drawn by ${toWords[device] ?? device}` : null, system && `video ${system === "AUTO" ? "found by itself" : system}`].filter(Boolean).join(", ") });
  const channel = vtxChannel(read);
  if (channel) facts.push({ label: "Video channel", value: channel });
  const arm = read.aux.find((one) => one.mode === 0 && one.high > one.low);
  if (arm) facts.push({ label: "Arms on", value: `${auxName(arm.channel)}, ${rangeWords(arm)}` });
  const procedure = settingOf(read, "failsafe_procedure"), delay = settingOf(read, "failsafe_delay");
  if (procedure || delay || !read.diff) {
    facts.push({ label: "Failsafe", value: `${procedure ? words(procedure, { DROP: "Drop", "AUTO-LAND": "Land", LANDING: "Land", "GPS-RESCUE": "GPS Rescue" }) : "Drop"} after ${delay ? Number(delay) / 10 : 1.5} s` });
  }
  return facts.filter((fact) => fact.value);
}

/** The video channel a backup sets: its band's letter and channel with the frequency, from the VTX
 *  table, or the frequency alone. Null for an HD system or a channel left unset. */
export function vtxChannel(read) {
  const band = Number(settingOf(read, "vtx_band")), channel = Number(settingOf(read, "vtx_channel")), freq = Number(settingOf(read, "vtx_freq"));
  const power = Number(settingOf(read, "vtx_power"));
  const label = power > 0 ? read.vtxTable.powerLabels[power - 1] : null;
  const powerWords = label ? `, power ${label}` : "";
  if (band > 0 && channel > 0) {
    const row = read.vtxTable.bands.find((one) => one.number === band);
    const mhz = row?.frequencies?.[channel - 1] || freq || null;
    return `${row ? row.letter : `band ${band} `}${channel}${mhz ? `, ${mhz} MHz` : ""}${powerWords}`;
  }
  if (freq > 0) return `${freq} MHz${powerWords}`;
  return null;
}

const auxName = (channel) => `AUX ${channel + 1} (channel ${channel + 5})`;
/** Where a mode's range sits on its switch: low, middle or high, in a three-position switch's thirds. */
function rangeWords({ low, high }) {
  const middle = (low + high) / 2;
  const where = high <= 1350 ? "low" : low >= 1650 ? "high" : middle > 1350 && middle < 1650 ? "middle" : "part way";
  return `${where} (${low}–${high})`;
}

/** The switches a backup sets, in Betaflight's order: each mode with its switch and where on it. */
export function switchesOf(read) {
  if (!read || read.problem) return [];
  return read.aux.filter((one) => one.high > one.low && modeNames[one.mode] !== undefined && one.linked === 0)
    .map((one) => ({ mode: modeNames[one.mode], also: modeAlso[one.mode] ?? null, channel: one.channel, aux: auxName(one.channel), low: one.low, high: one.high, where: rangeWords(one), logic: one.logic === 1 ? "AND" : "OR" }));
}

/** The battery alarms a backup sets: `{ label, value }` each. */
export function batteryFacts(read) {
  if (!read || read.problem) return [];
  const facts = [];
  const capacity = Number(settingOf(read, "bat_capacity"));
  if (capacity > 0) facts.push({ label: "Pack size it counts against", value: `${capacity} mAh` });
  else if (!read.diff || settingOf(read, "bat_capacity") !== undefined) facts.push({ label: "Pack size it counts against", value: "Not set" });
  const cells = Number(settingOf(read, "force_battery_cell_count"));
  if (cells > 0) facts.push({ label: "Cells", value: `${cells}S, always` });
  const warn = cellVolts(settingOf(read, "vbat_warning_cell_voltage")), low = cellVolts(settingOf(read, "vbat_min_cell_voltage")), full = cellVolts(settingOf(read, "vbat_max_cell_voltage"));
  if (warn) facts.push({ label: "Warns at", value: `${warn} a cell` });
  if (low) facts.push({ label: "Empty at", value: `${low} a cell` });
  if (full) facts.push({ label: "Full at", value: `${full} a cell` });
  return facts;
}

/** What a backup is, in a few words: "diff all, Betaflight 2026.6.2". */
export function backupWords(read) {
  if (!read || read.problem) return "";
  const what = read.diff ? (read.profiles.rate.length > 1 ? "diff all" : "diff") : "dump";
  return [what, read.version && `Betaflight ${read.version}`].filter(Boolean).join(", ");
}
