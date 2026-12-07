"use client";

import Image from "next/image";
import { ChevronDown, ImageIcon } from "lucide-react";

/*
 * -------------------------------------------------------
 *  HOW TO ADD YOUR OWN HERO PHOTO:
 *  1. Place your photo at: public/images/hero.jpg
 *  2. The image will automatically appear as the background.
 *  3. Recommended size: at least 1920x1080 for best quality.
 * -------------------------------------------------------
 */
const HERO_IMAGE = "/images/hero.jpg";

export function HeroSection({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background photo (your own image) */}
      <div className="absolute inset-0">
        <Image
          src={HERO_IMAGE || "/placeholder.svg"}
          alt="Casa La Selva exterior"
          fill
          className="object-cover"
          priority
          sizes="100vw"
          onError={(e) => {
            // Hide the broken image and let the fallback show
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
        {/* Fallback when no image file is placed yet */}
        <div className="absolute inset-0 bg-[#2d4a37]" />
        <div className="absolute inset-0 bg-foreground/40" />
      </div>

      {/* Placeholder hint (shows behind the overlay if no image) */}
      <div className="absolute inset-0 flex items-end justify-center pb-[28%] z-0 pointer-events-none">
        <div className="flex flex-col items-center gap-2 text-primary-foreground/30">
          <ImageIcon className="w-12 h-12" />
          <span className="font-sans text-sm">
            Add your photo at /public/images/hero.jpg
          </span>
        </div>
      </div>

      <div className="relative z-10 text-center px-4 max-w-3xl mx-auto">
        <p className="text-primary-foreground/80 font-sans tracking-widest uppercase text-sm mb-4">
          Bienvenidos a
        </p>
        <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl text-primary-foreground mb-6 text-balance leading-tight">
          Casa La Selva
        </h1>
        <p className="text-primary-foreground/90 font-sans text-lg md:text-xl leading-relaxed max-w-xl mx-auto mb-10">
          Tu refugio en la playa te espera. Reserva tu estancia y sigue los
          sencillos pasos para disfrutar de una llegada sin contratiempos.
        </p>
        <button
          onClick={onGetStarted}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-lg font-sans font-bold text-lg hover:bg-primary/90 transition-colors"
        >
          Comenzar
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 animate-bounce">
        <ChevronDown className="w-8 h-8 text-primary-foreground/60" />
      </div>
    </section>
  );
}
