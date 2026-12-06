// Drones of every kind, and what a Betaflight backup says about one. The backups here are made up,
// in the shape Betaflight 2026.6's and 4.5's CLI print them.
import test from "node:test";
import assert from "node:assert/strict";
import { partFieldsFor, readBackup, looksLikeBackup, partsFromBackup, radioFacts, switchesOf, batteryFacts, backupWords, portName, vtxChannel } from "../shared/drone.js";
import { garageDefaults, addDrone, setKind, setField, setLink, addItem, changeItem, forgetItem, gotIt, setPack, setPhoto, forgetDrone, linksOf, matchWhoop, keepLog } from "../shared/garage.js";
import { partsOf, setPart } from "../shared/whoop.js";

const newer = [
  "# diff all", "", "# version", "# Betaflight / STM32F405 (S405) 2026.6.2 Jun  1 2026 / 00:00:00 (00000000) MSP API: 1.48", "",
  "batch start", "defaults nosave", "board_name MADEUPF405", "manufacturer_id MADE", "mcu_id 00aa00bb00cc00dd00ee00ff", "# name: Moth",
  "feature -RX_SPI",
  "serial UART3 64 115200 57600 0 115200", "serial UART4 131073 115200 57600 0 115200",
  "aux 0 0 0 1700 2100 0 0", "aux 1 1 1 900 1300 0 0", "aux 2 2 1 1300 1700 0 0", "aux 3 35 2 1650 2100 0 0", "aux 4 13 3 900 900 0 0",
  "set serialrx_provider = CRSF", "set motor_pwm_protocol = DSHOT300", "set dshot_bidir = ON", "set motor_poles = 12", "set craft_name = Moth",
  "set vcd_video_system = HD", "set osd_displayport_device = MSP",
  "battery_profile 0", "set bat_capacity = 550", "set vbat_warning_cell_voltage = 350",
  "profile 0", "rateprofile 0", "rateprofile 1", "set rateprofile_name = PARK", "set roll_rc_rate = 12", "rateprofile 1", "batch end",
].join("\n");

const older = [
  "# dump", "# version", "# Betaflight / STM32G47X (G473) 4.5.1 Jan  1 2026 / 00:00:00 (00000000) MSP API: 1.46",
  "board_name MADEUPG473", "# name: Blue Comet",
  "feature -RX_SPI", "feature RX_SPI",
  "serial 20 1 115200 57600 0 115200",
  "vtxtable bands 2", "vtxtable band 1 BOSCAM_A A FACTORY 5865 5845 5825 5805 5785 5765 5745 5725",
  "vtxtable band 2 RACEBAND R FACTORY 5658 5695 5732 5769 5806 5843 5880 5917", "vtxtable powerlabels 25 100",
  "set rx_spi_protocol = EXPRESSLRS", "set vtx_band = 2", "set vtx_channel = 8", "set vtx_power = 1", "set vtx_freq = 5917",
  "set bat_capacity = 0", "set vbat_warning_cell_voltage = 345", "set motor_pwm_protocol = DSHOT300",
  "profile 0", "rateprofile 0", "set rates_type = ACTUAL",
].join("\n");

test("each kind of drone has the parts it's built from", () => {
  const keys = (kind) => partFieldsFor(kind).map((field) => field.key);
  assert.ok(!keys("whoop").includes("esc") && keys("whoop").includes("canopy"));
  assert.ok(keys("five").includes("esc") && keys("five").includes("antennas"));
  assert.equal(partFieldsFor("five").find((field) => field.key === "board").label, "Flight controller");
  assert.equal(partFieldsFor("cinewhoop").find((field) => field.key === "lead").hint, "XT30");
});

