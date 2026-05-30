# ADR-002 — Eliminar AppRecovery.Api de la arquitectura activa

- **Estado:** Aceptado
- **Fecha:** 2026-05-30
- **Relacionados:** [ADR-001](ADR-001-apis-corporativas-usfq.md), [ADR-003](ADR-003-frontend-only.md), [`docs/decision-eliminar-apprecovery-api.md`](../decision-eliminar-apprecovery-api.md) (detalle operativo y restauración), [`docs/arquitectura-actual.md`](../arquitectura-actual.md) (DEC-002)

---

## Contexto

La reescritura AppRecovery_Modern nació con dos proyectos:

- **AppRecovery.Web** — frontend React + Vite, publicado en `https://app-recovery-devl.usfq.edu.ec/`.
- **AppRecovery.Api** — backend ASP.NET Core 10 Web API, ejecutado solo localmente en `https://localhost:7109`, **nunca conectado al frontend ni desplegado**.

`AppRecovery.Api` se construyó en paralelo como un backend alternativo (Flujo B) que implementaba el mismo flujo de forma más segura: OTP con `RandomNumberGenerator`, `client_secret` usado solo server-side, IP real del usuario y cooldown de reenvío. Sin embargo, todos sus endpoints (`RecoveryController.cs`) **duplicaban lógica que la API corporativa USFQ ya implementa** (confirmado en sesión de análisis del 2026-05-30; ver tabla de equivalencias en el documento de detalle).

---

## Decisión

**Se elimina AppRecovery.Api del working tree.** AppRecovery.Web queda como único proyecto activo del repositorio, consumiendo las APIs corporativas según [ADR-001](ADR-001-apis-corporativas-usfq.md).

El código se conserva como respaldo recuperable en:

- ZIP local: `C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip`
- Commit git `1e14343` — tag `baseline-pre-react-migration`

El procedimiento de restauración está documentado en [`docs/decision-eliminar-apprecovery-api.md`](../decision-eliminar-apprecovery-api.md).

---

## Consecuencias positivas

- **Elimina duplicación de lógica:** desaparece el riesgo de que dos implementaciones del mismo flujo diverjan con el tiempo.
- **Reduce deuda operativa:** ya no hay que publicar, monitorear ni actualizar un servicio IIS .NET 10 adicional, ni mantener su tabla SQL local (`spRecovery_*`).
- **Claridad arquitectónica:** un único backend conceptual (las APIs corporativas) facilita onboarding y debugging.
- **Sin pérdida irreversible:** el código está preservado en dos lugares independientes y puede restaurarse en cualquier momento.

## Consecuencias negativas

- **Se retiran mejoras de seguridad ya implementadas** que el Flujo B aportaba y el Flujo A no tiene: OTP con `RandomNumberGenerator`, IP real del usuario (el frontend hardcodea `"127.0.0.1"`), cooldown de reenvío y límite de intentos server-side.
- **Esas mejoras deberán reimplementarse** en el futuro (en la API corporativa o en una capa de integración) si se requieren para producción.
- **Persisten los riesgos de seguridad del Flujo A**, que el backend habría mitigado (ver Riesgos).

---

## Riesgos aceptados temporalmente

Mientras el proyecto permanezca en entorno DEVL:

- **OTP generado en el cliente con `Math.random()`** (no criptográfico). Mitigado parcialmente porque la validación definitiva ocurre server-side en `VerifyRecoveryCode`.
- **`client_secret` OAuth expuesto en el bundle JS** (`VITE_API_TOKEN_CLIENT_SECRET`, `VITE_MAIL_CLIENT_SECRET`) — el backend eliminado los habría mantenido server-side.
- **IP hardcodeada `"127.0.0.1"`** en los payloads de recovery — solo afecta trazabilidad en la API corporativa.

Estos puntos están registrados como deuda técnica en [`docs/arquitectura-actual.md`](../arquitectura-actual.md) y no se corrigen en el alcance actual.

---

## Condiciones para reevaluar la decisión

Restaurar o reconsiderar AppRecovery.Api si ocurre alguna de las siguientes:

1. Se planifica **publicación productiva** y se decide ocultar los `client_secret` detrás de un backend propio en lugar de resolverlo a nivel de credenciales OAuth.
2. La API corporativa USFQ **deja de cubrir** algún endpoint del flujo y se requiere lógica propia de respaldo.
3. Se necesita **OTP criptográfico, IP real, cooldown o límite de intentos** controlados por el proyecto y la API corporativa no los provee.
4. Auditoría de seguridad previa a producción determina que el modelo frontend-only es inaceptable (ver [ADR-003](ADR-003-frontend-only.md)).

> Restauración: ver sección "Cómo restaurar AppRecovery.Api si se necesita" en [`docs/decision-eliminar-apprecovery-api.md`](../decision-eliminar-apprecovery-api.md).
