"use client";

import type { ReactNode } from "react";
import { CalendarDays, ChevronRight, KeyRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function HeroSection({
  onBooked,
  onReserve,
}: {
  onBooked: () => void;
  onReserve: () => void;
}) {
  return (
    <section className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="hero-canopy absolute inset-0" />
      <CanopyLeaves />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-3xl">
          <div className="mx-auto max-w-xl text-center">
            <p className="mb-3 font-sans text-xs tracking-[0.28em] text-[#efe6d4] uppercase sm:text-sm">
              Bienvenidos a
            </p>
            <h1 className="font-serif text-[2.75rem] leading-[1.05] text-balance text-[#f7f3ea] sm:text-6xl md:text-7xl">
              Casa La Selva
            </h1>
            <p className="mx-auto mt-4 max-w-md font-sans text-base leading-relaxed text-[#e7e0d2] sm:text-lg">
              Tu refugio en la playa te espera. Elige cómo seguir.
            </p>
            <div
              aria-hidden
              className="mx-auto mt-5 flex items-center justify-center gap-3"
            >
              <span className="h-px w-10 bg-[#f7f3ea]/35" />
              <span className="h-1.5 w-1.5 rotate-45 bg-accent" />
              <span className="h-px w-10 bg-[#f7f3ea]/35" />
            </div>
          </div>

          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <PathChoice
              title="Ya reservé"
              description={
                <>
                  Pago, cómo llegar, la casa y el{" "}
                  <span className="whitespace-nowrap">check-out</span>
                </>
              }
              icon={KeyRound}
              onClick={onBooked}
            />
            <PathChoice
              title="Quiero reservar"
              description="Reservá directo o por Booking / Airbnb"
              icon={CalendarDays}
              onClick={onReserve}
            />
          </div>
        </div>
      </div>

      <footer className="relative z-10 px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <p className="mb-1 font-serif text-lg text-[#f7f3ea]/90">Casa La Selva</p>
        <p className="font-sans text-sm text-[#f7f3ea]/65">Tu hogar en la playa</p>
      </footer>
    </section>
  );
}

function PathChoice({
  title,
  description,
  icon: Icon,
  onClick,
}: {
  title: string;
  description: ReactNode;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex h-full w-full items-center gap-4 rounded-2xl bg-card p-4 text-left text-card-foreground shadow-lg sm:p-5",
        "transition-colors hover:bg-card/95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ead7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#143026]",
        "motion-safe:active:scale-[0.99]"
      )}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-2xl leading-tight">{title}</span>
        <span className="mt-1 block font-sans text-sm leading-snug text-muted-foreground">
          {description}
        </span>
      </span>
      <ChevronRight
        className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </button>
  );
}

function CanopyLeaves() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 text-[#f4efe4]"
    >
      <LeafSprig className="absolute -top-6 -left-10 h-44 w-44 opacity-20 sm:h-56 sm:w-56" />
      <LeafSprig className="absolute -right-14 -bottom-8 h-52 w-52 rotate-180 opacity-[0.16] sm:h-64 sm:w-64" />
    </div>
  );
}

function LeafSprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" fill="none" className={className}>
      <path
        d="M78 150c0-30 2-56 10-90 2-14 10-30 24-42"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M88 122c-20-2-36-14-44-32 14 2 26 2 40 10"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M92 98c18-6 34-8 48-4-12 14-24 20-44 24"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M90 74c-18-8-32-20-36-38 16 6 26 16 36 34"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M98 60c16-16 36-22 52-18-8 18-22 28-44 36"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M84 46c-8-18-10-34-2-50 12 14 14 28 12 48"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}
