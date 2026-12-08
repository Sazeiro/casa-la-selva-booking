"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { BookingStep } from "@/components/booking-step";
import { InstructionSteps } from "@/components/instruction-step";

type View = "home" | "book" | "guest";

const DEFAULT_TITLE = "Casa La Selva | Instrucciones para Huéspedes";

function viewFromHash(hash: string): View {
  if (hash === "#quiero-reservar") return "book";
  if (hash === "#ya-reserve") return "guest";
  return "home";
}

function hashForView(view: View): string {
  if (view === "book") return "#quiero-reservar";
  if (view === "guest") return "#ya-reserve";
  return "";
}

export default function Page() {
  const [view, setView] = useState<View>("home");

  useEffect(() => {
    const sync = () => {
      setView(viewFromHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useEffect(() => {
    const titles: Record<View, string> = {
      home: DEFAULT_TITLE,
      book: "Quiero reservar | Casa La Selva",
      guest: "Ya reservé | Casa La Selva",
    };
    document.title = titles[view];
  }, [view]);

  const navigate = (next: View) => {
    const hash = hashForView(next);
    if (!hash) {
      if (window.location.hash) {
        window.history.pushState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      }
      setView("home");
      window.scrollTo(0, 0);
      return;
    }
    if (window.location.hash === hash) {
      setView(next);
      window.scrollTo(0, 0);
      return;
    }
    window.location.hash = hash;
  };

  if (view === "home") {
    return (
      <main className="min-h-dvh">
        <HeroSection
          onBooked={() => navigate("guest")}
          onReserve={() => navigate("book")}
        />
      </main>
    );
  }

  const switchLabel = view === "guest" ? "Quiero reservar" : "Ya reservé";

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-1">
          <p className="pt-1 text-center font-serif text-lg leading-none text-primary">
            Casa La Selva
          </p>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="inline-flex min-h-11 items-center gap-1.5 font-sans text-sm text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" />
              Inicio
            </button>
            <button
              type="button"
              onClick={() => navigate(view === "guest" ? "book" : "guest")}
              className="inline-flex min-h-11 items-center font-sans text-sm font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {switchLabel}
            </button>
          </div>
        </div>
      </header>

      <section className="flex-1 px-4 py-6 sm:py-12">
        <div className="mx-auto max-w-3xl">
          {view === "book" ? (
            <BookingStep onAlreadyBooked={() => navigate("guest")} />
          ) : (
            <div className="space-y-8">
              <InstructionSteps />
              <div className="border-t border-border pt-8 pb-4 text-center">
                <p className="mb-2 font-serif text-2xl text-foreground">
                  ¡Disfruta tu estancia!
                </p>
                <p className="font-sans leading-relaxed text-muted-foreground">
                  Si necesitas algo, no dudes en contactarnos. Esperamos que
                  pases un tiempo maravilloso en Casa La Selva.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="bg-foreground px-4 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-1 font-serif text-lg text-primary-foreground/90">
            Casa La Selva
          </p>
          <p className="font-sans text-sm text-primary-foreground/50">
            Tu hogar en la playa
          </p>
        </div>
      </footer>
    </main>
  );
}
