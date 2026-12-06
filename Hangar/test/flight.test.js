// Blackbox logs and the flights in them: a made-up dump, written as Betaflight's encoder writes one
// with answers known in advance, read back and worked out.
import test from "node:test";
import assert from "node:assert/strict";
import { sampleDump } from "../main/samplelog.js";
import { readLogs, isBlackbox } from "../shared/blackbox.js";
import { analyseDump, analyseLog, powerUps, sayingsOf, summaryOf, ratesOf, headerFacts, whoopOf, stillMotorsOf, stillWords, showsTrouble } from "../shared/flight.js";

const near = (value, wanted, within) => assert.ok(Math.abs(value - wanted) <= within, `${value} is not within ${within} of ${wanted}`);

// Two power-ups: a flight and a hop on the first pack, a flight on the second.
const dump = sampleDump({ arms: [{ seconds: 24, powerUp: 0 }, { seconds: 2, powerUp: 0 }, { seconds: 20, powerUp: 1 }] });
const logs = readLogs(dump);

test("a dump is read log by log, each arm with its header, frames and events", () => {
  assert.ok(isBlackbox(dump));
  assert.ok(!isBlackbox(new TextEncoder().encode("not a log")));
  assert.equal(logs.length, 3);
  assert.deepEqual(logs.map((L) => L.frames), [24000, 2000, 20000]);
  assert.ok(logs.every((L) => L.ended && L.corrupt === 0));
  assert.equal(logs[0].hdr["Craft name"], "Test Whoop");
  // Disarmed by the switch at the end of each.
  assert.deepEqual(logs[0].events.filter((e) => e.name === "DISARM").map((e) => e.reason), [4]);
  // Time runs on through an arm, a frame a millisecond.
  const time = logs[0].col("time");
  near(time[1] - time[0], 1000, 1);
  assert.equal(logs[0].col("no such field"), null);
});

test("bytes that go wrong part way are passed over, and the rest is read", () => {
  const broken = new Uint8Array(dump);
  const start = Math.floor(broken.length / 6);
  for (let i = start; i < start + 300; i += 1) broken[i] = 0xa5;
  const read = readLogs(broken);
  assert.equal(read.length, 3);
  assert.ok(read[0].corrupt > 0);
  assert.ok(read[0].frames > 20000 && read[0].frames < 24000);
  assert.equal(read[2].frames, 20000);
});

test("a dump's logs are split into power-ups where the flight controller's clock starts again", () => {
  assert.deepEqual(powerUps(logs), [[0, 1], [2]]);
  assert.deepEqual(analyseDump(dump).powerUps, [[0, 1], [2]]);
});

test("a flight's numbers come out as the made-up whoop was made", () => {
  const f = analyseLog(logs[0]);
  near(f.seconds, 24, 0.1);
  assert.equal(f.logHz, 1000);
  assert.ok(f.flyingSeconds > 18 && f.flyingSeconds <= 24);
  // The pack: 4.20 V before arming, sagging 0.5 V at full motor.
  assert.equal(f.battery.beforeArm, 4.2);
  near(f.battery.sagFullMotorV, 0.5, 0.03);
  assert.ok(f.battery.currentSensor && f.battery.mah > 0);
  // The gyro follows 3 ms late through a 15 ms lag: halfway in about 13 ms, no overshoot.
  near(f.step.roll.latencyMs, 13.4, 2);
  assert.ok(f.step.roll.peak < 1.1);
  // Actual rates of 70 in the middle and 670 at full stick.
  assert.equal(f.rates.type, "ACTUAL");
  assert.equal(f.rates.axes.roll.topDps, 670);
  near(f.rates.axes.roll.centerDps, 70, 1);
  // A quiet whoop: little motor jitter, and the frame's 180 Hz line where it was put.
  assert.ok(f.motors.hfNoisePct.every((v) => v < 4));
  assert.equal(f.motors.count, 4);
  assert.ok(f.series.throttle.length >= 90 && f.series.volts.length === f.series.throttle.length);
  assert.ok(f.charts.spectrum.filtered.values.length > 20);
  assert.ok(f.charts.step.roll.length > 50);
  assert.deepEqual(f.disarm, ["switch"]);
});

