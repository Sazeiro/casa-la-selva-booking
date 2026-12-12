import { addDaysISO, argentinaDateISO, isIsoDate, nightsBetween } from "@/lib/dates";

export type ParsedStay = {
  /** Check-in (inclusive), YYYY-MM-DD */
  start: string;
  /** Check-out (exclusive), YYYY-MM-DD */
  end: string;
};

type RawProp = {
  value: string;
  params: string[];
};

/** Une las líneas plegadas del RFC 5545 (continuación que empieza con espacio). */
export function unfoldIcal(raw: string): string {
  return raw.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
}

function parseIcalDate(value: string, params: string[]): string | null {
  const raw = value.trim();
  const dateOnly =
    params.some((param) => param.toUpperCase().startsWith("VALUE=DATE")) ||
    /^\d{8}$/.test(raw);

  if (dateOnly && /^\d{8}/.test(raw)) {
    const digits = raw.slice(0, 8);
    if (!/^\d{8}$/.test(digits)) return null;
    const iso = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
    return isIsoDate(iso) ? iso : null;
  }

  const match = raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, zulu] = match;
  if (zulu === "Z") {
    const utc = new Date(
      Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second),
      ),
    );
    return argentinaDateISO(utc);
  }
  const iso = `${year}-${month}-${day}`;
  return isIsoDate(iso) ? iso : null;
}

/**
 * Lee VEVENT de un iCal de Booking o Airbnb.
 * DTEND es exclusive (el día de check-out), igual que en esos exportes.
 * Si el evento no trae fin, se toma una noche.
 * Maneja VALUE=DATE, datetimes (con/sin Z) y bloques multi-día.
 */
export function parseIcal(raw: string): ParsedStay[] {
  const lines = unfoldIcal(raw).split(/\r?\n/);
  const stays: ParsedStay[] = [];
  let inEvent = false;
  let inAlarm = false;
  let current: Record<string, RawProp> = {};

  const flush = () => {
    const startProp = current.DTSTART;
    if (!startProp) return;
    const status = current.STATUS?.value.trim().toUpperCase() ?? "";
    if (status === "CANCELLED" || status === "CANCELED") return;
    const start = parseIcalDate(startProp.value, startProp.params);
    if (!start) return;
    let end = current.DTEND
      ? parseIcalDate(current.DTEND.value, current.DTEND.params)
      : null;
    if (!end || end <= start) end = addDaysISO(start, 1);
    const nights = nightsBetween(start, end);
    if (nights.length === 0 || nights.length > 180) return;
    stays.push({ start, end });
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === "BEGIN:VEVENT") {
      inEvent = true;
      inAlarm = false;
      current = {};
      continue;
    }
    if (trimmed === "END:VEVENT") {
      if (inEvent) flush();
      inEvent = false;
      inAlarm = false;
      current = {};
      continue;
    }
    if (!inEvent) continue;
    if (trimmed === "BEGIN:VALARM") {
      inAlarm = true;
      continue;
    }
    if (trimmed === "END:VALARM") {
      inAlarm = false;
      continue;
    }
    if (inAlarm) continue;
    const separator = trimmed.indexOf(":");
    if (separator === -1) continue;
    const left = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1).trim();
    const [name, ...params] = left.split(";");
    if (!name) continue;
    current[name.toUpperCase()] = { value, params };
  }

  return stays;
}

/**
 * Une rangos [start, end) solapados o contiguos en una lista ordenada.
 */
export function mergeOccupiedRanges(
  ranges: ReadonlyArray<ParsedStay>,
): ParsedStay[] {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) =>
    a.start === b.start
      ? a.end.localeCompare(b.end)
      : a.start.localeCompare(b.start),
  );
  const merged: ParsedStay[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (current.start <= last.end) {
      if (current.end > last.end) last.end = current.end;
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}
