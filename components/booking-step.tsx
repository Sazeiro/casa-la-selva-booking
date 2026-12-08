"use client";

import { ExternalLink } from "lucide-react";
import { AIRBNB_URL, BOOKING_URL } from "@/lib/listings";

export function BookingStep({
  onAlreadyBooked,
}: {
  onAlreadyBooked: () => void;
}) {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="text-center">
        <h2 className="mb-3 font-serif text-3xl text-foreground md:text-4xl">
          Reserva tu Estancia
        </h2>
        <p className="mx-auto max-w-lg font-sans text-lg leading-relaxed text-muted-foreground">
          Elige tu plataforma preferida para reservar tus fechas en Casa La
          Selva. Cuando tengas la confirmación, entra en «Ya reservé» para el
          pago, la llegada y la casa.
        </p>
      </div>

      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        <a
          href={BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:gap-4 sm:p-8"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#003580]">
            <span className="font-sans text-lg font-bold text-[#febb02]">B.</span>
          </div>
          <span className="font-sans text-lg font-bold text-foreground">
            Booking.com
          </span>
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            Abrir en nueva pestaña <ExternalLink className="h-3 w-3" />
          </span>
        </a>

        <a
          href={AIRBNB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:gap-4 sm:p-8"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FF5A5F]">
            <span className="font-sans text-lg font-bold text-card">A.</span>
          </div>
          <span className="font-sans text-lg font-bold text-foreground">
            Airbnb
          </span>
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            Abrir en nueva pestaña <ExternalLink className="h-3 w-3" />
          </span>
        </a>
      </div>

      <div className="pt-2 text-center">
        <p className="mb-4 text-sm text-muted-foreground">
          ¿Ya tienes tu reserva?
        </p>
        <button
          type="button"
          onClick={onAlreadyBooked}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-8 py-3 font-sans font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Ya reservé
        </button>
      </div>
    </div>
  );
}
