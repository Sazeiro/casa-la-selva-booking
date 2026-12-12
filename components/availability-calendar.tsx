"use client";

import { createContext, useContext, useRef, type RefObject } from "react";
import { DayPicker, useDayRender, type DayContentProps, type DayProps } from "react-day-picker";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDaysISO,
  formatLocalDate,
  formatStayDate,
  isoToLocalDate,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

type CalendarContextValue = {
  occupied: ReadonlySet<string>;
  checkIn: string | null;
  checkOut: string | null;
};

const CalendarContext = createContext<CalendarContextValue>({
  occupied: new Set(),
  checkIn: null,
  checkOut: null,
});

function BookingDayContent({ date, activeModifiers }: DayContentProps) {
  const marked = Boolean(activeModifiers.booked);
  return (
    <span className="flex h-full w-full items-center justify-center">
      {date.getDate()}
      {marked && !activeModifiers.selected ? (
        <span
          aria-hidden
          className="absolute bottom-1.5 h-1 w-1 rounded-full bg-foreground/55"
        />
      ) : null}
    </span>
  );
}

function BookingDay({ date, displayMonth }: DayProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rendered = useDayRender(
    date,
    displayMonth,
    buttonRef as RefObject<HTMLButtonElement>,
  );
  const { occupied, checkIn, checkOut } = useContext(CalendarContext);
  if (rendered.isHidden) return <div role="gridcell" />;
  if (!rendered.isButton) return <div {...rendered.divProps} />;

  const iso = formatLocalDate(date);
  const spoken = formatStayDate(iso);
  let label = spoken;
  if (iso === checkIn) label = `${spoken}, llegada`;
  else if (iso === checkOut) label = `${spoken}, salida`;
  else if (occupied.has(iso)) label = `${spoken}, ocupada`;

  const { className, children, style: _style, ...rest } = rendered.buttonProps;
  return (
    <button
      {...rest}
      ref={buttonRef}
      type="button"
      data-date={iso}
      aria-label={label}
      className={cn(
        "relative inline-flex h-11 w-full items-center justify-center rounded-md font-sans text-sm",
        "focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:text-muted-foreground disabled:opacity-35",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function AvailabilityCalendar({
  today,
  horizonDays,
  maxNights,
  occupiedDates,
  checkIn,
  checkOut,
  onDay,
  externalConnected,
  notice,
  hint,
}: {
  today: string;
  horizonDays: number;
  maxNights: number;
  occupiedDates: string[];
  checkIn: string | null;
  checkOut: string | null;
  onDay: (iso: string) => void;
  externalConnected: boolean;
  notice: string | null;
  hint: string | null;
}) {
  const occupied = new Set(occupiedDates);
  const selectedSpan = (iso: string) => {
    if (!checkIn) return false;
    if (!checkOut) return iso === checkIn;
    return iso >= checkIn && iso <= checkOut;
  };
  const fromDate = isoToLocalDate(today);
  const toDate = isoToLocalDate(addDaysISO(today, horizonDays + maxNights));
  const selected = checkIn
    ? {
        from: isoToLocalDate(checkIn),
        to: checkOut ? isoToLocalDate(checkOut) : undefined,
      }
    : undefined;

  return (
    <CalendarContext.Provider value={{ occupied, checkIn, checkOut }}>
      <div
        data-testid="availability-calendar"
        className="booking-calendar mx-auto w-full max-w-md rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4"
      >
        {notice ? (
          <p
            data-testid="calendar-notice"
            className="mb-3 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm leading-snug text-foreground"
          >
            {notice}
          </p>
        ) : null}
        <DayPicker
          mode="range"
          locale={es}
          weekStartsOn={1}
          showOutsideDays={false}
          fromDate={fromDate}
          toDate={toDate}
          defaultMonth={fromDate}
          selected={selected}
          onSelect={(_range, day) => onDay(formatLocalDate(day))}
          modifiers={{
            booked: (date) => {
              const iso = formatLocalDate(date);
              return occupied.has(iso) && !selectedSpan(iso);
            },
          }}
          modifiersClassNames={{
            booked: "bg-foreground/[0.08] text-muted-foreground",
          }}
          labels={{
            labelPrevious: () => "Mes anterior",
            labelNext: () => "Mes siguiente",
          }}
          formatters={{
            formatWeekdayName: (date) =>
              new Intl.DateTimeFormat("es-AR", { weekday: "short" })
                .format(date)
                .replace(".", ""),
          }}
          classNames={{
            root: "w-full",
            months: "w-full",
            month: "w-full space-y-3",
            caption: "relative flex h-11 items-center justify-center",
            caption_label: "font-serif text-lg capitalize text-foreground",
            nav: "flex items-center",
            nav_button:
              "absolute inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground hover:bg-secondary disabled:opacity-30",
            nav_button_previous: "left-0",
            nav_button_next: "right-0",
            table: "w-full border-collapse",
            head_row: "flex w-full",
            head_cell:
              "flex-1 text-center text-[0.7rem] font-normal uppercase text-muted-foreground",
            row: "mt-1 flex w-full",
            cell: "relative h-11 flex-1 p-0 text-center [&:has([aria-selected])]:bg-primary/15 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md",
            day: "h-11 w-full p-0 font-normal",
            day_selected:
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
            day_range_start: "rounded-l-md",
            day_range_end: "rounded-r-md",
            day_range_middle:
              "rounded-none aria-selected:bg-transparent aria-selected:text-foreground",
            day_today: "ring-1 ring-inset ring-primary/40",
            day_outside: "text-muted-foreground opacity-40",
            day_disabled: "text-muted-foreground opacity-35",
            day_hidden: "invisible",
          }}
          components={{
            Day: BookingDay,
            DayContent: BookingDayContent,
            IconLeft: () => <ChevronLeft className="h-5 w-5" />,
            IconRight: () => <ChevronRight className="h-5 w-5" />,
          }}
        />
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-foreground/10" />
            Ocupada{externalConnected ? "" : " (sin sync externo)"}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-primary" />
            Tu estadía
          </li>
        </ul>
        {hint ? (
          <p role="status" className="mt-3 text-sm leading-snug text-foreground">
            {hint}
          </p>
        ) : checkOut ? null : (
          <p className="mt-3 text-sm leading-snug text-muted-foreground">
            Tocá la llegada y después la salida.
          </p>
        )}
      </div>
    </CalendarContext.Provider>
  );
}
