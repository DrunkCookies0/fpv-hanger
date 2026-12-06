// A whoop's tunes. Each blackbox log's header carries the settings the whoop flew on, so a change of
// tune is noticed by itself: every flight belongs to the tune in its log, and a tune is the same
// tune whenever its settings are. Here: which settings make a tune, and their names in Betaflight's
// CLI (as Betaflight 2026.6 has them); what changed from one tune to the next, in the words
// Betaflight's app uses; how each tune flew; the lines to paste into the CLI to put a tune back; and
// what a pasted `diff all` holds. Nothing here touches a page or a file.

import { types as rateTypes, topOf, centerOf, shown } from "./rates.js";

// ---- Which settings make a tune

const offOn = ["OFF", "ON"];
const lowpass = ["PT1", "BIQUAD", "PT2", "PT3"];
/** Settings the log writes as a number and the CLI takes as a name, in Betaflight's order. */
const named = {
  rates_type: ["BETAFLIGHT", "RACEFLIGHT", "KISS", "ACTUAL", "QUICK"],
  simplified_pids_mode: ["OFF", "RP", "RPY"],
  simplified_dterm_filter: offOn, simplified_gyro_filter: offOn,
  gyro_lpf1_type: lowpass, gyro_lpf2_type: lowpass, dterm_lpf1_type: lowpass, dterm_lpf2_type: lowpass,
  feedforward_averaging: ["OFF", "2_POINT", "3_POINT", "4_POINT"],
  iterm_relax: ["OFF", "RP", "RPY", "RP_INC", "RPY_INC"], iterm_relax_type: ["GYRO", "SETPOINT"],
  tpa_mode: ["PD", "D", "PDS"], tpa_low_always: offOn, throttle_limit_type: ["OFF", "SCALE", "CLIP"],
  pid_at_min_throttle: offOn, use_integrated_yaw: offOn, rc_smoothing: offOn,
};

/** Header lines that hold several settings at once, and the CLI's name for each. */
const several = {
  rollPID: ["p_roll", "i_roll", "d_roll"], pitchPID: ["p_pitch", "i_pitch", "d_pitch"], yawPID: ["p_yaw", "i_yaw", "d_yaw"],
  d_max: ["d_max_roll", "d_max_pitch", "d_max_yaw"], d_min: ["d_min_roll", "d_min_pitch", "d_min_yaw"],
  ff_weight: ["f_roll", "f_pitch", "f_yaw"],
  rc_rates: ["roll_rc_rate", "pitch_rc_rate", "yaw_rc_rate"], rates: ["roll_srate", "pitch_srate", "yaw_srate"],
  rc_expo: ["roll_expo", "pitch_expo", "yaw_expo"], rate_limits: ["roll_rate_limit", "pitch_rate_limit", "yaw_rate_limit"],
  gyro_lpf1_dyn_hz: ["gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz"], dterm_lpf1_dyn_hz: ["dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz"],
  gyro_notch_hz: ["gyro_notch1_hz", "gyro_notch2_hz"], gyro_notch_cutoff: ["gyro_notch1_cutoff", "gyro_notch2_cutoff"],
};

/**
 * The settings of a tune, by group, in the order they are listed and pasted: each the CLI's name
 * (a header line in `several` stands for its parts). Those the log has and Betaflight's CLI has by
 * the same name; the modes, ports, OSD and radio are not in a log, which is what a `diff all` keeps.
 */
