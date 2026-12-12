import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  CLEANING_FEE_USD,
  DIRECT_DISCOUNT_PERCENT,
  MAX_GUESTS,
  MIN_NIGHTS,
  SEASON_RATES,
  WHATSAPP_NUMBER,
} from "./booking-config";
import { combineFeeds } from "./calendars";
import {
  addDaysISO,
  argentinaDateISO,
  nightsBetween,
  rangeOverlapsOccupied,
  rangesOverlap,
  validateStay,
} from "./dates";
import { mergeOccupiedRanges, parseIcal, unfoldIcal } from "./ical";
import { easterSunday, quoteStay, resolveSeasonForStay } from "./pricing";
import { buildWhatsAppMessage, whatsAppUrl } from "./whatsapp";

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "__fixtures__",
);

function loadFixture(name: string): string {
  return readFileSync(path.join(fixturesDir, name), "utf8");
}

test("config: descuento directo 10%, sin limpieza, mín. 1 noche, WhatsApp Ramiro", () => {
  assert.equal(DIRECT_DISCOUNT_PERCENT, 10);
  assert.equal(CLEANING_FEE_USD, 0);
  assert.equal(MIN_NIGHTS, 1);
  assert.equal(MAX_GUESTS, 6);
  assert.equal(WHATSAPP_NUMBER, "5491138946016");

  const byId = Object.fromEntries(SEASON_RATES.map((r) => [r.id, r]));
  assert.equal(byId.high.nightlyUsd, 168);
  assert.equal(byId.high.bookingRefUsd, 187);
  assert.equal(byId.holiday.nightlyUsd, 128);
  assert.equal(byId.low.nightlyUsd, 69);
  assert.equal(byId.low.bookingRefUsd, 77);
  assert.ok(SEASON_RATES.every((rate) => rate.isExample));
});

test("suma días sin correrse de mes", () => {
  assert.equal(addDaysISO("2026-12-30", 3), "2027-01-02");
});

test("las noches no incluyen el día de salida", () => {
  assert.deepEqual(nightsBetween("2026-12-10", "2026-12-13"), [
    "2026-12-10",
    "2026-12-11",
    "2026-12-12",
  ]);
});

test("detección de superposición de rangos (checkout exclusive)", () => {
  assert.equal(
    rangesOverlap("2026-12-10", "2026-12-13", "2026-12-13", "2026-12-15"),
    false,
  );
  assert.equal(
    rangesOverlap("2026-12-10", "2026-12-14", "2026-12-13", "2026-12-15"),
    true,
  );
  assert.equal(
    rangeOverlapsOccupied("2026-12-10", "2026-12-13", [
      { start: "2026-12-13", end: "2026-12-15" },
    ]),
    false,
  );
  assert.equal(
    rangeOverlapsOccupied("2026-12-10", "2026-12-14", [
      { start: "2026-12-13", end: "2026-12-15" },
    ]),
    true,
  );
});

test("la medianoche en Argentina no usa el día UTC", () => {
  assert.equal(argentinaDateISO(new Date("2026-12-08T02:30:00.000Z")), "2026-12-07");
  assert.equal(argentinaDateISO(new Date("2026-12-08T03:30:00.000Z")), "2026-12-08");
});

test("se puede salir en una noche ocupada si no se duerme", () => {
  const blocked = new Set(["2026-12-12", "2026-12-13"]);
  const stay = validateStay("2026-12-11", "2026-12-12", {
    today: "2026-12-08",
    blocked,
  });
  assert.equal(stay.ok, true);
  if (stay.ok) assert.deepEqual(stay.nights, ["2026-12-11"]);

  const overlap = validateStay("2026-12-11", "2026-12-13", {
    today: "2026-12-08",
    blocked,
  });
  assert.equal(overlap.ok, false);
  if (!overlap.ok) assert.equal(overlap.issue, "conflict");
});

