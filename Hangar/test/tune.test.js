// A whoop's tunes: read from a log's header, told apart, what changed, how each flew, the CLI lines
// and a pasted diff all. The settings here are made up.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tuneOf, sameTune, signatureOf, tuneChanges, changeLine, ratesFelt, filterWords, feelRow, feelOf, resultOf,
  tuneHistory, tuneLike, setLines, linesBetween, rateLines, cliText, readDiffAll, diffAgrees, againstFeel,
} from "../shared/tune.js";
import { headerFacts } from "../shared/flight.js";

/** A header as Betaflight 2026.6 writes one, made up. */
const header = (more = {}) => ({
  "Firmware revision": "Betaflight 2026.6.2 (00000000) STM32G474", "Craft name": "Made-up", levelPID: "50,75,75",
  rates_type: "3", rc_rates: "9,9,12", rates: "67,67,50", rc_expo: "40,40,20", rate_limits: "1998,1998,1998", thr_mid: "50", thr_expo: "0",
  rollPID: "40,70,30", pitchPID: "42,74,33", yawPID: "40,70,0", d_max: "40,44,0", d_max_gain: "37", ff_weight: "100,105,100",
  simplified_pids_mode: "2", simplified_master_multiplier: "100", simplified_pi_gain: "100", simplified_d_gain: "100", simplified_d_max_gain: "100",
  simplified_feedforward_gain: "100", simplified_i_gain: "100", simplified_pitch_d_gain: "100", simplified_pitch_pi_gain: "100",
  simplified_gyro_filter: "1", simplified_gyro_filter_multiplier: "100", simplified_dterm_filter: "1", simplified_dterm_filter_multiplier: "100",
  gyro_lpf1_type: "0", gyro_lpf1_static_hz: "0", gyro_lpf1_dyn_hz: "0,500", gyro_lpf2_type: "0", gyro_lpf2_static_hz: "500",
  dterm_lpf1_type: "2", dterm_lpf1_static_hz: "75", dterm_lpf1_dyn_hz: "75,150", dterm_lpf2_type: "0", dterm_lpf2_static_hz: "150",
  feedforward_averaging: "1", iterm_relax: "1", iterm_relax_type: "1", tpa_mode: "1", mixer_type: "LEGACY", rpm_filter_weights: "100,100,100",
  ...more,
});

test("a tune is read from a log's header as the CLI names it", () => {
  const tune = tuneOf(header());
  assert.equal(tune.p_roll, "40");
  assert.equal(tune.d_pitch, "33");
  assert.equal(tune.d_max_pitch, "44");
  assert.equal(tune.f_yaw, "100");
  assert.equal(tune.roll_rc_rate, "9");
  assert.equal(tune.yaw_srate, "50");
  assert.equal(tune.dterm_lpf1_dyn_max_hz, "150");
  assert.equal(tune.rates_type, "ACTUAL");
  assert.equal(tune.dterm_lpf1_type, "PT2");
  assert.equal(tune.feedforward_averaging, "2_POINT");
  assert.equal(tune.iterm_relax_type, "SETPOINT");
  assert.equal(tune.tpa_mode, "D");
  assert.equal(tune.simplified_pids_mode, "RPY");
  assert.equal(tune.mixer_type, "LEGACY");
  assert.equal(tune.rpm_filter_weights, "100,100,100");
  // Not the tune: the craft, the angle mode's PIDs.
  assert.ok(!("name" in tune) && !Object.keys(tune).some((key) => key.startsWith("p_level") || key === "levelPID"));
  assert.ok(headerFacts(header()).tune.p_roll === "40", "each log's facts carry its tune");
});