export const tuneGroups = [
  ["rates", "Rates", ["rates_type", "rc_rates", "rates", "rc_expo", "rate_limits", "thr_mid", "thr_expo"]],
  ["sliders", "Sliders", ["simplified_pids_mode", "simplified_master_multiplier", "simplified_pi_gain", "simplified_d_gain", "simplified_d_max_gain", "simplified_dmax_gain",
    "simplified_feedforward_gain", "simplified_i_gain", "simplified_pitch_d_gain", "simplified_pitch_pi_gain",
    "simplified_gyro_filter", "simplified_gyro_filter_multiplier", "simplified_dterm_filter", "simplified_dterm_filter_multiplier"]],
  ["pids", "PIDs", ["rollPID", "pitchPID", "yawPID", "d_max", "d_min", "d_max_gain", "d_min_gain", "d_max_advance", "d_min_advance", "ff_weight"]],
  ["filters", "Filters", ["gyro_lpf1_type", "gyro_lpf1_static_hz", "gyro_lpf1_dyn_hz", "gyro_lpf1_dyn_expo", "gyro_lpf2_type", "gyro_lpf2_static_hz",
    "gyro_notch_hz", "gyro_notch_cutoff", "dterm_lpf1_type", "dterm_lpf1_static_hz", "dterm_lpf1_dyn_hz", "dterm_lpf1_dyn_expo",
    "dterm_lpf2_type", "dterm_lpf2_static_hz", "dterm_notch_hz", "dterm_notch_cutoff", "yaw_lowpass_hz",
    "dyn_notch_count", "dyn_notch_q", "dyn_notch_min_hz", "dyn_notch_max_hz",
    "rpm_filter_harmonics", "rpm_filter_weights", "rpm_filter_q", "rpm_filter_min_hz", "rpm_filter_fade_range_hz", "rpm_filter_lpf_hz"]],
  ["feedforward", "Feedforward", ["feedforward_transition", "feedforward_averaging", "feedforward_smooth_factor", "feedforward_jitter_factor",
    "feedforward_boost", "feedforward_max_rate_limit", "feedforward_yaw_hold_gain", "feedforward_yaw_hold_time"]],
  ["more", "More", ["iterm_relax", "iterm_relax_type", "iterm_relax_cutoff", "iterm_windup", "anti_gravity_gain", "anti_gravity_cutoff_hz", "anti_gravity_p_gain",
    "tpa_mode", "tpa_rate", "tpa_breakpoint", "tpa_low_rate", "tpa_low_breakpoint", "tpa_low_always",
    "thrust_linear", "motor_output_limit", "throttle_boost", "throttle_boost_cutoff", "throttle_limit_type", "throttle_limit_percent",
    "dyn_idle_min_rpm", "dyn_idle_p_gain", "dyn_idle_i_gain", "dyn_idle_d_gain", "dyn_idle_max_increase", "motor_idle", "dshot_idle_value",
    "vbat_sag_compensation", "pidsum_limit", "pidsum_limit_yaw", "use_integrated_yaw", "pid_at_min_throttle", "deadband", "yaw_deadband",
    "mixer_type", "rc_smoothing", "rc_smoothing_auto_factor", "rc_smoothing_auto_factor_throttle", "rc_smoothing_setpoint_cutoff", "rc_smoothing_throttle_cutoff"]],
];
const headerKeys = tuneGroups.flatMap(([, , keys]) => keys);
const groupOfHeader = Object.fromEntries(tuneGroups.flatMap(([group, , keys]) => keys.map((key) => [key, group])));

/**
 * A tune as the CLI names it, from a log's header: `{ cliName: value }`, every value as the CLI
 * takes it ("PT1", "ACTUAL", "33", "100,100,100"). Settings the log doesn't have are left out.
 */
