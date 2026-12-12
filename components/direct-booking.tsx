"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bath,
  BedDouble,
  Car,
  Check,
  Copy,
  Flame,
  MessageCircle,
  PawPrint,
  Umbrella,
  Users,
  Wifi,
  type LucideIcon,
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
import { HOUSE_INFO, type AmenityIcon } from "@/lib/house-info";
import { AIRBNB_URL, BOOKING_URL } from "@/lib/listings";
import {
  formatUsd,
  nightLabel,
  quoteStay,
  type QuoteBreakdown,
} from "@/lib/pricing";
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

const AMENITY_ICONS: Record<AmenityIcon, LucideIcon> = {
  guests: Users,
  bed: BedDouble,
  bath: Bath,
  grill: Flame,
  pets: PawPrint,
  wifi: Wifi,
  parking: Car,
  beach: Umbrella,
};

const eyebrow =
  "font-sans text-xs font-bold tracking-[0.18em] text-primary uppercase";

// Degradación: calendario usable aunque la API no responda.
function offlineAvailability(): AvailabilityOk {
  return {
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
      "No pudimos cargar la disponibilidad. Elegí fechas igual y te confirmamos por WhatsApp.",
  };
}

function scrollToId(id: string, onlyIfHidden = false) {
  const element = document.getElementById(id);
  if (!element) return;
  if (onlyIfHidden) {
    const rect = element.getBoundingClientRect();
    if (rect.top >= 80 && rect.bottom <= window.innerHeight) return;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export function DirectBooking({
  onAlreadyBooked,
}: {
  onAlreadyBooked: () => void;
}) {
  const formId = useId();
  const [availability, setAvailability] = useState<AvailabilityOk | null>(null);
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
      setAvailability(response.ok && data.ok ? data : offlineAvailability());
    } catch {
      setAvailability(offlineAvailability());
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
      scrollToId("reserva-cotizador", true);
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
  const maxGuests = availability?.maxGuests ?? MAX_GUESTS;

  const onDay = (iso: string) => {
    if (!availability) return;
    setFormError(null);
    setCopied(false);

    if (!checkIn || checkOut) {
      if (blocked.has(iso)) {
        setCheckIn(null);
        setCheckOut(null);
        setHint("Esa noche está ocupada. Sí puede ser tu día de salida.");
        return;
      }
      setCheckIn(iso);
      setCheckOut(null);
      setHint("Ahora elegí la salida.");
      return;
    }

    if (iso <= checkIn) {
      if (blocked.has(iso)) {
        setHint("Esa noche está ocupada.");
        return;
      }
      setCheckIn(iso);
      setCheckOut(null);
      setHint("Ahora elegí la salida.");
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
      setFormError("Completá nombre, WhatsApp y cantidad de personas.");
      return null;
    }
    if (guestCount < 1 || guestCount > maxGuests) {
      setFormError(`Pueden ser de 1 a ${MAX_GUESTS} personas.`);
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
      setFormError("No se pudo copiar. Probá de nuevo.");
    }
  };

  return (
    <div className="space-y-16 sm:space-y-20">
      <HouseIntro onSeeDates={() => scrollToId("fechas")} />

      <section
        id="fechas"
        className="scroll-mt-24 space-y-6"
        aria-labelledby="reservar-directo-titulo"
      >
        <div className="max-w-xl">
          <p className={eyebrow}>Reservá directo</p>
          <h2
            id="reservar-directo-titulo"
            className="mt-2 font-serif text-3xl text-foreground sm:text-4xl"
          >
            Fechas y precio
          </h2>
          <p className="mt-2 font-sans text-[0.95rem] text-muted-foreground">
            Check-in {availability?.checkInTime ?? CHECK_IN_TIME} · check-out{" "}
            {availability?.checkOutTime ?? CHECK_OUT_TIME} · mínimo{" "}
            {nightLabel(availability?.minNights ?? 1)}.
          </p>
        </div>

        <div className="grid items-start gap-4 md:grid-cols-2 md:gap-6">
          {availability ? (
            <AvailabilityCalendar
              today={availability.today}
              horizonDays={availability.horizonDays}
              maxNights={availability.maxNights}
              occupiedDates={availability.occupiedDates}
              checkIn={checkIn}
              checkOut={checkOut}
              onDay={onDay}
              notice={availability.notice}
              hint={hint}
            />
          ) : (
            <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-border bg-card text-sm text-muted-foreground">
              Cargando calendario…
            </div>
          )}

          <div id="reserva-cotizador" className="scroll-mt-24">
            {quote && checkIn && checkOut ? (
              <QuoteCard
                quote={quote}
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={clearDates}
              />
            ) : (
              <RatesCard />
            )}
          </div>
        </div>

        {quote ? (
          <form
            aria-labelledby={`${formId}-title`}
            className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(20,48,38,0.04)] sm:p-7"
            onSubmit={(event) => {
              event.preventDefault();
              openWhatsApp();
            }}
          >
            <div className="mb-5">
              <h3
                id={`${formId}-title`}
                className="font-serif text-2xl text-foreground"
              >
                Pedí tu reserva
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Te abrimos WhatsApp con el pedido listo. Confirmamos y pagás
                por transferencia: acá no se cobra nada.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={`${formId}-name`} label="Nombre">
                <Input
                  id={`${formId}-name`}
                  name="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="h-11 text-base"
                />
              </Field>
              <Field id={`${formId}-phone`} label="WhatsApp">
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
              </Field>
              <Field id={`${formId}-email`} label="Email">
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
              </Field>
              <Field id={`${formId}-guests`} label="Personas">
                <select
                  id={`${formId}-guests`}
                  name="guests"
                  required
                  value={guests}
                  onChange={(event) => setGuests(event.target.value)}
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {Array.from({ length: maxGuests }, (_, index) => index + 1).map(
                    (count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ),
                  )}
                </select>
              </Field>
              <Field
                id={`${formId}-notes`}
                label="Notas"
                optional
                className="sm:col-span-2"
              >
                <Textarea
                  id={`${formId}-notes`}
                  name="notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Ej.: vamos con perro, llegamos tarde…"
                  className="min-h-[88px] text-base"
                />
              </Field>
            </div>

            {formError ? (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse sm:items-center sm:justify-start sm:gap-3">
              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-sans font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-5 w-5" aria-hidden />
                Pedir por WhatsApp
              </button>
              <button
                type="button"
                onClick={() => void copyMessage()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-sans text-sm font-bold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-primary" aria-hidden />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden />
                    Copiar pedido
                  </>
                )}
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <MoreOptions onAlreadyBooked={onAlreadyBooked} />
    </div>
  );
}

function HouseIntro({ onSeeDates }: { onSeeDates: () => void }) {
  const [main, ...rest] = HOUSE_INFO.photos;
  return (
    <section className="space-y-10" aria-labelledby="casa-titulo">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-lg">
          <p className={eyebrow}>{HOUSE_INFO.place}</p>
          <h1
            id="casa-titulo"
            className="mt-2 font-serif text-4xl leading-tight text-foreground sm:text-5xl"
          >
            {HOUSE_INFO.name}
          </h1>
          <p className="mt-3 font-sans text-base leading-relaxed text-muted-foreground sm:text-lg">
            Casa para {HOUSE_INFO.maxGuests} personas, con parrilla y lugar
            para tu mascota. Reservando acá pagás {DIRECT_DISCOUNT_PERCENT}%
            menos que en Booking o Airbnb.
          </p>
        </div>
        <button
          type="button"
          onClick={onSeeDates}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-primary px-5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:self-auto"
        >
          Ver fechas y precio
          <ArrowDown className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 md:h-[440px] md:grid-cols-3 md:grid-rows-2">
        <Photo
          {...main}
          priority
          sizes="(max-width: 768px) 100vw, 600px"
          className="col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto"
        />
        {rest.map((photo) => (
          <Photo
            key={photo.src}
            {...photo}
            sizes="(max-width: 768px) 50vw, 300px"
            className="aspect-square md:aspect-auto"
          />
        ))}
      </div>

      <div className="grid gap-10 md:grid-cols-[3fr_2fr] md:gap-12">
        <div>
          <h2 className="font-serif text-2xl text-foreground">Qué tiene</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 md:grid-cols-2">
            {HOUSE_INFO.amenities.map(({ icon, label }) => {
              const Icon = AMENITY_ICONS[icon];
              return (
                <li
                  key={label}
                  className="flex items-center gap-3 font-sans text-[0.95rem] text-foreground"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-foreground">Reglas</h2>
          <ul className="mt-4 divide-y divide-border border-y border-border font-sans text-[0.95rem] text-foreground">
            <li className="py-2.5">
              Check-in {CHECK_IN_TIME} · check-out {CHECK_OUT_TIME}.
            </li>
            {HOUSE_INFO.rules.map((rule) => (
              <li key={rule} className="py-2.5">
                {rule}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Photo({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl bg-muted", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-700 motion-safe:hover:scale-[1.03]"
      />
    </div>
  );
}

function Field({
  id,
  label,
  optional,
  className,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-muted-foreground">(opcional)</span>
        ) : null}
      </Label>
      {children}
    </div>
  );
}

const panel =
  "rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(20,48,38,0.04)] sm:p-6";

function RatesCard() {
  return (
    <div className={panel}>
      <p className={eyebrow}>Precio por noche</p>
      <ul className="mt-4 divide-y divide-border">
        {SEASON_RATES.map((rate) => (
          <li
            key={rate.id}
            className="flex items-baseline justify-between gap-4 py-3 first:pt-0"
          >
            <span className="font-sans text-[0.95rem] text-foreground">
              {rate.label}
            </span>
            <span className="shrink-0 font-serif text-xl text-foreground">
              {formatUsd(rate.nightlyUsd)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Ya con {DIRECT_DISCOUNT_PERCENT}% menos que en Booking. Sin cargo de
        limpieza. Precios de ejemplo, a confirmar.
      </p>
      <p className="mt-4 flex items-center gap-2 rounded-xl bg-secondary/70 px-4 py-3 text-sm font-bold text-foreground">
        <ArrowRight className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        Elegí fechas para ver el total.
      </p>
    </div>
  );
}

function QuoteCard({
  quote,
  checkIn,
  checkOut,
  onChange,
}: {
  quote: QuoteBreakdown;
  checkIn: string;
  checkOut: string;
  onChange: () => void;
}) {
  return (
    <div className={panel} aria-labelledby="cotizador-titulo">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={eyebrow}>Tu estadía</p>
          <h3
            id="cotizador-titulo"
            className="mt-1.5 font-serif text-xl leading-snug text-foreground sm:text-2xl"
          >
            <span className="whitespace-nowrap">{formatStayDate(checkIn)}</span>{" "}
            → <span className="whitespace-nowrap">{formatStayDate(checkOut)}</span>
          </h3>
        </div>
        <button
          type="button"
          onClick={onChange}
          className="-mr-2 inline-flex min-h-11 items-center rounded-full px-3 font-sans text-sm font-bold text-primary hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Cambiar
        </button>
      </div>

      <dl className="mt-5 space-y-2.5 font-sans text-[0.95rem]">
        <Row
          label={`${formatUsd(quote.nightlyUsd)} × ${nightLabel(quote.nights)}`}
          value={formatUsd(quote.subtotalUsd)}
        />
        <Row
          label="Limpieza"
          value={
            quote.cleaningFeeUsd > 0 ? formatUsd(quote.cleaningFeeUsd) : "Sin cargo"
          }
        />
        <Row
          label="En Booking o Airbnb"
          value={formatUsd(quote.platformRefTotalUsd)}
          struck
        />
      </dl>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="font-sans text-sm font-bold text-foreground">Total</p>
          <p className="mt-1 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
            Ahorrás {formatUsd(quote.savingsUsd)} ({quote.discountPercent}%)
          </p>
        </div>
        <p className="font-serif text-3xl leading-none text-foreground">
          {formatUsd(quote.totalUsd)}
        </p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        {quote.season.label}.{" "}
        {quote.isExample
          ? "Precio de ejemplo: lo confirmamos por WhatsApp."
          : "Lo confirmamos por WhatsApp."}
      </p>
    </div>
  );
}

function Row({
  label,
  value,
  struck,
}: {
  label: string;
  value: string;
  struck?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "text-right text-foreground",
          struck && "text-muted-foreground line-through decoration-foreground/30",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function MoreOptions({ onAlreadyBooked }: { onAlreadyBooked: () => void }) {
  const link =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 font-sans text-sm font-bold text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <section className="space-y-6 border-t border-border pt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl text-foreground">
            ¿Preferís Booking o Airbnb?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Es la misma casa, sin el {DIRECT_DISCOUNT_PERCENT}% de descuento.
          </p>
        </div>
        <div className="flex gap-2">
          <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className={link}>
            Booking.com
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
          <a href={AIRBNB_URL} target="_blank" rel="noopener noreferrer" className={link}>
            Airbnb
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        ¿Ya reservaste?{" "}
        <button
          type="button"
          onClick={onAlreadyBooked}
          className="font-bold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ver la guía de llegada
        </button>
      </p>
    </section>
  );
}
