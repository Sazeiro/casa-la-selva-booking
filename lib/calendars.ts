import { parseIcal, mergeOccupiedRanges, type ParsedStay } from "@/lib/ical";
import { todayArgentina } from "@/lib/dates";

export type FeedState = "missing" | "ok" | "error";

export type FeedResult =
  | { state: "missing" }
  | { state: "ok"; blocks: ParsedStay[] }
  | { state: "error" };

export type ExternalCalendar = {
  /** Rangos ocupados unificados [start, end) — solo fechas, sin tokens. */
  occupied: ParsedStay[];
  /** true si ninguna fuente externa aportó datos reales. */
  externalConnected: boolean;
  notice: string | null;
  feed: { booking: FeedState; airbnb: FeedState };
};

/** Cache en memoria por instancia (15–30 min en éxito). */
const SUCCESS_TTL_MS = 20 * 60 * 1000;
const ERROR_TTL_MS = 2 * 60 * 1000;

const DISCONNECTED_NOTICE =
  "La disponibilidad de Airbnb/Booking todavía no está conectada. El calendario es usable: elegí tus fechas y te confirmamos por WhatsApp.";

const FETCH_ERROR_NOTICE =
  "No pudimos leer los calendarios de Airbnb/Booking ahora. El calendario sigue usable: elegí tus fechas y te confirmamos por WhatsApp.";

/**
 * Une feeds de Booking + Airbnb.
 * Si falta alguna o ambas env vars / fallan, degrada con gracia
 * (calendario vacío + aviso), sin romper la UI.
 */
export function combineFeeds(
  booking: FeedResult,
  airbnb: FeedResult,
): ExternalCalendar {
  const feed = { booking: booking.state, airbnb: airbnb.state };
  const real: ParsedStay[] = [];
  if (booking.state === "ok") real.push(...booking.blocks);
  if (airbnb.state === "ok") real.push(...airbnb.blocks);

  const anyOk = booking.state === "ok" || airbnb.state === "ok";
  if (!anyOk) {
    const failed = booking.state === "error" || airbnb.state === "error";
    return {
      occupied: [],
      externalConnected: false,
      notice: failed ? FETCH_ERROR_NOTICE : DISCONNECTED_NOTICE,
      feed,
    };
  }

  return {
    occupied: mergeOccupiedRanges(real),
    externalConnected: true,
    notice: partialNotice(booking.state, airbnb.state),
    feed,
  };
}

function partialNotice(booking: FeedState, airbnb: FeedState): string | null {
  if (booking === "error") {
    return "No pudimos leer el calendario de Booking. Puede faltar alguna noche ocupada.";
  }
  if (airbnb === "error") {
    return "No pudimos leer el calendario de Airbnb. Puede faltar alguna noche ocupada.";
  }
  if (booking === "missing") {
    return "El calendario de Booking todavía no está conectado. Puede faltar alguna noche ocupada.";
  }
  if (airbnb === "missing") {
    return "El calendario de Airbnb todavía no está conectado. Puede faltar alguna noche ocupada.";
  }
  return null;
}

type CacheEntry = {
  expires: number;
  value: ExternalCalendar;
};

let cache: { key: string; entry: CacheEntry } | null = null;

function feedUrls(): { booking: string; airbnb: string } {
  // Solo server-side. Nunca NEXT_PUBLIC_*.
  return {
    booking: process.env.ICAL_BOOKING_URL?.trim() ?? "",
    airbnb: process.env.ICAL_AIRBNB_URL?.trim() ?? "",
  };
}

function isHttpsUrl(value: string): boolean {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function readFeed(url: string): Promise<FeedResult> {
  if (!url) return { state: "missing" };
  if (!isHttpsUrl(url)) return { state: "error" };
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "text/calendar, text/plain, */*",
        "User-Agent": "CasaLaSelvaCalendar/1.0",
      },
      signal: AbortSignal.timeout(8000),
      // No cachear en el Data Cache de Next con la URL secreta como clave pública.
      cache: "no-store",
    });
    if (!response.ok) return { state: "error" };
    const text = await response.text();
    if (text.length > 1_500_000 || !text.includes("BEGIN:VCALENDAR")) {
      return { state: "error" };
    }
    return { state: "ok", blocks: parseIcal(text) };
  } catch (error) {
    console.error("[casa-la-selva] ical fetch", error);
    return { state: "error" };
  }
}

/**
 * Calendarios de Booking y Airbnb, cacheados ~20 min por instancia.
 * Sin URLs (o si ninguna responde), degrada con aviso — no rompe la UI.
 */
export async function getExternalCalendar(
  now = new Date(),
): Promise<ExternalCalendar & { today: string }> {
  const urls = feedUrls();
  const key = `${urls.booking}|${urls.airbnb}`;
  const today = todayArgentina(now);

  if (cache && cache.key === key && cache.entry.expires > Date.now()) {
    return { ...cache.entry.value, today };
  }

  const [booking, airbnb] = await Promise.all([
    readFeed(urls.booking),
    readFeed(urls.airbnb),
  ]);
  const value = combineFeeds(booking, airbnb);
  const bothMissing = !urls.booking && !urls.airbnb;
  const ttl =
    value.externalConnected || bothMissing ? SUCCESS_TTL_MS : ERROR_TTL_MS;
  cache = { key, entry: { expires: Date.now() + ttl, value } };
  return { ...value, today };
}

/** Solo para tests: limpia el cache en memoria. */
export function __resetCalendarCacheForTests() {
  cache = null;
}
