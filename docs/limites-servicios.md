# Límites reales de los servicios gratuitos

Verificados el 2026-12-19 en las páginas oficiales. Se revisan antes de cada etapa porque cambian.

| Servicio | Plan | Límite | Qué pasa al superarlo | Fuente |
|---|---|---|---|---|
| Supabase | Free | Base de 500 MB; 500.000 invocaciones de Edge Functions por mes; 50.000 usuarios activos por mes; 5 GB de transferencia; 2 proyectos activos; pausa tras 1 semana sin actividad; sin backups | Requiere pasar a Pro (USD 25/mes): **se aprueba antes** | [supabase.com/pricing](https://supabase.com/pricing) |
| Supabase Auth, correo por defecto | Todos | 2 correos por hora, solo a miembros del equipo | Para usuarios reales hace falta SMTP propio | [docs SMTP](https://supabase.com/docs/guides/auth/auth-smtp) |
| Resend | Free | 3.000 correos por mes, 100 por día | — | [resend.com/pricing](https://resend.com/pricing) |
| Cloudflare Pages | Free | 500 builds por mes; 20.000 archivos por sitio | — | [límites](https://developers.cloudflare.com/pages/platform/limits) |
| Cloudflare R2 | Free | 10 GB-mes; 1 millón de operaciones A y 10 millones de B por mes; salida gratis | Cobro por uso | [R2 pricing](https://developers.cloudflare.com/r2/pricing) |
| PostHog | Free | 1 millón de eventos por mes; 1.500 respuestas de encuesta; retención de 1 año; sin tarjeta | Deja de registrar o pide plan pago | [posthog.com/pricing](https://posthog.com/pricing) |

## Estimaciones propias (no son límites)

- **Invocaciones por jugador y día:** ~70 (adivinando; se mide en E6). Con eso, 500.000/mes alcanzan para unos 230 jugadores diarios. **No es un límite confirmado**: depende del diseño de la API, que se puede ajustar (por ejemplo, agrupar acciones) para usar menos invocaciones.
- **Tamaño de la base:** mucho menos de 500 MB durante la beta (probable).

## Costos que no son de infraestructura (para más adelante)

- Google Play: USD 25, pago único ([Google](https://support.google.com/googleplay/android-developer/answer/6112435)).
- Apple Developer Program: USD 99 por año.
- Dominio propio: no es obligatorio. Solo haría falta para mandar correos desde una dirección propia.
