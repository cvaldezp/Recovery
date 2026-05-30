# ADR-003 — Mantener AppRecovery.Web como aplicación React estática (frontend-only)

- **Estado:** Aceptado
- **Fecha:** 2026-05-30
- **Relacionados:** [ADR-001](ADR-001-apis-corporativas-usfq.md), [ADR-002](ADR-002-eliminar-apprecovery-api.md), [`docs/arquitectura-actual.md`](../arquitectura-actual.md) (DEC-003)

---

## Contexto

Tras adoptar las APIs corporativas como fuente de verdad ([ADR-001](ADR-001-apis-corporativas-usfq.md)) y eliminar el backend duplicado ([ADR-002](ADR-002-eliminar-apprecovery-api.md)), el repositorio queda con un único proyecto: **AppRecovery.Web**, una SPA React + Vite servida como archivos estáticos (`dist/`) en IIS detrás de HAProxy.

El proyecto está en desarrollo activo, publicado solo en entorno DEVL (`https://app-recovery-devl.usfq.edu.ec`). **No existe todavía una publicación productiva.** Persiste un problema de seguridad conocido: los `client_secret` OAuth quedan expuestos en el bundle JS porque no hay una capa server-side que los oculte. La solución teórica sería introducir un backend/proxy (BFF), pero eso reintroduce la complejidad operativa que [ADR-002](ADR-002-eliminar-apprecovery-api.md) acaba de eliminar.

---

## Decisión

**AppRecovery.Web se mantiene como aplicación React estática sin proxy ni backend propio, por ahora.** No se crea ningún backend, BFF ni microservicio nuevo dentro del alcance actual.

El criterio mientras el proyecto esté en desarrollo es: priorizar funcionalidad, mantenibilidad y documentación; corregir riesgos de seguridad que no alteren la arquitectura; no introducir complejidad arquitectónica prematura; y documentar la deuda técnica en lugar de resolverla anticipadamente.

---

## Consecuencias positivas

- **Despliegue trivial:** publicar `dist/` en IIS; el `web.config` ya gestiona el rewrite SPA. Sin runtime de servidor que mantener.
- **Sin deuda operativa de backend:** no hay servicio adicional que monitorear, actualizar ni asegurar.
- **Foco en completar el flujo funcional** sin desviarse a infraestructura prematura.
- **Coherencia con [ADR-002](ADR-002-eliminar-apprecovery-api.md):** no se reintroduce la complejidad que se decidió eliminar.

## Consecuencias negativas

- **`client_secret` expuesto en el cliente:** sin capa server-side, `VITE_API_TOKEN_CLIENT_SECRET` y `VITE_MAIL_CLIENT_SECRET` permanecen visibles en el bundle JS.
- **Lógica sensible en el navegador:** generación de OTP y orquestación del flujo ocurren del lado cliente.
- **Techo de seguridad:** algunas mitigaciones (ocultar secretos, rate-limiting propio, IP real) son imposibles sin un componente server-side.

---

## Riesgos aceptados temporalmente

Mientras el proyecto permanezca en entorno DEVL y sin publicación productiva, se aceptan como deuda técnica conocida (registrada en [`docs/arquitectura-actual.md`](../arquitectura-actual.md)):

- `VITE_API_TOKEN_CLIENT_SECRET` y `VITE_MAIL_CLIENT_SECRET` expuestos en el bundle JS.
- Ausencia de Azure Key Vault o gestor de secretos equivalente.
- Ausencia de backend/proxy para ocultar credenciales.
- OTP generado con `Math.random()` en el cliente (validación definitiva es server-side).

**Estos puntos no se corrigen hasta que se planifique la publicación productiva.**

---

## Condiciones para reevaluar la decisión

Reevaluar el modelo frontend-only —y considerar introducir un backend/proxy (BFF), Azure Key Vault o equivalente— si ocurre alguna de las siguientes:

1. Se **planifica la publicación productiva** del sistema → ejecutar la fase de endurecimiento: revisar arquitectura, gestión de secretos, evaluar Key Vault y backend/proxy, y realizar auditoría de seguridad completa.
2. Una **auditoría de seguridad** determina que la exposición del `client_secret` es inaceptable para el caso de uso.
3. USFQ exige **rate-limiting, IP real del usuario o controles server-side** que no pueden implementarse en el cliente.
4. La API corporativa o el Identity Server **dejan de permitir** el flujo de Client Credentials desde un origen público.

> Cuando se cumpla cualquiera de estas condiciones, esta decisión deja de ser válida y debe redactarse un nuevo ADR que la reemplace.
