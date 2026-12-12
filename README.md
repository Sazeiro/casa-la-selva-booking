# Casa La Selva — página de reservas

Sitio en Next.js (hecho originalmente con v0) desplegado en Vercel.

Incluye la **guía de llegada** («Ya reservé») y **Reservá directo** (calendario, cotizador y pedido por WhatsApp).

## Correr en tu compu

```bash
pnpm install
pnpm dev
```

Abrí http://localhost:3000.

Opcional: copiá `.env.example` a `.env.local` y pegá las URLs iCal (solo server-side):

```bash
cp .env.example .env.local
# ICAL_AIRBNB_URL=...
# ICAL_BOOKING_URL=...
```

Sin esas variables el calendario sigue usable y avisa que el sync externo no está conectado.

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Variables en Vercel

En el proyecto → **Settings → Environment Variables**, cargá (Production / Preview / Development):

| Nombre | Secreta | Notas |
|--------|---------|--------|
| `ICAL_AIRBNB_URL` | sí | URL de export iCal del anuncio de Airbnb |
| `ICAL_BOOKING_URL` | sí | URL `.ics` de export de Booking |

**Nunca** uses `NEXT_PUBLIC_*` para estas URLs: traen tokens y no deben llegar al cliente.

## Cómo trabajamos

1. `git pull` antes de empezar.
2. Hacé tus cambios en una rama: `git checkout -b mi-cambio`.
3. `git add . && git commit -m "qué cambié"` y `git push -u origin mi-cambio`.
4. Vercel arma una **preview** de cada rama/PR. Cuando está bien, se mergea a `main` y se publica en producción.
