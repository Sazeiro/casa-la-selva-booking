"use client";

import { useState } from "react";
import Image from "next/image";
import {
  MapPin,
  Key,
  Home,
  LogOut,
  ChevronRight,
  Play,
  X,
  ExternalLink,
  CreditCard,
} from "lucide-react";

type Instruction =
  | string
  | { text: string; link: string; linkLabel?: string };

/*
 * ===================================================================
 *  HOW TO CUSTOMIZE THIS PAGE WITH YOUR OWN CONTENT:
 *
 *  PHOTOS:
 *  - Place your photos in: public/images/
 *  - Name them: arrival.jpg, keys.jpg, interior.jpg, checkout.jpg
 *  - Recommended size: 1200x600 or larger
 *  - If the file is missing, the step shows the title bar without a photo
 *
 *  VIDEOS:
 *  - Set the `videoUrl` for any step below
 *  - Supports YouTube URLs (paste the normal watch URL)
 *  - Or use a direct .mp4 link for self-hosted videos
 *  - Leave videoUrl as "" or null to hide the video section
 *
 *  TEXT:
 *  - Edit the `instructions` array for each step
 *  - Edit the `description` for a paragraph of explanation
 * ===================================================================
 */

const steps = [
  {
    id: "arrival",
    icon: MapPin,
    title: "Cómo Llegar",
    image: "/images/arrival.jpg",
    // Pega una URL de YouTube o un enlace directo .mp4. Deja vacío para ocultar el video.
    videoUrl: "",
    description:
      "Sigue estas indicaciones para encontrar Casa La Selva fácilmente. La casa está ubicada en un hermoso entorno cerca de la playa.",
    instructions: [
      {
        text: "Dirección de la casa: Leandro N Alem 1063.",
        link: "https://www.google.com/maps?geocode=FYbW7_0d05yE_A%3D%3D;FXh2yf0dN0ic_ClZ9yhF-JyclTGcuRQBUOLZKQ%3D%3D&daddr=L.+N.+Alem+1060-1024,+Ostende,+Provincia+de+Buenos+Aires&saddr=-34.6136272,-58.4179661&dirflg=d&ftid=0x959c9cf84528f759:0x29d9e2500114b99c&lucs=,94297699,94275415,94231188,94280568,47071704,94218641,94282134,94286869,100796589&g_ep=CAISEjI2LjA1LjEuODYxMzIyMjEwMBgAILq3CypSLDk0Mjk3Njk5LDk0Mjc1NDE1LDk0MjMxMTg4LDk0MjgwNTY4LDQ3MDcxNzA0LDk0MjE4NjQxLDk0MjgyMTM0LDk0Mjg2ODY5LDEwMDc5NjU4OUICQVI%3D&skid=c992ac17-a3be-480a-9192-8fd9fd0187d2&g_st=ia",
        linkLabel: "Ver en Google Maps",
      },
      "Hay estacionamiento disponible dentro de la propiedad.",
    ],
  },
  {
    id: "payment",
    icon: CreditCard,
    title: "¿Cómo Pago?",
    image: "/images/payment.jpg",
    videoUrl: "",
    description:
      "Solo lee esto si reservaste a través de Booking. Si reservaste por Airbnb el pago es a través de la aplicación.",
    instructions: [
      "El pago es por transferencia únicamente y se puede hacer tanto en dólares como en pesos.",
      "El precio de la reserva es en dólares y si el pago es en pesos se va a tomar el tipo de cambio del día que se efectúa el pago.",
      "Las transferencias se hacen a los siguientes datos:",
      "Pago en pesos: Alias: la.selva25 | CVU: 0000003100002748546033 | Nombre: Santiago Zalazar",
      "Si querés hacer la transferencia en dólares: Banco: Brubank | CBU: 1430001714010947150020 | Alias: san.zalazar.usd | Nº de cuenta: 1401094715002 | Nombre: Santiago Zalazar",
      "El monto a pagar te va a llegar al número de teléfono que pusiste a la hora de hacer la reserva.",
    ],
  },
  {
    id: "keys",
    icon: Key,
    title: "Obtener las Llaves",
    image: "/images/keys.jpg",
    videoUrl: "",
    description:
      "Usamos un sistema de caja de seguridad para que puedas hacer el check-in a cualquier hora sin esperar a nadie.",
    instructions: [
      "Busca la caja de seguridad montada en la pared junto a la puerta principal.",
      "Ingresa el código proporcionado por WhatsApp.",
      "Abre la caja y retira la llave de la casa.",
      "Usa la llave para abrir la puerta principal.",
      "Por favor, devuelve la llave a la caja de seguridad cuando te vayas.",
    ],
  },
  {
    id: "settling",
    icon: Home,
    title: "Instalarte en la Casa",
    image: "",
    videoUrl: "/videos/interior-tour.mp4",
    description:
      "Siéntete como en casa. Aquí tienes todo lo que necesitas saber sobre las comodidades y cómo funcionan las cosas.",
    instructions: [
      "La contraseña de la red Wi-Fi la vas a encontrar en un cartelito apoyado sobre la mesa.",
      "Las sillas de playa las vas a encontrar en el armario del cuarto del fondo junto con la sombrilla.",
      "Para obtener agua caliente seguí las instrucciones del video.",
      "Los toallones para baño de color beige los vas a encontrar en el placard a la puerta del baño de la casa en el segundo piso.",
      "Los toallones de playa los vas a encontrar en un canasto de mimbre en el mismo lugar.",
      "Por favor no usar los toallones de baño para la playa.",
    ],
  },
  {
    id: "checkout",
    icon: LogOut,
    title: "Check-Out",
    image: "/images/checkout.jpg",
    videoUrl: "",
    description:
      "Por favor dejar la casa en las condiciones que la recibiste:",
    instructions: [
      "La hora de check-out es a las 11:00 AM.",
      "Cerrar ventanas y postigones de toda la casa.",
      "Si utilizaron la parrilla, volverla a dejar en el mismo lugar que antes (baño del fondo).",
      "Procurar cerrar la puerta que se maneja con cerradura (puerta que da al jardín) junto con todas las puertas de la casa.",
      "Si utilizaron las sillas de playa, devolverlas en el placard del cuarto del fondo.",
      "Enviar un video guardando las llaves en el mismo lugar que las recibiste.",
    ],
    farewell:
      "Espero que hayan disfrutado, los esperamos de vuelta! No se olviden de dejar una reseña por Booking!",
  },
];

