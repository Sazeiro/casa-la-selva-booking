"use client";

import { useState, useRef } from "react";
import { HeroSection } from "@/components/hero-section";
import { BookingStep } from "@/components/booking-step";
import { InstructionSteps } from "@/components/instruction-step";
import { StepIndicator } from "@/components/step-indicator";
import { ArrowLeft, Trees } from "lucide-react";

export default function Page() {
  const [currentStep, setCurrentStep] = useState(0);
  const stepsRef = useRef<HTMLDivElement>(null);

  const scrollToSteps = () => {
    setCurrentStep(1);
    setTimeout(() => {
      stepsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleConfirmBooking = () => {
    setCurrentStep(2);
    setTimeout(() => {
      stepsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleBackToBooking = () => {
    setCurrentStep(1);
    setTimeout(() => {
      stepsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <main className="min-h-screen">
      <HeroSection onGetStarted={scrollToSteps} />

      {currentStep > 0 && (
        <section
          ref={stepsRef}
          className="relative min-h-screen py-16 px-4"
        >
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-8">
              <Trees className="w-6 h-6 text-primary" />
              <span className="font-serif text-xl text-primary">
                Casa La Selva
              </span>
            </div>

            <StepIndicator currentStep={currentStep} />

            {currentStep === 1 && (
              <BookingStep onConfirmBooking={handleConfirmBooking} />
            )}

            {currentStep === 2 && (
              <div className="space-y-8">
                <button
                  onClick={handleBackToBooking}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors font-sans text-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver a Reservar
                </button>

                <InstructionSteps />

                <div className="text-center pt-8 pb-4 border-t border-border">
                  <p className="font-serif text-2xl text-foreground mb-2">
                    ¡Disfruta tu estancia!
                  </p>
                  <p className="text-muted-foreground font-sans leading-relaxed">
                    Si necesitas algo, no dudes en contactarnos. Esperamos que
                    pases un tiempo maravilloso en Casa La Selva.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <footer className="bg-foreground py-8 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-serif text-lg text-primary-foreground/90 mb-1">
            Casa La Selva
          </p>
          <p className="text-primary-foreground/50 font-sans text-sm">
            Tu hogar en la playa
          </p>
        </div>
      </footer>
    </main>
  );
}
