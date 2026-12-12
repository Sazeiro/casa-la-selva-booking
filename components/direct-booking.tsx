"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  PawPrint,
} from "lucide-react";
import { AvailabilityCalendar } from "@/components/availability-calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CHECK_IN_TIME,
  CHECK_OUT_TIME,
  DIRECT_DISCOUNT_PERCENT,
  MAX_GUESTS,
  SEASON_RATES,
} from "@/lib/booking-config";
import { formatStayDate, validateStay } from "@/lib/dates";
import { HOUSE_INFO } from "@/lib/house-info";
import { AIRBNB_URL, BOOKING_URL } from "@/lib/listings";
import { formatUsd, nightLabel, quoteStay } from "@/lib/pricing";
import { buildWhatsAppMessage, whatsAppUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

type AvailabilityOk = {
  ok: true;
  today: string;
  checkInTime: string;
  checkOutTime: string;
  minNights: number;
  maxNights: number;
  horizonDays: number;
  maxGuests: number;
  occupied: { start: string; end: string }[];
  occupiedDates: string[];
  externalConnected: boolean;
  notice: string | null;
};

type AvailabilityError = { ok: false; error: string };

export function DirectBooking({
  onAlreadyBooked,
}: {
  onAlreadyBooked: () => void;
}) {
  const formId = useId();
  const [availability, setAvailability] = useState<AvailabilityOk | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [guests, setGuests] = useState("2");
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const previousCheckout = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/availability", { cache: "no-store" });
      const data = (await response.json()) as AvailabilityOk | AvailabilityError;
      if (!response.ok || !data.ok) {
        setLoadError(
          data.ok ? "No pudimos cargar el calendario." : data.error,
        );
        // Degradación: calendario usable sin sync externo
        setAvailability({
          ok: true,
          today: new Date().toISOString().slice(0, 10),
          checkInTime: CHECK_IN_TIME,
          checkOutTime: CHECK_OUT_TIME,
          minNights: 1,
          maxNights: 30,
          horizonDays: 365,
          maxGuests: MAX_GUESTS,
          occupied: [],
          occupiedDates: [],
          externalConnected: false,
          notice:
            "La disponibilidad externa no está disponible ahora. Podés igual elegir fechas y pedirnos confirmación por WhatsApp.",
        });
        return;
      }
      setLoadError(null);
      setAvailability(data);
    } catch {
      setLoadError("No pudimos cargar el calendario.");
      setAvailability({
        ok: true,
        today: new Date().toISOString().slice(0, 10),
        checkInTime: CHECK_IN_TIME,
        checkOutTime: CHECK_OUT_TIME,
        minNights: 1,
        maxNights: 30,
        horizonDays: 365,
        maxGuests: MAX_GUESTS,
        occupied: [],
        occupiedDates: [],
        externalConnected: false,
        notice:
          "La disponibilidad externa no está disponible ahora. Podés igual elegir fechas y pedirnos confirmación por WhatsApp.",
      });
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (checkOut && previousCheckout.current !== checkOut) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("reserva-cotizador")?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
    }
    previousCheckout.current = checkOut;
  }, [checkOut]);

  const blocked = new Set(availability?.occupiedDates ?? []);
  const stay =
    availability && checkIn && checkOut
      ? validateStay(checkIn, checkOut, {
          today: availability.today,
          blocked,
          minNights: availability.minNights,
          maxNights: availability.maxNights,
          horizonDays: availability.horizonDays,
        })
      : null;
  const ready = Boolean(stay?.ok);
  const quote = ready && checkIn && checkOut ? quoteStay(checkIn, checkOut) : null;

  const onDay = (iso: string) => {
    if (!availability) return;
    setFormError(null);
    setCopied(false);

    if (!checkIn || checkOut) {
      if (blocked.has(iso)) {
        setCheckIn(null);
        setCheckOut(null);
        setHint(
          "Esa noche está ocupada. Si elegís antes la llegada, este día puede ser la salida.",
        );
        return;
      }
      setCheckIn(iso);
      setCheckOut(null);
      setHint("Ahora elegí el día de salida.");
      return;
    }

    if (iso <= checkIn) {
      if (blocked.has(iso)) {
        setHint("Esa noche está ocupada.");
        return;
      }
      setCheckIn(iso);
      setCheckOut(null);
      setHint("Ahora elegí el día de salida.");
      return;
    }

    const result = validateStay(checkIn, iso, {
      today: availability.today,
      blocked,
      minNights: availability.minNights,
      maxNights: availability.maxNights,
      horizonDays: availability.horizonDays,
    });
    if (!result.ok) {
      setHint(result.message);
      return;
    }
    setCheckOut(iso);
    setHint(null);
  };

  const clearDates = () => {
    setCheckIn(null);
    setCheckOut(null);
    setHint(null);
    setFormError(null);
    setCopied(false);
  };

  const buildMessage = () => {
    if (!checkIn || !checkOut || !quote) return null;
    const guestCount = Number(guests);
    if (!name.trim() || !phone.trim() || !guestCount) {
      setFormError("Completá nombre, teléfono y cantidad de huéspedes.");
      return null;
    }
    if (guestCount < 1 || guestCount > (availability?.maxGuests ?? MAX_GUESTS)) {
      setFormError(`Los huéspedes tienen que ser entre 1 y ${MAX_GUESTS}.`);
      return null;
    }
    setFormError(null);
    return buildWhatsAppMessage({
      checkIn,
      checkOut,
      guests: guestCount,
      name,
      phone,
      email,
      notes,
      quote,
    });
  };

  const openWhatsApp = () => {
    const message = buildMessage();
    if (!message) return;
    window.open(whatsAppUrl(message), "_blank", "noopener,noreferrer");
  };

  const copyMessage = async () => {
    const message = buildMessage();
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setFormError("No pudimos copiar el texto. Probá seleccionarlo manualmente.");
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      <HouseIntro />

      <section className="space-y-4" aria-labelledby="reservar-directo-titulo">
        <div className="mx-auto max-w-md text-center">
          <p className="mb-2 font-sans text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Reservá directo
          </p>
          <h2
            id="reservar-directo-titulo"
            className="mb-3 font-serif text-3xl text-foreground md:text-4xl"
          >
            Elegí tus fechas
          </h2>
          <p className="font-sans text-base leading-relaxed text-muted-foreground">
            Check-in a las {availability?.checkInTime ?? CHECK_IN_TIME} ·
            check-out a las {availability?.checkOutTime ?? CHECK_OUT_TIME}. El
            día que salís puede entrar otro huésped.
          </p>
          <p className="mt-3 font-sans text-sm text-foreground">
            <span className="font-bold">
              {DIRECT_DISCOUNT_PERCENT}% de descuento
            </span>{" "}
            por reservar directo (frente a la referencia de plataformas). Sin
            cargo de limpieza. Precios de ejemplo hasta confirmación.
          </p>
        </div>

        {loadError && !availability ? (
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-4 text-center">
            <p role="alert" className="text-sm text-foreground">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-sans text-sm font-bold text-primary-foreground"
            >
              Reintentar
            </button>
          </div>
        ) : !availability ? (
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Cargando el calendario…
          </div>
        ) : (
          <AvailabilityCalendar
            today={availability.today}
            horizonDays={availability.horizonDays}
            maxNights={availability.maxNights}
            occupiedDates={availability.occupiedDates}
            checkIn={checkIn}
            checkOut={checkOut}
            onDay={onDay}
            externalConnected={availability.externalConnected}
            notice={availability.notice}
            hint={hint}
          />
        )}
      </section>

      {ready && quote && checkIn && checkOut ? (
        <section
          id="reserva-cotizador"
          className="scroll-mt-24 space-y-6"
          aria-labelledby="cotizador-titulo"
        >
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="mb-1 font-sans text-xs font-bold tracking-[0.18em] text-primary uppercase">
                  Cotización
                </p>
                <h3
                  id="cotizador-titulo"
                  className="font-serif text-2xl text-foreground"
                >
                  {formatStayDate(checkIn)} → {formatStayDate(checkOut)}
                </h3>
              </div>
              <button
                type="button"
                onClick={clearDates}
                className="inline-flex min-h-11 items-center font-sans text-sm font-bold text-primary"
              >
                Cambiar
              </button>
            </div>

            <dl className="space-y-2 font-sans text-sm text-foreground">
              <Row
                label={nightLabel(quote.nights)}
                value={`${formatUsd(quote.nightlyUsd)}/noche`}
              />
              <Row label="Temporada" value={quote.season.label} />
              <Row
                label={`Ref. plataformas`}
                value={formatUsd(quote.platformRefTotalUsd)}
                muted
              />
              <Row
                label={`Ahorro directo (${quote.discountPercent}%)`}
                value={`− ${formatUsd(quote.savingsUsd)}`}
              />
              <Row
                label="Limpieza"
                value={
                  quote.cleaningFeeUsd > 0
                    ? formatUsd(quote.cleaningFeeUsd)
                    : "Sin cargo"
                }
              />
              <div className="border-t border-border pt-3">
                <Row
                  label="Total estimado"
                  value={formatUsd(quote.totalUsd)}
                  strong
                />
              </div>
            </dl>

            {quote.isExample ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Valores de ejemplo (Booking − {DIRECT_DISCOUNT_PERCENT}%). El
                total queda sujeto a confirmación manual y el pago es por
                transferencia bancaria.
              </p>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Total sujeto a confirmación manual. El pago es por transferencia
                bancaria.
              </p>
            )}
          </div>

          <form
            className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              openWhatsApp();
            }}
          >
            <h3 className="font-serif text-2xl text-foreground">
              Pedido de reserva
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Completá tus datos y te abrimos WhatsApp con el pedido armado.
              No se cobra en esta página.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-checkin`}>Check-in</Label>
                <Input
                  id={`${formId}-checkin`}
                  value={checkIn}
                  readOnly
                  className="h-11 bg-muted/40 text-base"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-checkout`}>Check-out</Label>
                <Input
                  id={`${formId}-checkout`}
                  value={checkOut}
                  readOnly
                  className="h-11 bg-muted/40 text-base"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-guests`}>Huéspedes (1 a {MAX_GUESTS})</Label>
              <select
                id={`${formId}-guests`}
                name="guests"
                required
                value={guests}
                onChange={(event) => setGuests(event.target.value)}
                className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {Array.from(
                  { length: availability?.maxGuests ?? MAX_GUESTS },
                  (_, index) => index + 1,
                ).map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>Nombre</Label>
              <Input
                id={`${formId}-name`}
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-phone`}>Teléfono / WhatsApp</Label>
              <Input
                id={`${formId}-phone`}
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+54 9 11 0000 0000"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-email`}>Email</Label>
              <Input
                id={`${formId}-email`}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-notes`}>
                Comentarios / notas{" "}
                <span className="font-normal text-muted-foreground">
                  (ej. si viajan con mascota)
                </span>
              </Label>
              <Textarea
                id={`${formId}-notes`}
                name="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Viajamos con perro, llegamos tarde, etc."
                className="min-h-[96px] text-base"
              />
            </div>

            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 font-sans font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <MessageCircle className="h-5 w-5" aria-hidden />
              Pedir por WhatsApp
            </button>

            <button
              type="button"
              onClick={() => void copyMessage()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 font-sans text-sm font-bold text-foreground transition-colors hover:bg-secondary"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-primary" aria-hidden />
                  Texto copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden />
                  Copiar texto del pedido
                </>
              )}
            </button>
          </form>
        </section>
      ) : null}

      <PlatformsFallback />
      <AlreadyBooked onAlreadyBooked={onAlreadyBooked} />
    </div>
  );
}

function HouseIntro() {
  return (
    <section className="space-y-6" aria-labelledby="casa-titulo">
      <div className="text-center">
        <h2
          id="casa-titulo"
          className="mb-3 font-serif text-3xl text-foreground md:text-4xl"
        >
          {HOUSE_INFO.name}
        </h2>
        <p className="mx-auto max-w-lg font-sans text-base leading-relaxed text-muted-foreground sm:text-lg">
          {HOUSE_INFO.tagline} {HOUSE_INFO.place}. Hasta {HOUSE_INFO.maxGuests}{" "}
          personas · {HOUSE_INFO.bedrooms} dormitorios · {HOUSE_INFO.bathrooms}{" "}
          baños · parrilla · acepta mascotas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {HOUSE_INFO.photos.map((photo, index) => (
          <div
            key={photo.src}
            className={cn(
              "relative overflow-hidden rounded-xl bg-muted",
              index === 0 ? "col-span-2 aspect-[16/9] sm:aspect-[2/1]" : "aspect-[4/3]",
            )}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              className="object-cover transition-transform duration-500 motion-safe:hover:scale-[1.03]"
              sizes={
                index === 0
                  ? "(max-width: 768px) 100vw, 768px"
                  : "(max-width: 768px) 50vw, 384px"
              }
              priority={index === 0}
            />
          </div>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 font-serif text-xl text-foreground">Comodidades</h3>
          <ul className="space-y-2">
            {HOUSE_INFO.amenities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 font-sans text-sm text-foreground"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-3 inline-flex items-center gap-1.5 font-sans text-sm text-muted-foreground">
            <PawPrint className="h-4 w-4 text-primary" aria-hidden />
            Mascotas bienvenidas — avisanos en el pedido.
          </p>
        </div>
        <div>
          <h3 className="mb-3 font-serif text-xl text-foreground">Reglas</h3>
          <ul className="space-y-2">
            {HOUSE_INFO.rules.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 font-sans text-sm text-foreground"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card/80 px-4 py-3 text-center">
        <p className="font-sans text-sm text-muted-foreground">
          Tarifas de ejemplo (Booking − {DIRECT_DISCOUNT_PERCENT}%):{" "}
          {SEASON_RATES.map((rate, index) => (
            <span key={rate.id}>
              {index > 0 ? " · " : null}
              <span className="text-foreground">
                {rate.label} {formatUsd(rate.nightlyUsd)}/noche
              </span>
            </span>
          ))}
          .
        </p>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  muted,
  strong,
}: {
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt
        className={cn(
          "text-muted-foreground",
          muted && "text-muted-foreground/80",
          strong && "font-bold text-foreground",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "text-right",
          muted && "text-muted-foreground line-through decoration-foreground/30",
          strong && "font-serif text-xl font-normal text-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function PlatformsFallback() {
  return (
    <section className="space-y-4 border-t border-border pt-8">
      <div className="text-center">
        <h3 className="mb-2 font-serif text-2xl text-foreground">
          ¿Preferís Booking o Airbnb?
        </h3>
        <p className="mx-auto max-w-md font-sans text-sm leading-relaxed text-muted-foreground">
          También podés reservar por las plataformas. Reservando directo
          ahorrás {DIRECT_DISCOUNT_PERCENT}% sobre la referencia.
        </p>
      </div>
      <div className="mx-auto grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
        <a
          href={BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#003580]">
            <span className="font-sans text-base font-bold text-[#febb02]">B.</span>
          </div>
          <span className="font-sans text-sm font-bold text-foreground">
            Booking.com
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            Abrir <ExternalLink className="h-3 w-3" />
          </span>
        </a>
        <a
          href={AIRBNB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5A5F]">
            <span className="font-sans text-base font-bold text-card">A.</span>
          </div>
          <span className="font-sans text-sm font-bold text-foreground">Airbnb</span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            Abrir <ExternalLink className="h-3 w-3" />
          </span>
        </a>
      </div>
    </section>
  );
}

function AlreadyBooked({ onAlreadyBooked }: { onAlreadyBooked: () => void }) {
  return (
    <div className="pt-2 text-center">
      <p className="mb-4 text-sm text-muted-foreground">¿Ya tenés tu reserva?</p>
      <button
        type="button"
        onClick={onAlreadyBooked}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-8 py-3 font-sans font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Ya reservé
      </button>
    </div>
  );
}
