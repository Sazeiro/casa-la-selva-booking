import {
  WHATSAPP_CONTACT_NAME,
  WHATSAPP_NUMBER,
} from "@/lib/booking-config";
import { formatStayDate } from "@/lib/dates";
import { formatUsd, nightLabel, type QuoteBreakdown } from "@/lib/pricing";

export type ReservationRequest = {
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
  quote: QuoteBreakdown;
};

/** Arma el texto del pedido en español rioplatense. */
export function buildWhatsAppMessage(request: ReservationRequest): string {
  const { checkIn, checkOut, guests, name, phone, email, notes, quote } =
    request;
  const lines = [
    `Hola ${WHATSAPP_CONTACT_NAME}! Quiero pedir una reserva directa en Casa La Selva.`,
    "",
    `Nombre: ${name.trim()}`,
    `WhatsApp / teléfono: ${phone.trim()}`,
    email.trim() ? `Email: ${email.trim()}` : null,
    `Huéspedes: ${guests}`,
    `Check-in: ${formatStayDate(checkIn)} (${checkIn})`,
    `Check-out: ${formatStayDate(checkOut)} (${checkOut})`,
    `Estadía: ${nightLabel(quote.nights)}`,
    `Tarifa: ${formatUsd(quote.nightlyUsd)}/noche (${quote.season.label})`,
    quote.cleaningFeeUsd > 0
      ? `Limpieza: ${formatUsd(quote.cleaningFeeUsd)}`
      : "Limpieza: sin cargo",
    `Ahorro por reserva directa (${quote.discountPercent}%): ${formatUsd(quote.savingsUsd)}`,
    `Total estimado: ${formatUsd(quote.totalUsd)}${quote.isExample ? " (precio de ejemplo, sujeto a confirmación)" : " (sujeto a confirmación)"}`,
    notes.trim() ? `Notas: ${notes.trim()}` : null,
    "",
    "Pago por transferencia bancaria una vez confirmado. Gracias!",
  ];

  return lines.filter((line) => line !== null).join("\n");
}

export function whatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}
