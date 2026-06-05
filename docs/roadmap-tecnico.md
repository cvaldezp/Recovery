# Roadmap Técnico — AppRecovery_Modern (USFQ)

> **Propósito:** definir las próximas fases del proyecto a partir del estado real documentado.
> **Fecha:** 2026-06-05 · **Entorno actual:** solo DEVL (`api-account-devl.usfq.edu.ec`) · **Sin publicación productiva.**
> **Fuentes:** [`arquitectura-actual.md`](arquitectura-actual.md) · [`estado-del-proyecto.md`](estado-del-proyecto.md) · [`trazabilidad-tecnica-frontend.md`](trazabilidad-tecnica-frontend.md) · [`qa-consolidado.md`](qa-consolidado.md)

---

## Cómo leer este roadmap

**Criterio del proyecto (vigente).** Mientras AppRecovery_Modern permanezca en desarrollo (solo DEVL), aplica el criterio de `estado-del-proyecto.md` y los ADR-001/002/003:

- **Fases 1 y 2 son accionables ahora** — correcciones rápidas y mejoras funcionales que no alteran la arquitectura.
- **Fases 3 y 4 son de planificación, NO de implementación.** Los riesgos P0 de seguridad (OTP en cliente, `client_secret` en bundle) están **aceptados temporalmente como deuda** para DEVL. **No se corrigen hasta que se planifique formalmente la publicación productiva.** Este documento los deja preparados, priorizados y dimensionados; su ejecución requiere autorización explícita y reevaluación de ADR-003.

**Convenciones de cada tarea:**

| Campo | Valores |
|---|---|
| **Prioridad** | P0 (crítico) · P1 (alto) · P2 (medio) · P3 (bajo) |
| **Esfuerzo** | S (≤ 0.5 día) · M (0.5–2 días) · L (> 2 días o multi-componente) |
| **Riesgo** | Probabilidad de romper algo en marcha al ejecutar la tarea |
| **Dependencias** | Qué debe existir/decidirse antes |

**Estado de partida (QA 2026-05-31):** todos los flujos núcleo aprobados en DEVL. App **estable para DEVL, no apta para producción** sin endurecimiento.

---

## Resumen por fase

| Fase | Objetivo | Acción | Bloquea producción |
|---|---|---|---|
| **FASE 1** | Correcciones rápidas (warnings React + higiene) | Implementar ahora | No |
| **FASE 2** | Mejoras funcionales | Implementar ahora | No (pero degradan UX) |
| **FASE 3** | Hardening de seguridad | **Solo planificar** — requiere autorización | **Sí (P0)** |
| **FASE 4** | Preparación para producción | **Solo planificar** — requiere autorización | **Sí** |

---

## FASE 1 — Correcciones rápidas (warnings React e higiene)

Cambios cosméticos / de mantenibilidad. No tocan flujo funcional ni arquitectura. Bajo riesgo, alta relación valor/esfuerzo.

| # | Tarea | Prioridad | Esfuerzo | Riesgo | Dependencias |
|---|---|---|---|---|---|
| 1.1 | **Capturar el texto literal de los warnings de React** (prop + componente exactos) antes de tocar nada. QA §6.2 exige no corregir a ciegas. | P3 | S | Ninguno (solo observación) | Reproducir flujos 3 y 4 en DEVL con DevTools |
| 1.2 | **Corregir warnings de props no válidas reenviadas al DOM** — patrón `<TextField {...input} .../>` esparciendo props de final-form/MUI. Foco en `NewPasswordForm.jsx:70-104` (`inputProps`), revisar `IdentifyForm.jsx` y `OTPVerificationForm.jsx:165-194`. | P3 | M | Bajo — riesgo de alterar binding de inputs si se filtra mal una prop usada | 1.1 (texto exacto) |
| 1.3 | **Eliminar código muerto en `routes/index.jsx`** — `navigate` y `token` declarados sin uso + comentario de un `useEffect` inexistente (trazabilidad §11.6). | P3 | S | Ninguno | — |
| 1.4 | **Eliminar tema duplicado en el container** — `containers/index.jsx:146-210` crea un `theme` con `useMemo(createTheme())` que el JSX nunca envuelve; imports `ThemeProvider/createTheme/CssBaseline` son código muerto (trazabilidad §11.11). El tema efectivo es el de `App.jsx:26`. | P3 | S | Bajo — verificar que `OTPVerificationForm` siga importando `theme` desde `styles/theme` | — |
| 1.5 | **Limpiar `ErrorPage.jsx`** — clases Bootstrap sin efecto (`display-1`, `fw-bold`) e import `IoHome` sin uso; migrar a MUI o quitar (trazabilidad §11.13). | P3 | S | Ninguno | — |
| 1.6 | **Corregir nombre engañoso `getRefreshToken`** — es Client Credentials, no refresh token (`App.jsx:6`, trazabilidad §11.7). Renombrar import a `getClientCredentials` para mantenibilidad. | P3 | S | Bajo — rename mecánico, validar que no rompa imports | — |