test("parser iCal: fixtures locales Booking + Airbnb (nunca URLs reales)", () => {
  const folded = unfoldIcal("SUMMARY:Reserva \r\n da larga\r\n");
  assert.equal(folded.trim(), "SUMMARY:Reserva da larga");

  const booking = parseIcal(loadFixture("booking-sample.ics"));
  assert.deepEqual(booking, [
    { start: "2026-12-18", end: "2026-12-20" },
    { start: "2027-01-05", end: "2027-01-10" },
  ]);

  const airbnb = parseIcal(loadFixture("airbnb-sample.ics"));
  assert.deepEqual(airbnb, [
    { start: "2026-12-07", end: "2026-12-10" },
    { start: "2027-01-10", end: "2027-01-12" },
    { start: "2027-03-01", end: "2027-03-04" },
    { start: "2027-04-01", end: "2027-04-02" },
  ]);

  const merged = mergeOccupiedRanges([...booking, ...airbnb]);
  assert.ok(merged.some((r) => r.start === "2026-12-07" && r.end === "2026-12-10"));
  assert.ok(merged.some((r) => r.start === "2026-12-18" && r.end === "2026-12-20"));
});

test("sin calendarios externos degrada con gracia (ocupado vacío + aviso)", () => {
  const missing = combineFeeds({ state: "missing" }, { state: "missing" });
  assert.equal(missing.externalConnected, false);
  assert.deepEqual(missing.occupied, []);
  assert.match(missing.notice ?? "", /no está conectada/i);

  const failed = combineFeeds({ state: "error" }, { state: "error" });
  assert.equal(failed.externalConnected, false);
  assert.deepEqual(failed.occupied, []);
  assert.match(failed.notice ?? "", /No pudimos leer/i);
});

test("un calendario real no se mezcla con degradación vacía", () => {
  const calendar = combineFeeds(
    { state: "ok", blocks: [{ start: "2026-12-20", end: "2026-12-22" }] },
    { state: "missing" },
  );
  assert.equal(calendar.externalConnected, true);
  assert.equal(calendar.occupied.length, 1);
  assert.match(calendar.notice ?? "", /Airbnb/);
});

test("cotizador: temporada alta enero con 10% de ahorro vs Booking", () => {
  const quote = quoteStay("2027-01-05", "2027-01-08");
  assert.equal(quote.nights, 3);
  assert.equal(quote.season.id, "high");
  assert.equal(quote.nightlyUsd, 168);
  assert.equal(quote.subtotalUsd, 504);
  assert.equal(quote.cleaningFeeUsd, 0);
  assert.equal(quote.discountPercent, 10);
  assert.equal(quote.platformRefTotalUsd, 187 * 3);
  assert.equal(quote.savingsUsd, 187 * 3 - 168 * 3);
  assert.equal(quote.totalUsd, 504);
  assert.equal(quote.isExample, true);
});

test("cotizador: temporada baja resto del año", () => {
  const quote = quoteStay("2027-03-10", "2027-03-12");
  assert.equal(quote.season.id, "low");
  assert.equal(quote.nightlyUsd, 69);
  assert.equal(quote.totalUsd, 138);
  assert.equal(quote.savingsUsd, 77 * 2 - 69 * 2);
});

test("cotizador: Semana Santa / feriados usa tarifa holiday", () => {
  const easter2027 = easterSunday(2027);
  // 2027 Easter is March 28 → Good Friday March 26
  assert.equal(easter2027.month, 3);
  assert.equal(easter2027.day, 28);

  const season = resolveSeasonForStay("2027-03-26", "2027-03-28");
  assert.equal(season.id, "holiday");
  assert.equal(season.nightlyUsd, 128);

  const quote = quoteStay("2027-03-26", "2027-03-28");
  assert.equal(quote.nightlyUsd, 128);
  assert.equal(quote.discountPercent, 10);
  assert.equal(quote.cleaningFeeUsd, 0);
});

test("mensaje WhatsApp incluye datos, total y descuento 10%", () => {
  const quote = quoteStay("2027-01-05", "2027-01-07");
  const message = buildWhatsAppMessage({
    checkIn: "2027-01-05",
    checkOut: "2027-01-07",
    guests: 4,
    name: "Ana Pérez",
    phone: "+54 9 11 5555 5555",
    email: "ana@example.com",
    notes: "Viajamos con perro",
    quote,
  });
  assert.match(message, /Ana Pérez/);
  assert.match(message, /4/);
  assert.match(message, /10%/);
  assert.match(message, /USD 336/);
  assert.match(message, /perro/i);
  assert.match(message, /transferencia/i);

  const url = whatsAppUrl(message);
  assert.match(url, /^https:\/\/wa\.me\/5491138946016\?text=/);
});