test("the header says what the flight controller and its tune are", () => {
  const facts = headerFacts(logs[0].hdr);
  assert.match(facts.firmware, /^Betaflight 4\.5\.1/);
  assert.equal(facts.pids.roll, "45,80,30");
  assert.deepEqual(ratesOf(logs[0].hdr).axes.yaw, { rc: 7, srate: 67, expo: 0, limit: 1998 });
  assert.deepEqual(whoopOf(logs[0].hdr), { uid: "MADEUP000000000000000001", craft: "Test Whoop", board: "MADE MADEUPF411", firmware: "Betaflight 4.5.1 (00000000) STM32F411" });
  assert.equal(ratesOf({ rates_type: "1" }).type, "RACEFLIGHT");
  assert.equal(ratesOf({}).axes.roll.limit, 1998);
});

test("a short arm says only that it is short, and a flight says what stands out", () => {
  const hop = analyseLog(logs[1]);
  const said = sayingsOf(hop);
  assert.equal(said.length, 1);
  assert.match(said[0].text, /too short/);
  assert.deepEqual(sayingsOf({ tooShort: true }).map((one) => one.level), ["note"]);
  const flight = analyseLog(logs[0]);
  const lines = sayingsOf(flight);
  assert.ok(lines.length > 0);
  // Worst first.
  const order = { warn: 0, note: 1, good: 2 };
  assert.ok(lines.every((one, i) => i === 0 || order[lines[i - 1].level] <= order[one.level]));
  const summary = summaryOf(flight);
  assert.equal(summary.beforeArm, 4.2);
  assert.equal(summary.headline, lines[0].text);
});

test("what a flight says when something is wrong", () => {
  const base = {
    flyingSeconds: 60, seconds: 62, alarms: [], disarmCodes: [6], motors: { hfNoisePct: [7, 8, 7.5, 9], saturatedPct: 4, singlePinnedEvents: 1, imbalancePct: [0, 0, 0, 0] },
    battery: { minUnderLoad: 3.05 }, step: { roll: { windows: 30, peak: 1.4 } },
    rates: { axes: { yaw: { topUsedPct: 100, over90Pct: 7, topDps: 300 } } }, tracking: { yawSpMean: 2 },
  };
  const text = sayingsOf(base).map((one) => one.text).join(" | ");
  assert.match(text, /runaway takeoff/);
  assert.match(text, /The motors buzz: they jitter about 8%/);
  assert.match(text, /fell to 3\.05 V/);
  assert.match(text, /held at full/);
  assert.match(text, /Yaw runs out/);
  // With the motors buzzing, overshoot can't be trusted and isn't said.
  assert.doesNotMatch(text, /overshoots/);
  // A whoop leaning on one diagonal because it turned one way isn't a fault; one that didn't is.
  const leaning = { ...base, disarmCodes: [], motors: { hfNoisePct: [2, 2, 2, 2], imbalancePct: [-9, 9, 9, -9] } };
  assert.match(sayingsOf(leaning).map((one) => one.text).join(" "), /works 9% (harder|less)/);
  assert.doesNotMatch(sayingsOf({ ...leaning, tracking: { yawSpMean: 40 } }).map((one) => one.text).join(" "), /works 9%/);
});

// ---- A motor that won't spin. The shapes here are those of the pilot's own logs: a stopped motor
// read about 220 RPM while the others idled at 7,500 or more (or turned 14,000 when told full);
// healthy motors in turtle mode reached 57,000 RPM, and a prop strike stopped one for a moment.

/** Frames a millisecond apart: each motor's output (0–1) and speed (RPM), from `at(i)` → [[out, rpm] × 4]. */
const frames = (seconds, at) => {
  const n = Math.round(seconds * 1000);
  const mot = [0, 1, 2, 3].map(() => new Float64Array(n)), rpm = [0, 1, 2, 3].map(() => new Float64Array(n));
  for (let i = 0; i < n; i += 1) at(i, n).forEach(([out, speed], k) => { mot[k][i] = out; rpm[k][i] = speed; });
  return [mot, rpm, 0.001];
};
const idle = [0.06, 7500];

test("a motor that sat still the whole arm while the others idled didn't spin", () => {
  const { still, spun } = stillMotorsOf(...frames(1.2, (i) => [idle, [i < 600 ? 0.06 : 0.8, 220], idle, idle]));
  assert.deepEqual(still, [{ motor: 1, how: "slow", seconds: 1.2, rpm: 220, others: 7500, topPct: 80 }]);
  assert.deepEqual(spun, [true, false, true, true]);
  assert.equal(stillWords(still[0]), "Motor 2 (front right) didn't spin: it stayed at about 220 RPM while the others turned at about 7,500, even told to go to 80%.");
});

