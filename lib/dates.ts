import {
  HORIZON_DAYS,
  HOUSE_TIME_ZONE,
  MAX_NIGHTS,
  MIN_NIGHTS,
} from "@/lib/booking-config";

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Fecha calendario en Argentina (YYYY-MM-DD), sin corrimiento por UTC. */
export function argentinaDateISO(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: HOUSE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function todayArgentina(now = new Date()): string {
  return argentinaDateISO(now);
}

export function addDaysISO(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  const nextYear = date.getUTCFullYear();
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

/**
 * Noches ocupadas de una estadía: desde el check-in inclusive
 * hasta el check-out exclusive.
 * El día de salida (11:00) no se duerme, así que puede ser el check-in
 * (15:00) de otra reserva.
 */
export function nightsBetween(checkIn: string, checkOut: string): string[] {
  const nights: string[] = [];
  let cursor = checkIn;
  while (cursor < checkOut && nights.length < 400) {
    nights.push(cursor);
    cursor = addDaysISO(cursor, 1);
  }
  return nights;
}

/** Dos rangos [start, end) se pisan. Si uno termina cuando el otro empieza, no. */
export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * ¿El rango [checkIn, checkOut) se superpone con alguna noche ocupada?
 * checkOut exclusive: salir el mismo día que entra otro huésped está OK.
 */
export function rangeOverlapsOccupied(
  checkIn: string,
  checkOut: string,
  occupiedRanges: ReadonlyArray<{ start: string; end: string }>,
): boolean {
  return occupiedRanges.some((range) =>
    rangesOverlap(checkIn, checkOut, range.start, range.end),
  );
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Date local (medianoche del navegador) para pintar el día en el calendario. */
export function isoToLocalDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatStayDate(iso: string): string {
  const formatted = new Intl.DateTimeFormat("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
  return formatted.replace(/\./g, "");
}

export type StayIssue =
  | "invalid"
  | "past"
  | "order"
  | "min"
  | "max"
  | "window"
  | "conflict";

export type StayRules = {
  today: string;
  blocked: ReadonlySet<string>;
  minNights?: number;
  maxNights?: number;
  horizonDays?: number;
};

export function validateStay(
  checkIn: string,
  checkOut: string,
  rules: StayRules,
):
  | { ok: true; nights: string[] }
  | { ok: false; issue: StayIssue; message: string } {
  const minNights = rules.minNights ?? MIN_NIGHTS;
  const maxNights = rules.maxNights ?? MAX_NIGHTS;
  const horizonDays = rules.horizonDays ?? HORIZON_DAYS;

  if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) {
    return { ok: false, issue: "invalid", message: "Esas fechas no son válidas." };
  }
  if (checkIn < rules.today) {
    return {
      ok: false,
      issue: "past",
      message: "La llegada no puede ser un día que ya pasó.",
    };
  }
  if (checkOut <= checkIn) {
    return {
      ok: false,
      issue: "order",
      message:
        "La salida tiene que ser después de la llegada. El check-out es a las 11:00.",
    };
  }
  const latestCheckIn = addDaysISO(rules.today, horizonDays);
  if (checkIn > latestCheckIn) {
    return {
      ok: false,
      issue: "window",
      message: "Esas fechas están muy adelante. Probá dentro del próximo año.",
    };
  }

  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length < minNights) {
    return {
      ok: false,
      issue: "min",
      message: `La estadía mínima es de ${minNights === 1 ? "1 noche" : `${minNights} noches`}.`,
    };
  }
  if (nights.length > maxNights) {
    return {
      ok: false,
      issue: "max",
      message: `Se pueden pedir hasta ${maxNights} noches.`,
    };
  }
  if (nights.some((night) => rules.blocked.has(night))) {
    return {
      ok: false,
      issue: "conflict",
      message:
        "Esas noches incluyen una fecha ocupada. Podés salir el día que entra otro huésped, pero no dormir esa noche.",
    };
  }
  return { ok: true, nights };
}