test("a tune is the same tune whenever its settings are, Betaflight's new settings aside", () => {
  const a = tuneOf(header()), b = tuneOf(header({ feedforward_boost: "15" }));
  assert.ok(sameTune(a, b), "a setting only one has is no change");
  assert.ok(!sameTune(a, tuneOf(header({ rollPID: "41,70,30" }))));
  assert.equal(signatureOf(a), signatureOf({ ...a }));
  assert.notEqual(signatureOf(a), signatureOf(tuneOf(header({ rollPID: "41,70,30" }))));
  assert.ok(!sameTune(a, { p_roll: "40" }), "a log that says too little isn't taken for the same tune");
});

test("what changed is told as Betaflight's app says it, a slider before the PIDs it moved", () => {
  const before = tuneOf(header());
  const after = tuneOf(header({ simplified_d_gain: "110", rollPID: "40,70,33", pitchPID: "42,74,36", d_max: "44,48,0" }));
  const changes = tuneChanges(before, after);
  assert.equal(changes[0].text, "Damping 1.00 → 1.10");
  assert.ok(changes.filter((change) => change.derived).length === 4, "the D and D max that moved with it are marked");
  assert.equal(changeLine(changes), "Damping 1.00 → 1.10");

  const rates = tuneChanges(before, tuneOf(header({ rates: "72,72,50" })));
  assert.deepEqual(rates.map((change) => change.text), ["Roll and pitch rate 670 → 720 °/s"], "roll and pitch said once when they moved alike");

  const filter = tuneChanges(before, tuneOf(header({ simplified_gyro_filter: "0", gyro_lpf2_static_hz: "600" })));
  assert.deepEqual(filter.map((change) => [change.text, change.derived]), [["Gyro filter slider ON → OFF", false], ["Gyro low-pass 2 500 → 600 Hz", false]]);

  const many = tuneChanges(before, tuneOf(header({ rollPID: "41,71,31", simplified_pids_mode: "0" })));
  assert.match(changeLine(many), /^PID sliders RPY → OFF, Roll P 40 → 41, Roll I 70 → 71, and 1 more$/);
});

test("rates are felt as each axis's turn, and filters said as they run", () => {
  const felt = ratesFelt(tuneOf(header()));
  assert.equal(felt.type, "ACTUAL");
  assert.deepEqual(felt.roll, { top: 670, centre: 90, expo: "0.40" });
  const words = filterWords(tuneOf(header()));
  assert.equal(words.gyroLpf1, "off");
  assert.equal(words.gyroLpf2, "PT1 500 Hz");
  assert.equal(words.dtermLpf1, "PT2 75–150 Hz, moving with the throttle");
  assert.equal(headerFacts(header()).gyroLpf2, "PT1 500 Hz");
});

/** A flight's analysis, made up, as feelRow reads it. */
const flight = ({ peak = 1.15, latency = 9, buzz = 3, wash = 6, seconds = 40 } = {}) => ({
  flyingSeconds: seconds, motors: { hfNoisePct: [buzz, buzz, buzz, buzz] },
  step: { roll: { windows: 30, peak, latencyMs: latency }, pitch: { windows: 30, peak, latencyMs: latency } },
  propwash: { chops: 6, medianDps: wash },
});

test("how a flight answered the sticks, and how a tune flew against the one before", () => {
  assert.deepEqual(feelRow(flight()), { flyingSeconds: 40, overshootRoll: 15, overshootPitch: 15, delay: 9, buzz: 3, propwash: 6 });
  assert.equal(feelRow(flight({ buzz: 7 })).overshootRoll, null, "overshoot isn't trusted through a lot of buzz");
  const before = feelOf([feelRow(flight({ peak: 1.2 })), feelRow(flight({ peak: 1.22 }))]);
  const after = feelOf([feelRow(flight({ peak: 1.13 })), feelRow(flight({ peak: 1.15 })), feelRow(flight({ peak: 1.14, seconds: 4 }))]);
  assert.equal(after.flights, 2, "a hop doesn't count");
  const said = resultOf(after, before, "Tune 1");
  assert.equal(said.level, "good");
  assert.match(said.text, /^Roll overshoot 21 → 14%, pitch overshoot 21 → 14%\. Delay, buzz and propwash about the same\. 2 flights against 2 on Tune 1\.$/);
  assert.match(resultOf(feelOf([feelRow(flight())]), before, "Tune 1").text, /^Fly one more pack on it/);
  assert.equal(resultOf(feelOf([feelRow(flight({ buzz: 5 })), feelRow(flight({ buzz: 5 }))]), feelOf([feelRow(flight()), feelRow(flight())]), "Tune 1").level, "warn");
});