**Salida de fase:** consola limpia de warnings, código muerto removido. Sugerido cerrar con tag `v1.0.5-cleanup-warnings`.

---

## FASE 2 — Mejoras funcionales

Defectos y discrepancias funcionales confirmadas que degradan UX o comportamiento esperado. No alteran arquitectura.

| # | Tarea | Prioridad | Esfuerzo | Riesgo | Dependencias |
|---|---|---|---|---|---|
| 2.1 | **Cerrar el diagnóstico del deep-link `?rid=`.** La causa primaria (descarte de query string en el redirect raíz) **ya fue corregida** en commit `e1ab328` / tag `v1.0.4-rid-deeplink-fix`. Falta **verificar en runtime** que el deep-link de correo restaura `recovery-otp` end-to-end y descartar las causas secundarias (ver 2.2 y 2.3). | P1 | S | Ninguno (verificación) | Commit `e1ab328` desplegado en DEVL; URL real del correo (`/?rid=` vs `/home?rid=`) |
| 2.2 | **Feedback visual ante fallo de `getRecoveryInfo`.** Hoy si falla solo se loguea en consola y el usuario queda en `identify` sin aviso (`containers/index.jsx:90-95`, trazabilidad §11.10, QA TR-03). Agregar `showAlert(...)` con mensaje y/o estado de error. | P1 | S | Bajo | — |
| 2.3 | **Mitigar race de token vs. primera llamada API** — los `useEffect` de `Home` (hijo) corren antes que el de `App` (padre), por lo que `getRecoveryInfo` puede dispararse antes de tener `ACCESS_TOKEN` → posible `401`/`Bearer undefined` (trazabilidad §11.3/§11.4, QA P1 Sospechado). Garantizar token listo antes de la primera llamada (await/guard) o reintento. | P1 | M | **Medio** — toca orden de inicialización (`App.jsx` + `containers/index.jsx`); requiere QA de regresión del arranque | 2.1 (confirmar si el race se materializa en runtime) |
| 2.4 | **Endurecer `ACCESS_TOKEN` ante fallo de token.** `App.jsx:13-14` guarda el string `"undefined"` si `getRefreshToken()` falla → interceptor envía `Authorization: Bearer undefined`. Validar `auth?.access_token` antes de persistir; no guardar si es falsy. | P1 | S | Bajo | Relacionada con 2.3 |
| 2.5 | **Corregir discrepancia `documentTypes` vs `documentTypeSettings`.** `appConfig.js:2` expone `documentTypes` pero `IdentifyForm.jsx:144-146` lee `documentTypeSettings` → las flags `VITE_ENABLE_BANNER/CEDULA/PASAPORTE` **no surten efecto** (trazabilidad §11.8, QA P2 Confirmado). Alinear la clave. | P2 | S | **Medio** — al activarse las flags, el dropdown cambia según `.env`; validar valores en DEVL para no ocultar tipos en uso | Revisar valores `VITE_ENABLE_*` actuales en DEVL |
| 2.6 | **Alinear validación de contraseña con el requisito visual.** `NewPasswordForm.jsx` muestra "Un carácter especial" como requisito pero `validate` no lo exige (trazabilidad §11.9, QA P2). Decidir: agregar la regla a `validate` **o** quitar el ítem visual. | P2 | S | Bajo — si se agrega la regla, validar que coincida con la política de AD corporativa | Confirmar política de complejidad de AD con infra |
| 2.7 | **Resolver `config.ui.portalUrl` inexistente.** `containers/index.jsx:656` lee `config?.ui?.portalUrl`, que no existe en `appConfig` → siempre cae al fallback SharePoint (trazabilidad §11.8). Agregar la clave a `appConfig`/`VITE_UI_*` o documentar el fallback como intencional. | P2 | S | Bajo | — |
| 2.8 | **Completar o retirar formalmente `getByPasaporte` (stub).** Hoy devuelve siempre `{ isSuccessful:false, result:[] }` → "Pasaporte" en recordar cuenta siempre falla (trazabilidad §11.1, QA P3). Decidir: implementar contra endpoint real `GetADAccountByPasaporte` o deshabilitar el tipo vía flag (depende de 2.5). | P2 | M | Bajo — depende de disponibilidad del endpoint corporativo | Confirmar si existe `GetADAccountByPasaporte` en la Account API; 2.5 |
| 2.9 | **Extraer lógica duplicada de OTP** — `handleIdentifySubmit` (rama cambiar) y `handleResendOTP` repiten generar OTP → `createRecoveryRequest` → `sendMail` (trazabilidad §11.5). Refactor a `requestOtp(account)`. **Nota:** este refactor toca el punto donde se genera el OTP en cliente; coordinar con la decisión de Fase 3 (3.1) para no refactorizar dos veces. | P3 | M | Bajo (funcional) — pero ver dependencia con 3.1 | Decisión sobre 3.1 (OTP server-side) para evitar retrabajo |

