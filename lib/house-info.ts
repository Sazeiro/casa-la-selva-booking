/**
 * Datos de la casa para la sección «Reservá directo».
 * Fotos: usar las de /public/images (misma carpeta que la guía de llegada).
 * Comodidades y reglas: solo cosas reales y verificables (ver guía de llegada).
 */

export type AmenityIcon =
  | "guests"
  | "bed"
  | "bath"
  | "grill"
  | "pets"
  | "wifi"
  | "parking"
  | "beach";

export const HOUSE_INFO = {
  name: "Casa La Selva",
  place: "Ostende, Buenos Aires",
  address: "Leandro N. Alem 1063, Ostende",
  maxGuests: 6,
  bedrooms: 3,
  bathrooms: 2,
  photos: [
    { src: "/images/hero.jpg", alt: "Frente de Casa La Selva" },
    { src: "/images/keys.jpg", alt: "Portón de entrada de la casa" },
    { src: "/images/checkout.jpg", alt: "La playa de Ostende al atardecer" },
  ],
  amenities: [
    { icon: "guests", label: "Hasta 6 personas" },
    { icon: "bed", label: "3 dormitorios" },
    { icon: "bath", label: "2 baños" },
    { icon: "grill", label: "Parrilla" },
    { icon: "pets", label: "Mascotas OK" },
    { icon: "wifi", label: "Wi-Fi" },
    { icon: "parking", label: "Estacionamiento" },
    { icon: "beach", label: "Sillas y sombrilla" },
  ] satisfies readonly { icon: AmenityIcon; label: string }[],
  /** Los horarios de check-in/out salen de booking-config.ts. */
  rules: [
    "Mascotas sí, avisanos antes.",
    "Parrilla y sillas de playa: dejalas donde estaban.",
    "Al irte, cerrá ventanas y postigones.",
  ],
} as const;
