import { NextResponse } from "next/server";
import {
  CHECK_IN_TIME,
  CHECK_OUT_TIME,
  HORIZON_DAYS,
  MAX_GUESTS,
  MAX_NIGHTS,
  MIN_NIGHTS,
} from "@/lib/booking-config";
import { getExternalCalendar } from "@/lib/calendars";
import { nightsBetween } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Devuelve solo fechas/rangos ocupados al frontend.
 * Las URLs iCal con tokens NUNCA salen de este handler.
 */
export async function GET() {
  try {
    const calendar = await getExternalCalendar();
    const occupiedDates = new Set<string>();
    for (const range of calendar.occupied) {
      for (const night of nightsBetween(range.start, range.end)) {
        occupiedDates.add(night);
      }
    }

    return NextResponse.json(
      {
        ok: true as const,
        today: calendar.today,
        checkInTime: CHECK_IN_TIME,
        checkOutTime: CHECK_OUT_TIME,
        minNights: MIN_NIGHTS,
        maxNights: MAX_NIGHTS,
        horizonDays: HORIZON_DAYS,
        maxGuests: MAX_GUESTS,
        /** Rangos [start, end) unificados de Airbnb + Booking. */
        occupied: calendar.occupied,
        /** Lista plana de noches ocupadas (útil para deshabilitar días). */
        occupiedDates: [...occupiedDates].sort(),
        externalConnected: calendar.externalConnected,
        notice: calendar.notice,
        feed: calendar.feed,
      },
      {
        headers: {
          // Cache corto en el borde/cliente; el secreto queda en el server.
          "Cache-Control": "private, max-age=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("[casa-la-selva] availability", error);
    return NextResponse.json(
      {
        ok: false as const,
        error:
          "No pudimos leer la disponibilidad. Probá de nuevo en unos minutos.",
      },
      { status: 503 },
    );
  }
}