test("a whoop's tunes in order, the one flying now first, with a tune gone back to", () => {
  const one = tuneOf(header()), two = tuneOf(header({ simplified_d_gain: "110", rollPID: "40,70,33" })), three = tuneOf(header({ rates: "72,72,50" }));
  const row = (day, tune, peak = 1.15) => ({ at: `2026-11-${day}T18:00:00.000Z`, tune, firmware: "Betaflight 2026.6.2", flyingSeconds: 40, feel: feelRow(flight({ peak })) });
  const history = tuneHistory([row(10, one, 1.25), row(10, one, 1.25), row(12, two), row(12, two), row(14, three), row(16, two), { at: "2026-11-09T00:00:00.000Z", tune: null }]);
  assert.deepEqual(history.map((tune) => [tune.name, tune.current, tune.flights]), [["Tune 2", true, 3], ["Tune 3", false, 1], ["Tune 1", false, 2]]);
  const [now, third, first] = history;
  assert.equal(first.before, null);
  assert.equal(now.before, "Tune 1");
  assert.equal(now.change, "Damping 1.00 → 1.10");
  assert.deepEqual(now.back, { at: "2026-11-16T18:00:00.000Z", from: "Tune 3" });
  assert.equal(third.change, "Damping 1.10 → 1.00, Roll and pitch rate 670 → 720 °/s");
  assert.equal(now.result.level, "good");
  assert.equal(tuneLike(history, one).name, "Tune 1", "the feel to match is found by its settings");
  assert.equal(tuneLike(history, null), null);
});

test("the lines for the CLI: a whole tune, going back, and the rates alone", () => {
  const now = tuneOf(header({ rollPID: "41,70,30" })), then = tuneOf(header());
  const all = setLines(now);
  assert.equal(all[0], "set rates_type = ACTUAL", "the rates first, as Betaflight lists them");
  assert.ok(all.includes("set p_roll = 41") && all.includes("set dterm_lpf1_type = PT2") && all.includes("set dterm_lpf1_dyn_min_hz = 75"));
  assert.deepEqual(linesBetween(now, then), ["set p_roll = 40"]);
  assert.deepEqual(rateLines(then).slice(0, 2), ["set rates_type = ACTUAL", "set roll_rc_rate = 9"]);
  assert.equal(cliText("Made-up: back to Tune 1", ["set p_roll = 40"]), "# Made-up: back to Tune 1\nset p_roll = 40\nsave\n");
});

const diffAll = `# diff all

# version
# Betaflight / STM32G474 (G474) 2026.6.2 Sep 17 2026 / 00:27:39 (00000000) MSP API: 1.47

# name: Made-up
set name = Made-up
set gyro_lpf2_static_hz = 500

profile 0
set p_roll = 39

profile 1
set p_roll = 40
set d_roll = 30

rateprofile 0
set roll_srate = 67

# restore original profile selection
profile 1

# restore original rateprofile selection
rateprofile 0

# save configuration
save
`;

