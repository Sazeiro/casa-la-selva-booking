/**
 * =====================================================================
 *  CONFIGURACIÓN DE RESERVA DIRECTA — Casa La Selva
 * =====================================================================
 *
 *  Editá este archivo cuando cambien precios, reglas o el WhatsApp.
 *  Es el único lugar con tarifas, descuento, limpieza y contacto.
 *
 *  IMPORTANTE: las tarifas de abajo son VALORES DE EJEMPLO hasta que
 *  el dueño cargue las definitivas. Están basadas en referencia Booking
 *  menos el descuento por reservar directo.
 * =====================================================================
 */

/** Zona horaria de la casa (Ostende, Buenos Aires). */
export const HOUSE_TIME_ZONE = "America/Argentina/Buenos_Aires" as const;

/** Horarios de llegada y salida. */
export const CHECK_IN_TIME = "15:00";
export const CHECK_OUT_TIME = "11:00";

/** Capacidad máxima de la casa. */
export const MAX_GUESTS = 6;

/** Estadía mínima en noches. */
export const MIN_NIGHTS = 1;

/** Tope de noches que se pueden pedir en un solo pedido. */
export const MAX_NIGHTS = 30;

/** Cuántos días hacia adelante se puede pedir la llegada. */
export const HORIZON_DAYS = 365;

/**
 * Descuento por reservar directo (frente al precio de referencia
 * de plataformas como Booking). Se muestra en el desglose.
 * Actualizado a pedido de Santi: 10% (antes era 15%).
 */
export const DIRECT_DISCOUNT_PERCENT = 10;

/**
 * Tarifa de limpieza en USD.
 * 0 = no se cobra limpieza (así está hoy).
 */
export const CLEANING_FEE_USD = 0;

/**
 * WhatsApp de destino para pedidos de reserva.
 * Ramiro / Rama Zalazar.
 * Formato internacional sin "+" ni espacios para wa.me.
 */
export const WHATSAPP_NUMBER = "5491138946016";

/** Nombre que aparece en el mensaje prearmado. */
export const WHATSAPP_CONTACT_NAME = "Ramiro";

/**
 * ============================================================
 *  TARIFAS POR TEMPORADA (USD / noche) — VALORES DE EJEMPLO
 * ============================================================
 *  Basadas en referencia Booking menos 10% de descuento directo.
 *  Cuando el dueño cargue precios definitivos, actualizar
 *  `nightlyUsd` / `bookingRefUsd` y poner `isExample: false`.
 */
export type SeasonId = "high" | "holiday" | "low";

export type SeasonRate = {
  id: SeasonId;
  /** Nombre corto para la UI. */
  label: string;
  /** Descripción de cuándo aplica. */
  description: string;
  /**
   * Precio por noche en USD para reserva directa.
   * VALOR DE EJEMPLO hasta confirmación del dueño.
   */
  nightlyUsd: number;
  /**
   * Precio de referencia en plataformas (Booking), para mostrar
   * el ahorro del descuento directo. Puede ser un rango textual.
   */
  bookingRefUsd: number;
  /** Texto opcional si la ref. de Booking es un rango. */
  bookingRefLabel?: string;
  /** true mientras el precio sea de ejemplo. */
  isExample: boolean;
};

/**
 * Temporadas ordenadas de más específica a más general.
 * El cotizador elige la primera que matchee el rango.
 */
export const SEASON_RATES: readonly SeasonRate[] = [
  {
    id: "high",
    label: "Temporada alta",
    description: "Enero / 1.ª quincena",
    // EJEMPLO: Booking USD 187 − 10% ≈ USD 168
    nightlyUsd: 168,
    bookingRefUsd: 187,
    isExample: true,
  },
  {
    id: "holiday",
    label: "Semana Santa / fines de semana largos",
    description: "Feriados largos y Semana Santa",
    // EJEMPLO: Booking USD 135–150 − 10% ≈ USD 128 (tomamos ref. media ~142 → 128)
    nightlyUsd: 128,
    bookingRefUsd: 142,
    bookingRefLabel: "USD 135–150",
    isExample: true,
  },
  {
    id: "low",
    label: "Temporada baja",
    description: "Resto del año",
    // EJEMPLO: Booking USD 77 − 10% ≈ USD 69
    nightlyUsd: 69,
    bookingRefUsd: 77,
    isExample: true,
  },
] as const;

/** Tarifa por defecto si no matchea ninguna regla de temporada. */
export const DEFAULT_SEASON_ID: SeasonId = "low";