export function tuneOf(header) {
  const tune = {};
  for (const key of headerKeys) {
    const raw = header?.[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const text = String(raw).trim();
    if (several[key]) {
      const parts = text.split(",").map((part) => part.trim());
      several[key].forEach((name, i) => { if (parts[i] !== undefined && parts[i] !== "") tune[name] = parts[i]; });
    } else tune[key] = named[key] && /^\d+$/.test(text) ? named[key][Number(text)] ?? text : text;
  }
  return tune;
}

/**
 * A tune's low-pass filters in a few words each, as Betaflight runs them: a dynamic one from its
 * lowest to its highest, a fixed one at its cutoff, or off. Null for one the tune doesn't say.
 */
export function filterWords(tune) {
  const one = (prefix, n) => {
    const type = tune?.[`${prefix}_lpf${n}_type`], fixed = Number(tune?.[`${prefix}_lpf${n}_static_hz`]);
    const low = Number(tune?.[`${prefix}_lpf${n}_dyn_min_hz`]), high = Number(tune?.[`${prefix}_lpf${n}_dyn_max_hz`]);
    if (type === undefined && !Number.isFinite(fixed)) return null;
    if (n === 1 && low > 0) return `${type ?? ""} ${low}–${high} Hz, moving with the throttle`.trim();
    return fixed > 0 ? `${type ?? ""} ${fixed} Hz`.trim() : "off";
  };
  return { gyroLpf1: one("gyro", 1), gyroLpf2: one("gyro", 2), dtermLpf1: one("dterm", 1), dtermLpf2: one("dterm", 2) };
}

/** Each CLI name's group, its header line's. */
const groupOf = Object.fromEntries(headerKeys.flatMap((key) => (several[key] ?? [key]).map((name) => [name, groupOfHeader[key]])));
const order = Object.fromEntries(headerKeys.flatMap((key) => several[key] ?? [key]).map((name, i) => [name, i]));
const byOrder = (a, b) => (order[a] ?? 999) - (order[b] ?? 999);

/** A short mark of a tune's settings, the same whenever they are. */
export function signatureOf(tune) {
  let hash = 0x811c9dc5;
  const text = Object.keys(tune ?? {}).sort().map((key) => `${key}=${tune[key]}`).join("\n");
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/** Whether two tunes are one: every setting both have is the same, and they share most of them.
 *  A Betaflight update adds a setting or two, which isn't a change of tune; a log whose header was
 *  cut short says less, but what it says is enough when it is twenty settings or more. */
export function sameTune(a, b) {
  const shared = Object.keys(a ?? {}).filter((key) => key in (b ?? {}));
  const sizes = [Object.keys(a ?? {}).length, Object.keys(b ?? {}).length];
  if (shared.length < 0.8 * Math.min(...sizes) || shared.length < Math.min(20, 0.8 * Math.max(...sizes))) return false;
  return shared.every((key) => a[key] === b[key]);
}

// ---- What changed, in Betaflight's app's words

const axisWords = { roll: "Roll", pitch: "Pitch", yaw: "Yaw" };
const sliderWords = {
  simplified_master_multiplier: "Master multiplier", simplified_pi_gain: "Tracking", simplified_d_gain: "Damping",
  simplified_d_max_gain: "Dynamic damping", simplified_dmax_gain: "Dynamic damping", simplified_feedforward_gain: "Stick response",
  simplified_i_gain: "Drift and wobble", simplified_pitch_d_gain: "Pitch damping", simplified_pitch_pi_gain: "Pitch tracking",
  simplified_gyro_filter_multiplier: "Gyro filter slider", simplified_dterm_filter_multiplier: "D-term filter slider",
};
const settingWords = {
  simplified_pids_mode: "PID sliders", simplified_gyro_filter: "Gyro filter slider", simplified_dterm_filter: "D-term filter slider",
  d_max_gain: "D max gain", d_min_gain: "D min gain", d_max_advance: "D max advance", d_min_advance: "D min advance",
  gyro_lpf1_type: "Gyro low-pass 1 type", gyro_lpf1_static_hz: "Gyro low-pass 1", gyro_lpf1_dyn_min_hz: "Gyro low-pass 1 lowest", gyro_lpf1_dyn_max_hz: "Gyro low-pass 1 highest",
  gyro_lpf1_dyn_expo: "Gyro low-pass 1 curve", gyro_lpf2_type: "Gyro low-pass 2 type", gyro_lpf2_static_hz: "Gyro low-pass 2",
  gyro_notch1_hz: "Gyro notch 1", gyro_notch2_hz: "Gyro notch 2", gyro_notch1_cutoff: "Gyro notch 1 cutoff", gyro_notch2_cutoff: "Gyro notch 2 cutoff",
  dterm_lpf1_type: "D-term low-pass 1 type", dterm_lpf1_static_hz: "D-term low-pass 1", dterm_lpf1_dyn_min_hz: "D-term low-pass 1 lowest", dterm_lpf1_dyn_max_hz: "D-term low-pass 1 highest",
  dterm_lpf1_dyn_expo: "D-term low-pass 1 curve", dterm_lpf2_type: "D-term low-pass 2 type", dterm_lpf2_static_hz: "D-term low-pass 2",
  dterm_notch_hz: "D-term notch", dterm_notch_cutoff: "D-term notch cutoff", yaw_lowpass_hz: "Yaw low-pass",
  dyn_notch_count: "Dynamic notches", dyn_notch_q: "Dynamic notch Q", dyn_notch_min_hz: "Dynamic notch lowest", dyn_notch_max_hz: "Dynamic notch highest",
  rpm_filter_harmonics: "RPM filter harmonics", rpm_filter_weights: "RPM filter weights", rpm_filter_q: "RPM filter Q", rpm_filter_min_hz: "RPM filter lowest",
  rpm_filter_fade_range_hz: "RPM filter fade", rpm_filter_lpf_hz: "RPM filter low-pass",
  feedforward_transition: "Feedforward transition", feedforward_averaging: "Feedforward averaging", feedforward_smooth_factor: "Feedforward smoothing",
  feedforward_jitter_factor: "Feedforward jitter reduction", feedforward_boost: "Feedforward boost", feedforward_max_rate_limit: "Feedforward max rate limit",
  feedforward_yaw_hold_gain: "Yaw hold gain", feedforward_yaw_hold_time: "Yaw hold time",
  iterm_relax: "I-term relax", iterm_relax_type: "I-term relax type", iterm_relax_cutoff: "I-term relax cutoff", iterm_windup: "I-term windup",
  anti_gravity_gain: "Anti-gravity", anti_gravity_cutoff_hz: "Anti-gravity cutoff", anti_gravity_p_gain: "Anti-gravity P",
  tpa_mode: "TPA mode", tpa_rate: "TPA", tpa_breakpoint: "TPA breakpoint", tpa_low_rate: "Low TPA", tpa_low_breakpoint: "Low TPA breakpoint", tpa_low_always: "Low TPA always",
  thrust_linear: "Thrust linear", motor_output_limit: "Motor output limit", throttle_boost: "Throttle boost", throttle_boost_cutoff: "Throttle boost cutoff",
  throttle_limit_type: "Throttle limit", throttle_limit_percent: "Throttle limit percent",
  dyn_idle_min_rpm: "Dynamic idle", dyn_idle_p_gain: "Dynamic idle P", dyn_idle_i_gain: "Dynamic idle I", dyn_idle_d_gain: "Dynamic idle D", dyn_idle_max_increase: "Dynamic idle increase",
  motor_idle: "Motor idle", dshot_idle_value: "Motor idle", vbat_sag_compensation: "Sag compensation", pidsum_limit: "PID sum limit", pidsum_limit_yaw: "Yaw PID sum limit",
  use_integrated_yaw: "Integrated yaw", pid_at_min_throttle: "PIDs at zero throttle", deadband: "Deadband", yaw_deadband: "Yaw deadband", mixer_type: "Mixer",
  rc_smoothing: "RC smoothing", rc_smoothing_auto_factor: "RC smoothing factor", rc_smoothing_auto_factor_throttle: "Throttle smoothing factor",
  rc_smoothing_setpoint_cutoff: "RC smoothing cutoff", rc_smoothing_throttle_cutoff: "Throttle smoothing cutoff",
  rates_type: "Rates type", thr_mid: "Throttle mid", thr_expo: "Throttle expo",
};
/** Settings in hertz: shown with it. */
const inHertz = (name) => /_hz$/.test(name) || /notch\d?_cutoff$/.test(name);

/** One CLI setting's name in Betaflight's app's words, and its value as shown there. */
function wordsFor(name, value) {
  const axisSetting = /^(p|i|d|f|d_max|d_min)_(roll|pitch|yaw)$/.exec(name);
  if (axisSetting) {
    const what = { p: "P", i: "I", d: "D", f: "feedforward", d_max: "D max", d_min: "D min" }[axisSetting[1]];
    return { label: `${axisWords[axisSetting[2]]} ${what}`, value: String(value) };
  }
  const rate = /^(roll|pitch|yaw)_(rc_rate|srate|expo|rate_limit)$/.exec(name);
  if (rate) return { label: `${axisWords[rate[1]]} ${{ rc_rate: "RC rate", srate: "rate", expo: "expo", rate_limit: "rate limit" }[rate[2]]}`, value: String(value) };
  if (sliderWords[name]) return { label: sliderWords[name], value: (Number(value) / 100).toFixed(2) };
  const label = settingWords[name] ?? `${name[0].toUpperCase()}${name.slice(1).replace(/_/g, " ")}`;
  const unit = inHertz(name) && /^\d+$/.test(String(value)) ? " Hz" : "";
  return { label, value: `${value}${unit}` };
}

/** A tune's rates on one axis, as rates.js reads them. */
function axisRates(tune, axis) {
  const n = (key) => (tune[key] !== undefined ? Number(tune[key]) : NaN);
  const rc = n(`${axis}_rc_rate`), srate = n(`${axis}_srate`), expo = n(`${axis}_expo`), limit = n(`${axis}_rate_limit`);
  if (![rc, srate, expo].every(Number.isFinite)) return null;
  return { rc, srate, expo, limit: Number.isFinite(limit) && limit > 0 ? limit : 1998 };
}
const typeOf = (tune) => (Object.hasOwn(rateTypes, tune?.rates_type) ? tune.rates_type : "BETAFLIGHT");

/** A tune's rates, each axis's turn at full stick and in the centre, in degrees a second. */
export function ratesFelt(tune) {
  const type = typeOf(tune);
  const out = {};
  for (const axis of ["roll", "pitch", "yaw"]) {
    const set = axisRates(tune ?? {}, axis);
    out[axis] = set ? { top: Math.round(topOf(type, set)), centre: Math.round(centerOf(type, set)), expo: shown(type, "expo", set.expo) } : null;
  }
  return { type, ...out };
}

/**
 * What changed from one tune to another: each `{ group, key, label, from, to, text, derived }`,
 * in the order they are listed. Settings only one of them has are left out. The rates are told as
 * the turn each axis is asked for, and roll and pitch together when they moved alike. A PID or a
 * filter that moved because its slider did is `derived`: the slider is the change.
 */
export function tuneChanges(from, to) {
  if (!from || !to) return [];
  const names = Object.keys(to).filter((name) => name in from && from[name] !== to[name]).sort(byOrder);
  const changed = new Set(names);
  const items = [];
  // The rates, as the pilot feels them.
  if (names.some((name) => groupOf[name] === "rates")) {
    const before = ratesFelt(from), after = ratesFelt(to);
    if (before.type !== after.type) items.push({ group: "rates", key: "rates_type", label: "Rates type", from: before.type, to: after.type });
    const axisItems = [];
    for (const axis of ["roll", "pitch", "yaw"]) {
      const a = before[axis], b = after[axis];
      if (!a || !b) continue;
      if (a.top !== b.top) axisItems.push({ axis, what: "rate", from: `${a.top}`, to: `${b.top} °/s` });
      if (a.centre !== b.centre) axisItems.push({ axis, what: "centre", from: `${a.centre}`, to: `${b.centre} °/s` });
      if (a.top === b.top && a.centre === b.centre && a.expo !== b.expo) axisItems.push({ axis, what: "expo", from: a.expo, to: b.expo });
    }
    // Roll and pitch said once when they moved alike.
    for (const one of axisItems) {
      if (one.done) continue;
      const twin = one.axis === "roll" && axisItems.find((other) => other.axis === "pitch" && other.what === one.what && other.from === one.from && other.to === one.to);
      if (twin) twin.done = true;
      items.push({ group: "rates", key: `${one.axis}_${one.what}`, label: `${twin ? "Roll and pitch" : axisWords[one.axis]} ${one.what}`, from: one.from, to: one.to });
    }
    for (const name of ["thr_mid", "thr_expo"]) if (changed.has(name)) items.push({ group: "rates", key: name, ...pair(name, from, to) });
  }
  const sliders = (to.simplified_pids_mode ?? "OFF") !== "OFF" && (from.simplified_pids_mode ?? "OFF") !== "OFF";
  const pidSliderMoved = names.some((name) => /^simplified_(master|pi_|d_gain|d_max|dmax|feedforward|i_gain|pitch)/.test(name));
  const gyroSlider = to.simplified_gyro_filter === "ON" && from.simplified_gyro_filter === "ON" && changed.has("simplified_gyro_filter_multiplier");
  const dtermSlider = to.simplified_dterm_filter === "ON" && from.simplified_dterm_filter === "ON" && changed.has("simplified_dterm_filter_multiplier");
  for (const name of names) {
    const group = groupOf[name];
    if (group === "rates") continue;
    const derived = (group === "pids" && sliders && pidSliderMoved && /^(p|i|d|f|d_max|d_min)_(roll|pitch|yaw)$/.test(name))
      || (gyroSlider && /^gyro_lpf\d_(static|dyn)/.test(name)) || (dtermSlider && /^dterm_lpf\d_(static|dyn)/.test(name));
    items.push({ group, key: name, ...pair(name, from, to), derived });
  }
  const groupRank = Object.fromEntries(["sliders", "pids", "rates", "filters", "feedforward", "more"].map((group, i) => [group, i]));
  return items.map((item) => ({ derived: false, ...item, text: `${item.label} ${item.from} → ${item.to}` }))
    .sort((a, b) => groupRank[a.group] - groupRank[b.group]);
}
function pair(name, from, to) {
  const a = wordsFor(name, from[name]), b = wordsFor(name, to[name]);
  return { label: a.label, from: a.value.replace(/ Hz$/, ""), to: b.value };
}

/** The changes in a line: the first few that aren't derived, and how many more. */
export function changeLine(items, most = 3) {
  const said = items.filter((item) => !item.derived);
  if (said.length === 0) return "";
  const first = said.slice(0, most).map((item) => item.text).join(", ");
  const more = said.length - most;
  return more > 0 ? `${first}, and ${more} more` : first;
}

// ---- How a tune flew

/** A flight counts towards how a tune flew once it has been in the air this long, in seconds. */
export const feelMinimum = 10;

const median = (values) => {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * What a flight says about how its tune answered the sticks: the overshoot after quick moves on
 * roll and pitch (in % past the stick), how long the whoop took to get halfway there (ms), the
 * motors' buzz (%), and the wobble after a chop of the throttle (°/s). The overshoot isn't
 * trusted with a lot of buzz, or with too few quick moves.
 */
export function feelRow(f) {
  if (!f || f.tooShort || f.missing) return null;
  const buzz = median(f.motors?.hfNoisePct ?? []);
  const step = (axis) => {
    const s = f.step?.[axis];
    return s && s.windows >= 10 && Number.isFinite(s.peak) && !(buzz >= 6) ? Math.round((s.peak - 1) * 1000) / 10 : null;
  };
  const delays = ["roll", "pitch"].map((axis) => f.step?.[axis]?.latencyMs).filter(Number.isFinite);
  return {
    flyingSeconds: f.flyingSeconds ?? 0,
    overshootRoll: step("roll"), overshootPitch: step("pitch"),
    delay: delays.length ? Math.round((delays.reduce((a, b) => a + b, 0) / delays.length) * 10) / 10 : null,
    buzz: buzz === null ? null : Math.round(buzz * 10) / 10,
    propwash: f.propwash?.chops >= 3 && Number.isFinite(f.propwash?.medianDps) ? f.propwash.medianDps : null,
  };
}

/** What is told of how a tune flew, and how far each must move to count as a change. */
const measures = [
  { key: "overshootRoll", label: "Roll overshoot", unit: "%", places: 0, move: (a, b) => Math.abs(b - a) >= 3 },
  { key: "overshootPitch", label: "Pitch overshoot", unit: "%", places: 0, move: (a, b) => Math.abs(b - a) >= 3 },
  { key: "delay", label: "Delay", unit: " ms", places: 0, move: (a, b) => Math.abs(b - a) >= 1 },
  { key: "buzz", label: "Buzz", unit: "%", places: 1, move: (a, b) => Math.abs(b - a) >= 0.8 && Math.max(a, b) >= 1.25 * Math.min(a, b) },
  { key: "propwash", label: "Propwash", unit: " °/s", places: 0, move: (a, b) => Math.abs(b - a) >= 1 && Math.max(a, b) >= 1.25 * Math.min(a, b) },
];
export const feelMeasures = measures.map(({ key, label, unit, places }) => ({ key, label, unit, places }));
/** A measure as it is shown: "14%", "9 ms", "3.1%". */
export function feelValue(key, value, withUnit = true) {
  const measure = measures.find((one) => one.key === key);
  if (!measure || value === null || value === undefined || !Number.isFinite(value)) return "–";
  return `${value.toFixed(measure.places)}${withUnit ? measure.unit : ""}`;
}

/** How a set of flights flew: each measure's middle value and how many flights gave it. */
export function feelOf(rows) {
  const counted = rows.filter((row) => row && (row.flyingSeconds ?? 0) >= feelMinimum);
  const out = { flights: counted.length };
  for (const { key } of measures) {
    const values = counted.map((row) => row[key]).filter(Number.isFinite);
    out[key] = values.length ? Math.round(median(values) * 10) / 10 : null;
    out[`${key}Count`] = values.length;
  }
  return out;
}

/**
 * How a tune flew against the one before it: `{ level, text }`, level "good" when something got
 * better and nothing worse, "warn" the other way, else "note". It needs two flights on each.
 */
export function resultOf(feel, before, beforeName) {
  const need = 2;
  if (feel.flights < need) {
    const more = need - feel.flights;
    return { level: "note", text: `Fly ${more === 1 ? "one more pack" : "two packs"} on it to see how it flies.` };
  }
  const own = measures.filter(({ key }) => feel[key] !== null).map(({ key, label }) => `${label.toLowerCase()} ${feelValue(key, feel[key])}`);
  if (!before || before.flights < need) {
    return { level: "note", text: own.length ? `${sentence(own.join(", "))} over ${feel.flights} flights.` : `${feel.flights} flights.` };
  }
  const moved = [], same = [];
  let better = 0, worse = 0;
  for (const { key, label, move } of measures) {
    const a = before[key], b = feel[key];
    if (a === null || b === null || before[`${key}Count`] < need || feel[`${key}Count`] < need) continue;
    if (move(a, b)) {
      moved.push(`${moved.length ? label.toLowerCase() : label} ${feelValue(key, a, false)} → ${feelValue(key, b)}`);
      if (b < a) better += 1; else worse += 1;
    } else same.push(label.toLowerCase());
  }
  const parts = [];
  if (moved.length) parts.push(`${moved.join(", ")}.`);
  if (same.length) parts.push(`${sentence(listed(same))} about the same.`);
  parts.push(`${feel.flights} flights against ${before.flights} on ${beforeName}.`);
  return { level: better && !worse ? "good" : worse && !better ? "warn" : "note", text: parts.join(" ") };
}
const sentence = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

// ---- A whoop's tunes, from its flights

/**
 * A whoop's tunes from its flights, each `{ at, tune, firmware, feel }` (`tune` as `tuneOf` gives
 * it, null when its log's header wasn't read). Each tune: its number in the order first flown, its
 * settings, when it was first and last flown, its flights and time in the air, what changed from the
 * tune flown before it, when it was gone back to, how it flew and how that compares. Newest flown
 * first, so the one flying now leads.
 */
export function tuneHistory(rows) {
  // Flights from one log share its time: they go in the order they are in it.
  const flown = rows.filter((row) => row?.tune && Object.keys(row.tune).length > 0)
    .sort((a, b) => String(a.at).localeCompare(String(b.at)) || (a.index ?? 0) - (b.index ?? 0));
  const tunes = [];
  const runs = [];
  for (const [place, row] of flown.entries()) {
    let tune = [...tunes].reverse().find((one) => sameTune(one.values, row.tune));
    if (!tune) {
      tune = { number: tunes.length + 1, values: { ...row.tune }, signatures: new Set(), firmware: row.firmware ?? null, rows: [], first: row.at, before: runs.at(-1)?.tune ?? null };
      tunes.push(tune);
    }
    for (const [key, value] of Object.entries(row.tune)) if (!(key in tune.values)) tune.values[key] = value;
    tune.signatures.add(signatureOf(row.tune));
    tune.rows.push(row);
    tune.last = row.at;
    tune.lastPlace = place;
    if (row.firmware) tune.firmware = row.firmware;
    if (runs.at(-1)?.tune !== tune) runs.push({ tune, at: row.at });
  }
  const current = runs.at(-1)?.tune ?? null;
  const feelOfTune = (tune) => feelOf(tune.rows.map((row) => ({ ...row.feel, flyingSeconds: row.feel?.flyingSeconds ?? row.flyingSeconds })));
  for (const tune of tunes) tune.feel = feelOfTune(tune);
  return tunes.map((tune) => {
    const feel = tune.feel;
    const name = `Tune ${tune.number}`;
    const before = tune.before;
    const changes = before ? tuneChanges(before.values, tune.values) : [];
    const myRuns = runs.filter((run) => run.tune === tune);
    const lastRun = myRuns.at(-1);
    const backFrom = myRuns.length > 1 ? runs[runs.indexOf(lastRun) - 1]?.tune ?? null : null;
    // How it flew is set against the last tune flown before it that was flown enough to say: a
    // tune tried for one pack on the way says too little.
    const firstRun = runs.indexOf(myRuns[0]);
    const against = runs.slice(0, firstRun).reverse().map((run) => run.tune).find((one) => one !== tune && one.feel.flights >= 2) ?? before;
    const beforeFeel = against ? against.feel : null;
    return {
      id: signatureOf(tune.values), signatures: [...tune.signatures], number: tune.number, name, values: tune.values, firmware: tune.firmware,
      first: tune.first, last: tune.last, flights: tune.rows.length,
      flyingSeconds: Math.round(tune.rows.reduce((sum, row) => sum + (row.flyingSeconds ?? 0), 0)),
      current: tune === current,
      before: before ? `Tune ${before.number}` : null, changes, change: changeLine(changes),
      back: backFrom ? { at: lastRun.at, from: `Tune ${backFrom.number}` } : null,
      feel, result: resultOf(feel, beforeFeel, against ? `Tune ${against.number}` : ""), lastPlace: tune.lastPlace,
    };
  }).sort((a, b) => b.lastPlace - a.lastPlace).map(({ lastPlace, ...tune }) => tune);
}

/** The tune among a whoop's that is `values`, as the feel to match is kept: by its settings, which
 *  stay the same however its flights come and go. */
export const tuneLike = (history, values) => (values ? history.find((tune) => sameTune(tune.values, values)) ?? null : null);

// ---- The lines to paste into Betaflight's CLI

/** `set` lines for a tune's settings, all of them or those named, in the order Betaflight lists them. */
export function setLines(tune, names = Object.keys(tune ?? {})) {
  return names.filter((name) => tune?.[name] !== undefined).sort(byOrder).map((name) => `set ${name} = ${tune[name]}`);
}

/** The lines that turn `from` into `to`: the settings both have that differ, at `to`'s values. */
export function linesBetween(from, to) {
  return setLines(to, Object.keys(to ?? {}).filter((name) => name in (from ?? {}) && from[name] !== to[name]));
}

/** The rates' lines alone. */
export const rateLines = (tune) => setLines(tune, Object.keys(tune ?? {}).filter((name) => groupOf[name] === "rates"));

/** Text to paste into the CLI: a line saying what it is, the settings, and save. */
export function cliText(title, lines) {
  return [`# ${title.replace(/\s*\n\s*/g, " ")}`, ...lines, "save", ""].join("\n");
}

// ---- A pasted diff all

/** What a pasted `diff all` from Betaflight's CLI says: its firmware, the craft's name, how many
 *  lines, and the settings of the profiles chosen when it was made. A problem when it isn't one. */
export function readDiffAll(text) {
  const all = String(text ?? "");
  if (all.length > 512 * 1024) return { problem: "That's far longer than a diff all: copy just what the CLI printed." };
  const lines = all.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const version = lines.map((line) => /^#\s*(?:Betaflight|BTFL)\s*\/\s*\S+.*?\s(\d{1,4}\.\d+\.\d+(?:-[\w.]+)?)\b/i.exec(line)?.[1]).find(Boolean) ?? null;
  const sets = lines.filter((line) => /^set\s+[a-z0-9_]+\s*=/i.test(line));
  if (!version && sets.length < 3) return { problem: "That doesn't look like Betaflight's diff all. In Betaflight's CLI tab, type diff all, press Return, then copy everything it printed." };
  const craft = lines.map((line) => /^set\s+name\s*=\s*(.+)$/i.exec(line)?.[1] ?? /^#\s*name:\s*(.+)$/i.exec(line)?.[1]).find(Boolean) ?? null;
  // The settings as they apply: those for the whole flight controller, and those of the PID profile
  // and rate profile it was left on (the last profile lines of a diff all put them back).
  let section = "master";
  const bySection = { master: {} };
  let pid = "0", rate = "0";
  for (const line of lines) {
    const profile = /^(profile|rateprofile)\s+(\d+)$/i.exec(line);
    if (profile) {
      section = `${profile[1].toLowerCase()} ${profile[2]}`;
      if (profile[1].toLowerCase() === "profile") pid = profile[2]; else rate = profile[2];
      bySection[section] ??= {};
      continue;
    }
    const set = /^set\s+([a-z0-9_]+)\s*=\s*(.*)$/i.exec(line);
    if (set) bySection[section][set[1].toLowerCase()] = set[2].trim();
  }
  const settings = { ...bySection.master, ...(bySection[`profile ${pid}`] ?? {}), ...(bySection[`rateprofile ${rate}`] ?? {}) };
  return { version, craft, lines: lines.length, settings };
}

/**
 * Whether a diff all agrees with a tune: of the tune's settings the diff names (a diff all names
 * only those changed from Betaflight's own), how many it has and which differ.
 */
export function diffAgrees(settings, tune) {
  const named = Object.keys(tune ?? {}).filter((name) => name in (settings ?? {}));
  const differ = named.filter((name) => String(settings[name]).toUpperCase() !== String(tune[name]).toUpperCase()).sort(byOrder);
  return { checked: named.length, differ: differ.map((name) => wordsFor(name, tune[name]).label) };
}

// ---- Against the feel to match

/**
 * A whoop's tune against the feel to match: what differs in how they flew, and what to try. Each
 * advice line is a step a pilot takes in Betaflight's app.
 */
export function againstFeel(mine, theirs, theirName) {
  const advice = [];
  const gap = (key) => (mine.feel[key] !== null && theirs.feel[key] !== null && mine.feel[`${key}Count`] >= 2 && theirs.feel[`${key}Count`] >= 2 ? mine.feel[key] - theirs.feel[key] : null);
  const axes = ["overshootRoll", "overshootPitch"].filter((key) => gap(key) !== null);
  const worst = axes.sort((a, b) => Math.abs(gap(b)) - Math.abs(gap(a)))[0];
  const both = worst && `${feelValue(worst, mine.feel[worst])} against ${feelValue(worst, theirs.feel[worst])} on ${worst === "overshootRoll" ? "roll" : "pitch"}`;
  if (worst && gap(worst) >= 5) advice.push({ level: "note", text: `It overshoots more than ${theirName}, ${both}: a step more Damping, or a step less Tracking, brings it closer.` });
  // Less overshoot isn't a fault to put right: it is said, not prescribed.
  else if (worst && gap(worst) <= -5) advice.push({ level: "note", text: `It overshoots less than ${theirName}, ${both}, so it may feel a little softer. Leave it unless it does.` });
  const late = gap("delay");
  if (late !== null && late >= 2) advice.push({ level: "note", text: `It answers ${Math.round(late)} ms later than ${theirName}: its filters hold it back more. Try the gyro or D-term filter slider a step higher, and feel the motors after a pack.` });
  const buzz = gap("buzz");
  if (buzz !== null && buzz >= 1 && mine.feel.buzz >= 1.4 * theirs.feel.buzz) advice.push({ level: "warn", text: `It buzzes more than ${theirName}: look at its props before changing the tune.` });
  const rates = rateLines(theirs.values).filter((line) => !rateLines(mine.values).includes(line));
  if (rates.length) advice.push({ level: "note", text: `Its rates aren't ${theirName}'s, so the sticks ask it for different turns. Copy ${theirName}'s rates across.` });
  const flewEnough = mine.feel.flights >= 2 && theirs.feel.flights >= 2;
  if (!flewEnough) advice.push({ level: "note", text: `Fly ${mine.feel.flights < 2 ? "this whoop" : theirName} on its tune a little more to compare how they answer.` });
  else if (advice.length === 0) advice.push({ level: "good", text: `It answers the sticks like ${theirName}.` });
  const changes = tuneChanges(mine.values, theirs.values);
  return { advice, ratesDiffer: rates.length > 0, changes, onlyRates: changes.length > 0 && changes.every((change) => change.group === "rates") };
}
