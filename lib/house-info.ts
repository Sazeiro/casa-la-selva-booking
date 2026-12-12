/**
 * Datos de la casa para la sección «Reservá directo».
 * Fotos: usar las de /public/images (misma carpeta que la guía de llegada).
 */

export const HOUSE_INFO = {
  name: "Casa La Selva",
  place: "Ostende, Buenos Aires, Argentina",
  address: "Leandro N. Alem 1063, Ostende",
  maxGuests: 6,
  bedrooms: 3,
  bathrooms: 2,
  tagline: "Tu refugio en la playa, a pasos de la arena.",
  photos: [
    {
      src: "/images/hero.jpg",
      alt: "Exterior de Casa La Selva en Ostende",
    },
    {
      src: "/images/arrival.jpg",
      alt: "Acceso y entorno de la casa",
    },
    {
      src: "/images/keys.jpg",
      alt: "Detalle de la casa",
    },
    {
      src: "/images/checkout.jpg",
      alt: "Ambiente de Casa La Selva",
    },
  ],
  amenities: [
    "Hasta 6 personas",
    "3 dormitorios",
    "2 baños",
    "Parrilla",
    "Acepta mascotas",
    "Wi-Fi",
    "Estacionamiento en la propiedad",
    "Sillas y sombrilla de playa",
  ],
  rules: [
    "Check-in desde las 15:00 · check-out hasta las 11:00.",
    "Máximo 6 huéspedes.",
    "Se aceptan mascotas: avisanos en el pedido.",
    "Cuidá la casa como si fuera tuya: cerrá ventanas y postigones al salir.",
    "Si usás la parrilla o las sillas de playa, devolvélas a su lugar.",
    "La reserva directa se confirma por WhatsApp; el pago es por transferencia bancaria (sin cobro online en esta página).",
  ],
} as const;