test("a pasted diff all: its Betaflight, its craft, and the profiles it was left on", () => {
  const read = readDiffAll(diffAll);
  assert.equal(read.version, "2026.6.2");
  assert.equal(read.craft, "Made-up");
  assert.deepEqual(read.settings, { name: "Made-up", gyro_lpf2_static_hz: "500", p_roll: "40", d_roll: "30", roll_srate: "67" });
  assert.match(readDiffAll("hello there").problem, /doesn't look like Betaflight's diff all/);
  assert.deepEqual(diffAgrees(read.settings, tuneOf(header())), { checked: 4, differ: [] });
  assert.deepEqual(diffAgrees(read.settings, tuneOf(header({ rollPID: "41,70,30" }))), { checked: 4, differ: ["Roll P"] });
});

test("a whoop against the feel to match: how they differ, and what to try", () => {
  const theirs = tuneOf(header({ rates: "72,72,50" })), mine = tuneOf(header());
  const tune = (values, peak, delay = 9) => ({ values, feel: feelOf([feelRow(flight({ peak, latency: delay })), feelRow(flight({ peak, latency: delay }))]) });
  const off = againstFeel(tune(mine, 1.25, 12), tune(theirs, 1.15), "Race's Tune 4");
  assert.deepEqual(off.advice.map((line) => line.text.split(":")[0]), ["It overshoots more than Race's Tune 4, 25% against 15% on roll", "It answers 3 ms later than Race's Tune 4", "Its rates aren't Race's Tune 4's, so the sticks ask it for different turns. Copy Race's Tune 4's rates across."]);
  assert.ok(off.ratesDiffer && off.onlyRates);
  assert.match(off.advice[0].text, /, 25% against 15% on roll: a step more Damping/);
  assert.match(againstFeel(tune(theirs, 1.05), tune(theirs, 1.15), "Race's Tune 4").advice[0].text, /^It overshoots less than Race's Tune 4, 5% against 15% on roll, so it may feel a little softer\. Leave it unless it does\.$/);
  const alike = againstFeel(tune(theirs, 1.16), tune(theirs, 1.15), "Race's Tune 4");
  assert.deepEqual(alike.advice.map((line) => line.level), ["good"]);
  assert.match(againstFeel(tune(mine, 1.2), { values: theirs, feel: feelOf([]) }, "Race's Tune 4").advice.at(-1).text, /^Fly Race's Tune 4 on its tune/);
});

test("flights from one log go in the order flown, and a tune tried for one pack isn't the yardstick", () => {
  const one = tuneOf(header()), two = tuneOf(header({ rates: "72,72,50" })), three = tuneOf(header({ simplified_d_gain: "110" }));
  const at = "2026-11-15T18:11:00.000Z";
  const row = (index, tune, buzz, when = at) => ({ at: when, index, tune, firmware: "Betaflight 2026.6.2", flyingSeconds: 40, feel: feelRow(flight({ buzz })) });
  // Newest first, as a whoop's page has them: one log's flights all share its time.
  const history = tuneHistory([
    row(1, three, 4, "2026-11-15T18:21:00.000Z"), row(0, three, 4, "2026-11-15T18:21:00.000Z"),
    row(5, two, 8), row(4, two, 8), row(3, two, 8), row(2, two, 8), row(1, two, 8), row(0, one, 8),
  ]);
  assert.deepEqual(history.map((tune) => [tune.name, tune.flights]), [["Tune 3", 2], ["Tune 2", 5], ["Tune 1", 1]]);
  assert.match(history[0].result.text, /^Buzz 8\.0 → 4\.0%\..* 2 flights against 5 on Tune 2\.$/);
  const skipped = tuneHistory([row(0, one, 8, "2026-11-10T00:00:00.000Z"), row(1, one, 8, "2026-11-10T00:00:00.000Z"), row(0, two, 8, "2026-11-11T00:00:00.000Z"), row(0, three, 4, "2026-11-12T00:00:00.000Z"), row(1, three, 4, "2026-11-12T00:00:00.000Z")]);
  assert.equal(skipped[0].before, "Tune 2", "what changed is from the tune just before");
  assert.match(skipped[0].result.text, /against 2 on Tune 1\.$/, "how it flew is set against the last tune flown enough");
});