/** Convert a YouTube watch URL into an embed URL */
function getEmbedUrl(url: string): { type: "youtube" | "direct"; src: string } {
  if (!url) return { type: "direct", src: "" };

  // YouTube patterns
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/
  );
  if (ytMatch) {
    return {
      type: "youtube",
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Direct video file
  return { type: "direct", src: url };
}

export function InstructionSteps() {
  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="font-serif text-3xl md:text-4xl text-foreground mb-3">
          Instrucciones para tu Estancia
        </h2>
        <p className="text-muted-foreground font-sans text-lg leading-relaxed max-w-lg mx-auto">
          Sigue estos pasos para disfrutar de una experiencia perfecta en Casa
          La Selva.
        </p>
      </div>

      <div className="space-y-8">
        {steps.map((step, index) => (
          <StepCard key={step.id} step={step} index={index} />
        ))}
      </div>
    </div>
  );
}

function StepCard({
  step,
  index,
}: {
  step: (typeof steps)[number];
  index: number;
}) {
  const Icon = step.icon;
  const [imgError, setImgError] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const video = step.videoUrl ? getEmbedUrl(step.videoUrl) : null;
  const hasVideo = video && video.src;
  const hasImage = step.image && step.image.length > 0;
  const showPhoto = Boolean(hasImage && !imgError);

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {showPhoto ? (
        <div className="relative h-44 sm:h-64">
          <Image
            src={step.image}
            alt={step.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            onError={() => setImgError(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10261c]/80 via-[#10261c]/25 to-[#10261c]/10" />
          <div className="absolute inset-x-4 bottom-4 z-10 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary">
              <span className="font-sans text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Icon className="h-5 w-5 shrink-0 text-primary-foreground" />
              <h3 className="font-serif text-xl leading-tight text-primary-foreground md:text-2xl">
                {step.title}
              </h3>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-primary/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary">
              <span className="font-sans text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Icon className="h-5 w-5 shrink-0 text-primary" />
              <h3 className="font-serif text-xl leading-tight text-foreground md:text-2xl">
                {step.title}
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* Content body */}
      <div className="space-y-5 p-5 sm:p-6">
        {/* Description paragraph */}
        {step.description && (
          <p className="text-muted-foreground font-sans leading-relaxed">
            {step.description}
          </p>
        )}

        {/* Video section */}
        {hasVideo && (
          <div className="space-y-2">
            {!showVideo ? (
              <button
                onClick={() => setShowVideo(true)}
                className="flex items-center gap-2 bg-muted hover:bg-muted/80 px-4 py-3 rounded-lg transition-colors w-full font-sans text-sm text-foreground"
              >
                <Play className="w-5 h-5 text-primary" />
                <span>Ver Video Guía</span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-sm text-muted-foreground">
                    Video Guía
                  </span>
                  <button
                    onClick={() => setShowVideo(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Cerrar video"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-foreground/5">
                  {video.type === "youtube" ? (
                    <iframe
                      src={video.src}
                      title={`${step.title} video guide`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 w-full h-full"
                    />
                  ) : (
                    <video
                      src={video.src}
                      controls
                      className="absolute inset-0 w-full h-full"
                    >
                      <track kind="captions" />
                    </video>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instructions list */}
        <ul className="space-y-3">
          {step.instructions.map((instruction, i) => {
            const isRich = typeof instruction === "object";
            const text = isRich ? instruction.text : instruction;
            const key = `${step.id}-${i}`;

            return (
              <li
                key={key}
                className="flex items-start gap-3 text-foreground"
              >
                <ChevronRight className="w-4 h-4 text-accent mt-1 shrink-0" />
                <div className="min-w-0 font-sans leading-relaxed break-words">
                  <span>{text}</span>
                  {isRich && instruction.link && (
                    <a
                      href={instruction.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 flex min-h-11 w-fit items-center gap-1.5 font-bold text-primary hover:underline"
                    >
                      {instruction.linkLabel || "Ver enlace"}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {"farewell" in step && step.farewell ? (
          <p className="border-t border-border pt-4 font-serif text-lg leading-relaxed text-foreground">
            {step.farewell}
          </p>
        ) : null}
      </div>
    </div>
  );
}
