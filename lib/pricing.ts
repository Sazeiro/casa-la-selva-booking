/**
 * Cotizador de reserva directa.
 * Lee tarifas y descuento desde `booking-config.ts`.
 */

import {
  CLEANING_FEE_USD,
  DEFAULT_SEASON_ID,
  DIRECT_DISCOUNT_PERCENT,
  SEASON_RATES,
  type SeasonId,
  type SeasonRate,
} from "@/lib/booking-config";
import { nightsBetween } from "@/lib/dates";

export type QuoteBreakdown = {
  checkIn: string;
  checkOut: string;
  nights: number;
  season: SeasonRate;
  nightlyUsd: number;
  subtotalUsd: number;
  cleaningFeeUsd: number;
  /** Precio de referencia en plataformas (sin descuento). */
  platformRefTotalUsd: number;
  /** Ahorro estimado por reservar directo (descuento %). */
  savingsUsd: number;
  discountPercent: number;
  totalUsd: number;
  /** true si alguna tarifa usada es de ejemplo. */
  isExample: boolean;
};

function seasonById(id: SeasonId): SeasonRate {
  const found = SEASON_RATES.find((rate) => rate.id === id);
  if (!found) {
    return SEASON_RATES.find((rate) => rate.id === DEFAULT_SEASON_ID)!;
  }
  return found;
}

/**
 * Elige la temporada para un rango de estadía.
 *
 * Reglas (fáciles de ajustar):
 * - Si alguna noche cae en enero → temporada alta.
 * - Si alguna noche cae en Semana Santa (viernes a lunes
 *   alrededor del domingo de Pascua) o en un feriado largo
 *   típico de Argentina (semana del 25 de mayo, 9 de julio,
 *   12 de octubre, carnaval) → holiday.
 * - Si no → temporada baja.
 *
 * Nota: Semana Santa se calcula con el algoritmo de Meeus/Jones/Butcher.
 */
export function resolveSeasonForStay(
  checkIn: string,
  checkOut: string,
): SeasonRate {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length === 0) return seasonById(DEFAULT_SEASON_ID);

  let touchesHigh = false;
  let touchesHoliday = false;

  for (const night of nights) {
    const [yearStr, monthStr, dayStr] = night.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    // Temporada alta: enero completo + 1.ª quincena de febrero
    if (month === 1 || (month === 2 && day <= 15)) {
      touchesHigh = true;
    }

    if (isHolidayNight(year, month, day)) {
      touchesHoliday = true;
    }
  }

  if (touchesHigh) return seasonById("high");
  if (touchesHoliday) return seasonById("holiday");
  return seasonById("low");
}

/** Domingo de Pascua (algoritmo gregoriano de Meeus). */
export function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function isoFromYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addDaysYmd(
  year: number,
  month: number,
  day: number,
  delta: number,
): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + delta);
  return isoFromYmd(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  );
}

/**
 * Noches tipificadas como "Semana Santa / fines de semana largos".
 * Incluye Vie–Lun de Semana Santa y ventanas cortas alrededor de
 * feriados nacionales frecuentes (carnaval, 25/5, 9/7, 12/10).
 */
function isHolidayNight(year: number, month: number, day: number): boolean {
  const iso = isoFromYmd(year, month, day);
  const easter = easterSunday(year);

  // Viernes Santo (−2) hasta Lunes de Pascua (+1)
  const goodFriday = addDaysYmd(year, easter.month, easter.day, -2);
  const easterMonday = addDaysYmd(year, easter.month, easter.day, 1);
  if (iso >= goodFriday && iso <= easterMonday) return true;

  // Carnaval: lunes y martes (48 y 47 días antes de Pascua)
  const carnivalMon = addDaysYmd(year, easter.month, easter.day, -48);
  const carnivalTue = addDaysYmd(year, easter.month, easter.day, -47);
  if (iso === carnivalMon || iso === carnivalTue) return true;

  // Fines de semana largos típicos: día del feriado ±1
  const fixedLongWeekends = [
    [5, 25], // 25 de mayo
    [7, 9], // 9 de julio
    [10, 12], // 12 de octubre
  ] as const;

  for (const [m, d] of fixedLongWeekends) {
    for (const offset of [-1, 0, 1]) {
      if (iso === addDaysYmd(year, m, d, offset)) return true;
    }
  }

  return false;
}

/**
 * Calcula el desglose para un rango [checkIn, checkOut).
 * El total es estimado y sujeto a confirmación manual + transferencia.
 */
export function quoteStay(checkIn: string, checkOut: string): QuoteBreakdown {
  const nightsList = nightsBetween(checkIn, checkOut);
  const nights = nightsList.length;
  const season = resolveSeasonForStay(checkIn, checkOut);
  const nightlyUsd = season.nightlyUsd;
  const subtotalUsd = nightlyUsd * nights;
  const cleaningFeeUsd = CLEANING_FEE_USD;
  const platformNightly = season.bookingRefUsd;
  const platformRefTotalUsd = platformNightly * nights;
  const discountPercent = DIRECT_DISCOUNT_PERCENT;
  // Ahorro mostrado: diferencia entre ref. plataforma y precio directo
  // (equivalente al % de descuento sobre la referencia).
  const savingsUsd = Math.max(0, platformRefTotalUsd - subtotalUsd);
  const totalUsd = subtotalUsd + cleaningFeeUsd;

  return {
    checkIn,
    checkOut,
    nights,
    season,
    nightlyUsd,
    subtotalUsd,
    cleaningFeeUsd,
    platformRefTotalUsd,
    savingsUsd,
    discountPercent,
    totalUsd,
    isExample: season.isExample,
  };
}

export function formatUsd(amount: number): string {
  const formatted = new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `USD ${formatted}`;
}

export function nightLabel(count: number): string {
  return count === 1 ? "1 noche" : `${count} noches`;
}