**Salida de fase:** deep-link RID verificado end-to-end, race/`Bearer undefined` mitigados, feature flags y validaciones alineadas. Sugerido tag `v1.1.x-funcional`.

---

## FASE 3 — Hardening de seguridad

> ⚠️ **NO IMPLEMENTAR EN EL ALCANCE ACTUAL.** Estos puntos están **aceptados como deuda técnica para DEVL** (`estado-del-proyecto.md` §9, ADR-003). Su ejecución requiere **autorización explícita** y la decisión formal de planificar publicación productiva. Aquí se dejan dimensionados.
>
> Varias tareas **modifican o eliminan la arquitectura frontend-only** (ADR-003) y requieren introducir un backend/proxy (BFF). Eso **reabre ADR-003** y debe pasar por `/architecture` antes de ejecutarse.

| # | Tarea | Prioridad | Esfuerzo | Riesgo | Dependencias |
|---|---|---|---|---|---|
| 3.1 | **Mover la generación del OTP al servidor (CSPRNG server-side).** Raíz del riesgo P0 #1: hoy el frontend genera el OTP (`containers/index.jsx:319,397`) y lo envía a `CreateRecoveryRequest`, por lo que quien controla el navegador lo conoce sin acceder al correo → anula el factor de posesión. Requiere que la API corporativa genere y retenga el OTP, y que el cliente nunca lo reciba. Es justamente lo que aportaba el `AppRecovery.Api` retirado (ADR-002). | **P0** | **L** | **Alto** — cambia el contrato con la Account API corporativa y el flujo de `recovery-otp`; coordinación con el equipo de la API USFQ | Decisión de productivo; **cambio en la API corporativa** (fuera del frontend); reevaluar ADR-002/003; `/architecture` + `/security-check` |
| 3.2 | **Ocultar `VITE_API_TOKEN_CLIENT_SECRET` y `VITE_MAIL_CLIENT_SECRET`** (riesgo P0 #2/#3) — hoy bakeados en el bundle JS (`auth.jsx:8`, `mailService.js:11`), visibles en `dist/*.js`. Introducir backend/proxy (BFF) o gestor de secretos (Azure Key Vault) que custodie los secretos y haga las llamadas OAuth server-side. | **P0** | **L** | **Alto** — introduce un nuevo componente de infraestructura; **reabre ADR-003** (frontend-only) | Decisión de productivo; ADR nuevo que supersede ADR-003; infra (Key Vault / host del proxy); `/architecture` |
| 3.3 | **Registrar la IP real del usuario** en los payloads de recovery — hoy `Ip:"127.0.0.1"` hardcodeada (`containers/index.jsx:323,401`, deuda #5). Solo obtenible de forma fiable server-side (otra razón para 3.2). | P2 | S | Bajo (técnico) — pero depende de existir un backend/proxy que vea la IP real (3.2) | 3.2 (backend/proxy que capture la IP); o cabecera confiable vía HAProxy |
| 3.4 | **Auditoría de seguridad completa (OWASP)** antes de exponer a usuarios reales — ejecutar `/security-check` y revisión externa sobre la arquitectura ya endurecida (post 3.1/3.2). | P0 | L | N/A (es auditoría) | 3.1, 3.2, 3.3 completas |

**Salida de fase:** OTP fuera del alcance del cliente, secretos fuera del bundle, IP real registrada, auditoría OWASP pasada. **Sin esto, no hay producción.**

---

## FASE 4 — Preparación para producción

> ⚠️ **NO IMPLEMENTAR EN EL ALCANCE ACTUAL.** Depende de que se decida formalmente publicar a producción y de cerrar la Fase 3 (los P0 bloquean producción). Aquí se deja el checklist operativo dimensionado.

| # | Tarea | Prioridad | Esfuerzo | Riesgo | Dependencias |
|---|---|---|---|---|---|
| 4.1 | **Crear `.env.production`** apuntando a la Account API productiva (`api-account.usfq.edu.ec`). Hoy no existe → el build usaría la API DEVL (deuda #4, arquitectura §Deuda). Partir de `.env.production.example`. | P1 | S | **Alto si se omite** — un build productivo contra DEVL es un incidente; **no commitear** el `.env.production` real | Valores reales de infra (URLs, client ids/secrets prod); coordinación con Fase 3.2 (los secrets podrían ya no vivir en `VITE_*`) |
| 4.2 | **Definir la URL/DNS productiva** y su configuración en IIS + HAProxy (hoy `Producción: Pendiente de definir`, arquitectura §Dónde está publicado). | P1 | M | Medio — configuración de infra | Decisión de infra; `/deployment-review production` |
| 4.3 | **Validar `web.config` (rewrite SPA) y build productivo** — `npm run build` + smoke test del routing SPA en IIS (incluido el deep-link `?rid=` ya corregido). | P1 | M | Medio — un rewrite mal configurado rompe el routing y el deep-link | 4.1, 4.2; correr `/deployment-review production` |
| 4.4 | **Ejecutar `/flow-test` completo (11 escenarios) contra el entorno productivo candidato** antes del go-live, incluyendo regresión de Fases 1 y 2. | P1 | M | Bajo (es validación) | Fase 3 cerrada; 4.1–4.3 |
| 4.5 | **Revisión de arquitectura y gestión de secretos de extremo a extremo** (`estado-del-proyecto.md` §10 paso 5) — confirmar que ADR-003 fue formalmente superado y que no quedan secretos en cliente. | P0 | M | N/A (revisión) | Fase 3 completa; `/architecture` |
| 4.6 | **Plan de rollback y monitoreo** post-deploy (logs IIS, errores de la cadena OAuth→Account→Mail). | P2 | M | Bajo | 4.2, 4.3 |

**Salida de fase:** entorno productivo configurado, validado end-to-end, con rollback definido y arquitectura de secretos cerrada.

---

## Dependencias entre fases (vista global)

```
FASE 1 (cleanup)        ── independiente, ejecutable ya
FASE 2 (funcional)      ── independiente de F1; 2.9 depende de decisión de 3.1
        │
        └─ 2.1 deep-link: causa primaria ya resuelta (commit e1ab328), falta verificar runtime

FASE 3 (hardening)      ── requiere DECISIÓN de productivo + autorización explícita
   3.1 OTP server-side  ── cambia API corporativa; reabre ADR-002/003
   3.2 ocultar secrets  ── introduce backend/proxy; reabre ADR-003
   3.3 IP real          ── depende de 3.2
   3.4 auditoría OWASP   ── depende de 3.1+3.2+3.3
        │
        ▼
FASE 4 (producción)     ── BLOQUEADA por Fase 3 (P0)
   4.1 .env.production   ── coordinar con 3.2 (¿siguen los secrets en VITE_*?)
   4.x deploy/validación ── tras cerrar F3
```

**Regla de oro del proyecto:** Fases 1 y 2 avanzan ahora; **Fases 3 y 4 solo se documentan** hasta que exista la decisión formal de publicar a producción. Ningún P0 de seguridad debe pasar a producción sin resolverse.

---

## Próximo paso recomendado

1. Ejecutar **Fase 1** (cleanup de warnings) — bajo riesgo, cierra los P3 abiertos del QA.
2. **Verificar en DEVL** la corrección del deep-link RID (`e1ab328`) end-to-end (tarea 2.1) y, según resultado, decidir 2.2/2.3.
3. Mantener Fases 3 y 4 como **backlog de endurecimiento**, a activar solo cuando se planifique la publicación productiva (con `/architecture` y `/security-check` de por medio).
