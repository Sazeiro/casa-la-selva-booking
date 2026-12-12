import React from "react"
import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Lato } from 'next/font/google'

import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
})
const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-lato',
})

export const metadata: Metadata = {
  title: 'Casa La Selva | Instrucciones para Huéspedes',
  description:
    'Bienvenidos a Casa La Selva en Ostende. Si ya reservaste, encontrá el pago, la llegada y las instrucciones. Si todavía no, reservá directo (con descuento) o por Booking.com / Airbnb.',
}

export const viewport: Viewport = {
  themeColor: '#3a6b4a',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`${playfair.variable} ${lato.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