test("in turtle mode, a motor told full that stays still didn't spin; the two told nothing don't count", () => {
  const turtle = (second) => frames(0.4, (i) => [[1, i < 150 ? 1000 : 60000], [1, second(i)], [-0.02, 0], [-0.02, 0]]);
  const stuck = stillMotorsOf(...turtle(() => 220));
  assert.deepEqual(stuck.still.map((one) => [one.motor, one.how, one.rpm, one.others]), [[1, "pushed", 220, 60000]]);
  assert.deepEqual(stuck.spun, [true, false, false, false]);
  assert.match(stillWords(stuck.still[0]), /^Motor 2 \(front right\) didn't spin: told to go to 100%, it stayed at about 220 RPM while the motors told the same turned at about 60,000\.$/);
  // Healthy: both spin up, slowly at first, as they do turning a whoop over.
  assert.deepEqual(stillMotorsOf(...turtle((i) => (i < 200 ? 500 : 57000))).still, []);
  // Told full for only a moment, as the two unused motors are as turtle mode starts: not enough to say.
  assert.deepEqual(stillMotorsOf(...frames(0.1, () => [[1, 60000], [1, 220], [-0.02, 0], [-0.02, 0]])).still, []);
});

test("a motor stopped for a moment in a crash, or slow for a third of a short arm, isn't a motor that won't spin", () => {
  // A prop strike: motor 3 stopped for half a second of a twelve-second flight.
  const strike = stillMotorsOf(...frames(12, (i) => [[0.5, 30000], [0.5, 30000], [0.9, i > 6000 && i < 6500 ? 300 : 30000], [0.5, 30000]]));
  assert.deepEqual(strike.still, []);
  assert.deepEqual(strike.spun, [true, true, true, true]);
  // Slow for a third of a two-second arm, as a whoop resting on a prop does.
  assert.deepEqual(stillMotorsOf(...frames(2, (i) => [idle, idle, idle, [0.06, i < 650 ? 300 : 7500]])).still, []);
  // Slow to start for most of a short arm, as a motor that is going does: that counts.
  assert.deepEqual(stillMotorsOf(...frames(0.8, (i) => [idle, idle, [0.3, i < 600 ? 250 : 20000], idle])).still.map((one) => one.motor), [2]);
  // Not armed, or not logging speed: nothing to say.
  assert.deepEqual(stillMotorsOf(...frames(1, () => [[-0.02, 0], [-0.02, 0], [-0.02, 0], [-0.02, 0]])), { still: [], spun: [false, false, false, false] });
  assert.deepEqual(stillMotorsOf([], [], 0.001), { still: [], spun: [] });
});

test("a log's arms with a motor that didn't spin, a runaway takeoff and turtle mode", () => {
  const arms = [
    { seconds: 20, powerUp: 0 }, { seconds: 2, powerUp: 0, still: 1 }, { seconds: 1.5, powerUp: 0, still: 1, disarm: 6 },
    { seconds: 1, powerUp: 0, turtle: true, still: 1, disarm: 10 }, { seconds: 1, powerUp: 0, turtle: true, disarm: 10 }, { seconds: 1, powerUp: 0 },
  ];
  const read = analyseDump(sampleDump({ erpm: true, arms }));
  const flights = read.logs.map((log) => log.flight);
  assert.deepEqual(flights.map((f) => f.erpm.still.map((one) => `${one.motor + 1} ${one.how}`)), [[], ["2 slow"], ["2 slow"], ["2 pushed"], [], []]);
  assert.deepEqual(flights.map((f) => f.erpm.spun[1]), [true, false, false, false, true, true]);
  // Turtle mode's unused motors are told 0, under the bottom of the range, and read 0.
  const [, , , turtle] = readLogs(sampleDump({ erpm: true, arms }));
  assert.ok(turtle.col("motor[2]").every((v) => v === 0) && turtle.col("eRPM[2]").every((v) => v === 0));
  // However short the arm, it says so first, and the arm is kept.
  const says = sayingsOf(flights[2]);
  assert.equal(says[0].level, "warn");
  assert.match(says[0].text, /^Motor 2 \(front right\) didn't spin: it stayed at about 220 RPM while the others turned at about \d/);
  assert.match(says.map((one) => one.text).join(" | "), /runaway takeoff protection: it couldn't take off with a motor still/);
  assert.match(summaryOf(flights[1]).headline, /^Motor 2 \(front right\) didn't spin/);
  assert.deepEqual(flights.map(showsTrouble), [false, true, true, true, false, false]);
  // A log without motor speed says nothing of it.
  assert.equal(analyseDump(sampleDump({ arms: [{ seconds: 2, powerUp: 0 }] })).logs[0].flight.erpm, undefined);
});
