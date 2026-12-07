"use client";

import { ExternalLink } from "lucide-react";

export function BookingStep({
  onConfirmBooking,
}: {
  onConfirmBooking: () => void;
}) {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="font-serif text-3xl md:text-4xl text-foreground mb-3">
          Reserva tu Estancia
        </h2>
        <p className="text-muted-foreground font-sans text-lg leading-relaxed max-w-lg mx-auto">
          Elige tu plataforma preferida para reservar tus fechas en Casa La
          Selva. Una vez que tengas tu confirmación, regresa y continúa.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <a
          href="https://www.booking.com/Share-Slul0VX"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col items-center gap-4 bg-card border border-border rounded-xl p-8 hover:border-primary/50 hover:shadow-lg transition-all"
        >
          <div className="w-16 h-16 rounded-full bg-[#003580] flex items-center justify-center">
            <span className="text-[#febb02] font-sans font-bold text-lg">
              B.
            </span>
          </div>
          <span className="font-sans font-bold text-lg text-foreground">
            Booking.com
          </span>
          <span className="text-muted-foreground text-sm flex items-center gap-1">
            Abrir en nueva pestaña <ExternalLink className="w-3 h-3" />
          </span>
        </a>

        <a
          href="https://www.airbnb.com.ar/rooms/1437170656261982705?viralityEntryPoint=1&s=76%0A&source_impression_id=p3_1770674179_P3E0Gdx6yG_b5znH"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col items-center gap-4 bg-card border border-border rounded-xl p-8 hover:border-primary/50 hover:shadow-lg transition-all"
        >
          <div className="w-16 h-16 rounded-full bg-[#FF5A5F] flex items-center justify-center">
            <svg
              className="w-8 h-8 text-card"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2C7.52 2 4 4.76 4 8.22c0 2.3 1.76 5.08 5.24 8.34.84.78 1.76 1.62 2.76 2.56 1-0.94 1.92-1.78 2.76-2.56C18.24 13.3 20 10.52 20 8.22 20 4.76 16.48 2 12 2zm0 8.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 5.5 12 5.5s2.5 1.12 2.5 2.5S13.38 10.5 12 10.5z" />
            </svg>
          </div>
          <span className="font-sans font-bold text-lg text-foreground">
            Airbnb
          </span>
          <span className="text-muted-foreground text-sm flex items-center gap-1">
            Abrir en nueva pestaña <ExternalLink className="w-3 h-3" />
          </span>
        </a>
      </div>

      <div className="text-center pt-4">
        <p className="text-muted-foreground text-sm mb-4">
          ¿Ya tienes tu reserva?
        </p>
        <button
          onClick={onConfirmBooking}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-lg font-sans font-bold hover:bg-primary/90 transition-colors"
        >
          Ya Tengo Mi Reserva
        </button>
      </div>
    </div>
  );
}