test("a backup says its board, version, chip, craft name and how it is set up", () => {
  const read = readBackup(newer);
  assert.equal(read.version, "2026.6.2");
  assert.equal(read.board, "MADEUPF405");
  assert.equal(read.mcuId, "00aa00bb00cc00dd00ee00ff");
  assert.equal(read.craft, "Moth");
  assert.equal(read.diff, true);
  assert.equal(read.settings.bat_capacity, "550");
  assert.equal(read.chosen.rate, 1);
  assert.equal(backupWords(read), "diff all, Betaflight 2026.6.2");
  assert.deepEqual(partsFromBackup(read), { firmware: "2026.6.2 on an STM32F405", board: "MADEUPF405", motorProtocol: "DShot300, bidirectional, 12 poles", receiver: "CRSF (ExpressLRS or Crossfire)" });
  assert.equal(backupWords(readBackup(older)), "dump, Betaflight 4.5.1");
  assert.match(readBackup("hello there").problem, /doesn't look like a Betaflight backup/);
});

test("a backup and a blackbox log are told apart by how they start", () => {
  assert.equal(looksLikeBackup(newer.slice(0, 300)), true);
  assert.equal(looksLikeBackup("H Product:Blackbox flight data recorder by Nicholas Sherlock\nH Data version:2\n"), false);
  assert.equal(looksLikeBackup("random words"), false);
});

test("serial ports are named as Betaflight's app names them, before and after 2025.12", () => {
  assert.equal(portName("0"), "UART1");
  assert.equal(portName("5"), "UART6");
  assert.equal(portName("20"), "USB");
  assert.equal(portName("30"), "SOFTSERIAL1");
  assert.equal(portName("UART4"), "UART4");
});

test("the receiver, video and switches are read from the backup", () => {
  const facts = Object.fromEntries(radioFacts(readBackup(newer)).map((fact) => [fact.label, fact.value]));
  assert.equal(facts.Receiver, "CRSF (ExpressLRS or Crossfire) on UART3");
  assert.equal(facts["Video port"], "UART4, MSP DisplayPort: DJI, HDZero or Walksnail");
  assert.equal(facts["Arms on"], "AUX 1 (channel 5), high (1700–2100)");
  const switches = switchesOf(readBackup(newer));
  assert.deepEqual(switches.map((one) => `${one.mode} ${one.aux.slice(0, 5)} ${one.where.split(" ")[0]}`), ["ARM AUX 1 high", "ANGLE AUX 2 low", "HORIZON AUX 2 middle", "FLIP OVER AFTER CRASH AUX 3 high"]);
  assert.equal(switches[3].also, "turtle");
  // A receiver on the board, and an analog video channel from the VTX table.
  const old = readBackup(older);
  assert.equal(radioFacts(old)[0].value, "On the board (SPI), ExpressLRS");
  assert.equal(vtxChannel(old), "R8, 5917 MHz, power 25");
});

test("the battery alarms are read from the backup", () => {
  assert.deepEqual(batteryFacts(readBackup(newer)), [{ label: "Pack size it counts against", value: "550 mAh" }, { label: "Warns at", value: "3.50 V a cell" }]);
  assert.deepEqual(batteryFacts(readBackup(older))[0], { label: "Pack size it counts against", value: "Not set" });
});

test("a drone is added by hand, or from a backup, and a backup's drone isn't added twice", () => {
  let { garage, id, problem } = addDrone(garageDefaults(null), { name: " Moth ", kind: "cinewhoop" }, "2026-12-05T10:00:00.000Z");
  assert.equal(problem, null);
  assert.deepEqual(garage.whoops[id], { id, name: "Moth", kind: "cinewhoop", uid: null, craft: null, board: null, firmware: null, added: "2026-12-05T10:00:00.000Z", from: "hand" });
  assert.equal(addDrone(garage, { name: "moth" }).problem, "Another drone is called moth.");
  const fromBackup = addDrone(garage, { kind: "five", uid: "00aa", craft: "Blue Comet", from: "backup" });
  assert.equal(fromBackup.id, "w-00aa");
  assert.equal(fromBackup.garage.whoops["w-00aa"].name, "Blue Comet");
  assert.equal(addDrone(fromBackup.garage, { uid: "00aa" }).already, "w-00aa");
  // With no name or craft name, it is named for its kind.
  const toothpick = addDrone(garage, { kind: "toothpick" });
  assert.equal(toothpick.garage.whoops[toothpick.id].name, "Toothpick 1");
  garage = setKind(garage, id, "five");
  assert.equal(garage.whoops[id].kind, "five");
  assert.equal(setKind(garage, id, "spaceship").whoops[id].kind, "five");
});

test("a log is matched to a drone added by hand by its craft name, which then takes the log's number", () => {
  const { garage, id } = addDrone(garageDefaults(null), { name: "Moth" });
  assert.equal(matchWhoop(garage, { uid: "abc", craft: "MOTH" }), id);
  assert.equal(matchWhoop(garage, { uid: "abc", craft: "Other" }), null);
  const kept = keepLog(garage, { log: { id: "l1", file: "x.bbl", size: 1 }, powerUps: [{ whoop: id, uid: "abc", pack: null, what: "", logs: [{ index: 0, summary: null }] }] });
  assert.equal(kept.whoops[id].uid, "abc");
  assert.equal(matchWhoop(kept, { uid: "abc", craft: "Renamed" }), id);
});

test("a drone's fields, links, lists, packs and photo are kept", () => {
  let { garage, id } = addDrone(garageDefaults(null), { name: "Moth", kind: "five" });
  garage = setField(garage, id, "radio", "videoSystem", "  DJI O4 Pro ");
  garage = setField(garage, id, "radio", "nonsense", "x");
  garage = setField(garage, id, "battery", "cells", "6S");
  assert.deepEqual(garage.whoops[id].radio, { videoSystem: "DJI O4 Pro" });
  assert.deepEqual(garage.whoops[id].battery, { cells: "6S" });
  garage = setPart(garage, id, "esc", "45 A 4-in-1");
  garage = setLink(garage, id, "esc", "https://shop.example/products/esc");
  garage = setLink(garage, id, "pack", "https://shop.example/products/pack");
  garage = setLink(garage, id, "nonsense", "https://shop.example/x");
  assert.deepEqual(garage.whoops[id].links, { esc: "https://shop.example/products/esc", pack: "https://shop.example/products/pack" });
  const esc = partsOf(garage.whoops[id], null).find((part) => part.key === "esc");
  assert.equal(esc.value, "45 A 4-in-1");
  assert.equal(esc.link, "https://shop.example/products/esc");
  assert.match(addItem(garage, id, "spares", { name: "  " }).problem, /Say what it is/);
  garage = addItem(garage, id, "spares", { name: "Props", count: "3" }).garage;
  garage = addItem(garage, id, "wishlist", { name: "Props", count: 2, link: "https://shop.example/products/props" }).garage;
  garage = addItem(garage, id, "wishlist", { name: "GPS" }).garage;
  const [props, gps] = garage.whoops[id].wishlist;
  garage = changeItem(garage, id, "spares", garage.whoops[id].spares[0].id, { count: -2 });
  assert.equal(garage.whoops[id].spares[0].count, 0);
  garage = gotIt(garage, id, props.id);
  assert.deepEqual(garage.whoops[id].spares.map((one) => [one.name, one.count, one.link]), [["Props", 2, "https://shop.example/products/props"]]);
  garage = forgetItem(garage, id, "wishlist", gps.id);
  assert.deepEqual(garage.whoops[id].wishlist, []);
  assert.deepEqual(linksOf(garage.whoops[id]), ["https://shop.example/products/esc", "https://shop.example/products/pack", "https://shop.example/products/props"]);
  garage = setPack(garage, id, "p1", true);
  garage = setPack(garage, id, "p2", true);
  garage = setPack(garage, id, "p1", false);
  assert.deepEqual(garage.whoops[id].packs, ["p2"]);
  garage = setPhoto(garage, id, "moth.jpg", "2026-12-05T10:00:00.000Z");
  assert.deepEqual(garage.whoops[id].photo, { file: "moth.jpg", at: "2026-12-05T10:00:00.000Z" });
  assert.equal(setPhoto(garage, id, null).whoops[id].photo, undefined);
});

test("parts come from the newer of the log and the backup, unless typed", () => {
  const drone = { id: "w", name: "Moth", kind: "whoop", parts: { motors: "0802 19000 KV" } };
  const facts = { firmware: "Betaflight 4.5.1 (00000000) STM32G47X", board: "MADE MADEUPG473", motorKv: 1960 };
  const backup = { at: "2026-12-05T00:00:00.000Z", parts: { firmware: "2026.6.2 on an STM32G47X", board: "MADEUPG473" } };
  const shown = (logAt) => Object.fromEntries(partsOf(drone, facts, { backup, logAt }).map((part) => [part.key, [part.value, part.from]]));
  assert.deepEqual(shown("2026-12-01T00:00:00.000Z").firmware, ["2026.6.2 on an STM32G47X", "backup"]);
  assert.deepEqual(shown("2026-12-06T00:00:00.000Z").firmware, ["4.5.1 on an STM32G47X", "log"]);
  assert.deepEqual(shown(null).motors, ["0802 19000 KV", null]);
});

test("a drone taken out takes its flights, and logs no other drone flew in", () => {
  let garage = keepLog(garageDefaults(null), {
    log: { id: "l1", file: "x.bbl", size: 1 },
    powerUps: [
      { whoop: { id: "w-a", name: "A", uid: "a" }, pack: null, what: "", logs: [{ index: 0, summary: null }] },
      { whoop: { id: "w-b", name: "B", uid: "b" }, pack: null, what: "", logs: [{ index: 1, summary: null }] },
    ],
  });
  garage = keepLog(garage, { log: { id: "l2", file: "y.bbl", size: 1 }, powerUps: [{ whoop: "w-a", pack: null, what: "", logs: [{ index: 0, summary: null }] }] });
  const { garage: left, logsGone, drone } = forgetDrone(garage, "w-a");
  assert.equal(drone.name, "A");
  assert.deepEqual(logsGone, ["l2"]);
  assert.deepEqual(Object.keys(left.whoops), ["w-b"]);
  assert.deepEqual(Object.keys(left.logs), ["l1"]);
  assert.deepEqual(Object.values(left.flights).map((one) => one.whoop), ["w-b"]);
});
