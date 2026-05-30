# Estado del Proyecto — AppRecovery_Modern (USFQ)

> **Resumen ejecutivo.** Pensado para que un desarrollador nuevo entienda el proyecto en menos de 15 minutos.
> **Fecha:** 2026-05-30 · **Entorno:** solo DEVL · **Estado:** en desarrollo activo, sin publicación productiva.
> Documentos de referencia: [`arquitectura-actual.md`](arquitectura-actual.md) (fuente de verdad técnica) · [`decisions/`](decisions/) (ADRs).

---

## 1. Objetivo del proyecto

Portal de autoservicio institucional de la **Universidad San Francisco de Quito (USFQ)** que permite a estudiantes y personal:

1. **Recordar** su cuenta institucional, buscándola por Código Banner, Cédula o Pasaporte. El sistema envía un correo al email personal con las cuentas asociadas.
2. **Cambiar** su contraseña de Active Directory mediante verificación **OTP** (código de 6 dígitos enviado al correo personal).

Es la **reescritura moderna** (React) del proyecto original `AppRecovery` (ASP.NET Core MVC).

---

## 2. Arquitectura actual

Aplicación **frontend-only**: una SPA React + Vite servida como **archivos estáticos** (`dist/`) en IIS detrás de HAProxy. **No hay backend propio.** El frontend consume directamente tres servicios corporativos USFQ.

```
Navegador (SPA React)
      │
      ├──► OAuth Identity Server  (Bearer token)
      ├──► ActiveDirectory / Account API  (lógica de recovery)
      └──► Mail Service  (envío de correos OTP / recordatorio)
```

Toda la lógica de negocio (generación/almacenamiento/expiración/validación de OTP, cambio en AD) vive en las **APIs corporativas**, no en el proyecto.

---

## 3. Componentes activos

| Proyecto | Rol |
|---|---|
| **AppRecovery.Web** | Único proyecto activo. SPA React 19 + Vite 7 + MUI 9. |

**Estructura interna (`AppRecovery.Web/src/`):**

| Carpeta / archivo | Responsabilidad |
|---|---|
| `containers/index.jsx` | **State machine** del flujo completo. Toda la lógica de orquestación. |
| `components/` | `IdentifyForm`, `OTPVerificationForm`, `NewPasswordForm`, `SuccessView`, `ErrorPage`, `PopUpAlert`. |
| `services/apiService.jsx` | Llamadas a la Account API (Bearer interceptor). |
| `services/auth.jsx` | Obtención del token OAuth (Client Credentials). |
| `services/mailService.js` | Envío de correos vía Mail Service USFQ. |
| `config/appConfig.js` | Lee variables `VITE_*` y exporta configuración tipada. |
| `config/emailTemplates.js` | Plantillas HTML de correos. |
| `routes/index.jsx` | Routing SPA (`/` → `/home`). |
| `styles/theme.jsx` | Tema MUI. |

**Stack:** React 19, Vite 7, MUI 9, React Final Form, Axios, axios-oauth-client, React Router 7, SweetAlert2.

---

## 4. Componentes retirados

| Componente | Estado | Detalle |
|---|---|---|
| **AppRecovery.Api** (ASP.NET Core 10 Web API) | 🗂 Eliminado del working tree | Backend alternativo (Flujo B) que nunca se conectó al frontend ni se desplegó. Sus endpoints duplicaban lógica que la Account API corporativa ya implementa. |

**Respaldos recuperables:**
- ZIP: `C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip`
- Git: commit `1e14343` — tag `baseline-pre-react-migration`

Procedimiento de restauración: [`decision-eliminar-apprecovery-api.md`](decision-eliminar-apprecovery-api.md). Decisión formal: [ADR-002](decisions/ADR-002-eliminar-apprecovery-api.md).

---

## 5. Flujo de recuperación de cuenta

State machine en `containers/index.jsx`; la variable `step` controla el paso activo.

```
"identify"  (inicio)
  ├── tipoOperacion = "recordar"
  │     → GetADAccountByCodBanner / GetADAccountByCedulaIdentidad
  │     → mailService.sendMail (recordatorio)
  │     → step "success"
  │
  └── tipoOperacion = "cambiar"
        → GetADAccountByCorreo
        → CreateRecoveryRequest  (registra el OTP)
        → mailService.sendMail (código OTP)
        → step "recovery-otp"
              → VerifyRecoveryCode
              → step "recovery-newpass"
                    → ChangePassword
                    → step "final-success"
```

**Persistencia de sesión:**
- `sessionStorage.ACCESS_TOKEN` — token OAuth.
- `localStorage.recovery_session` — recoveryId + maskedEmail + expiry.
- URL `?rid=[recoveryId]` — enlace directo enviado por correo (restaura vía `GetRecoveryInfo`).

---

## 6. APIs corporativas utilizadas

Todas externas a USFQ; el frontend las llama directamente.

### Account API (ActiveDirectory) — `VITE_API_GENERAL_ROOT`
DEVL: `https://api-account-devl.usfq.edu.ec/api/` · PROD: `https://api-account.usfq.edu.ec/api/`

| Endpoint | Método | Uso |
|---|---|---|
| `ActiveDirectory/GetADAccountByCodBanner` | GET | Buscar por Banner |
| `ActiveDirectory/GetADAccountByCedulaIdentidad` | GET | Buscar por Cédula |
| `ActiveDirectory/GetADAccountByCorreo` | GET | Buscar por correo |
| `ActiveDirectory/GetRecoveryInfo` | GET | Restaurar sesión `?rid=` |
| `ActiveDirectory/CreateRecoveryRequest` | POST | Registrar solicitud OTP |
| `ActiveDirectory/VerifyRecoveryCode` | POST | Verificar OTP |
| `ActiveDirectory/ChangePassword` | POST | Cambiar contraseña en AD |

### OAuth Identity Server — `VITE_API_TOKEN_BASE_URL`
`https://wsidentity.usfq.edu.ec/ApiAuthentication/connect/token` — flujo Client Credentials. Implementado en `auth.jsx`.

### Mail Service — `VITE_MAIL_SEND_URL`
`https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail` — correos OTP y recordatorio. Implementado en `mailService.js`.

---

## 7. Variables de configuración importantes

> ⚠️ Todas las `VITE_*` se **incrustan en el bundle JavaScript** y son visibles en el navegador. No usar para secretos reales en producción.
> Plantillas sin valores reales: `.env.example`, `.env.development.example`, `.env.production.example`.

| Variable | Propósito | Sensibilidad |
|---|---|---|
| `VITE_API_GENERAL_ROOT` | URL base Account API (cambia por entorno) | Pública |
| `VITE_API_TOKEN_BASE_URL` | URL Identity Server | Pública |
| `VITE_API_TOKEN_CLIENT_ID` | Client ID Account API | Semi-pública |
| `VITE_API_TOKEN_CLIENT_SECRET` | Client Secret OAuth | **⚠ Crítica — expuesto en bundle** |
| `VITE_MAIL_CLIENT_ID` | Client ID Mail Service | Semi-pública |
| `VITE_MAIL_CLIENT_SECRET` | Client Secret Mail Service | **⚠ Crítica — expuesto en bundle** |
| `VITE_MAIL_SEND_URL` / `SCOPE` / `GRANT_TYPE` / `SISTEMA_SOLICITANTE` | Parámetros del Mail Service | Pública |
| `VITE_OTP_EXPIRATION_MINUTES` | Expiración OTP (default 15) | Pública |
| `VITE_ENABLE_BANNER` / `CEDULA` / `PASAPORTE` | Feature flags de tipos de documento | Pública |
| `VITE_UI_*` | Branding (nombre, email, colores) | Pública |
| `VITE_ENVIRONMENT` / `VITE_WEB_VERSION` | Metadatos de entorno/versión | Pública |

**Entornos:** `.env` (base, etiqueta PROD pero apunta a API DEVL) · `.env.development` (DEV) · `.env.production` **no existe** (pendiente de crear antes del deploy productivo).

---

## 8. ADRs existentes

En [`docs/decisions/`](decisions/) — todos **Aceptados**, fecha 2026-05-30:

| ADR | Decisión |
|---|---|
| [ADR-001](decisions/ADR-001-apis-corporativas-usfq.md) | Usar las APIs corporativas USFQ como **fuente de verdad** (no duplicar lógica de negocio). |
| [ADR-002](decisions/ADR-002-eliminar-apprecovery-api.md) | **Eliminar AppRecovery.Api** de la arquitectura activa (duplicaba la API corporativa; preservado como respaldo). |
| [ADR-003](decisions/ADR-003-frontend-only.md) | Mantener AppRecovery.Web como **SPA estática sin backend/proxy propio**, por ahora. |

---

## 9. Riesgos conocidos

Documentados como deuda técnica. **No se corrigen hasta planificar la publicación productiva** (criterio del proyecto en desarrollo).

| # | Riesgo | Severidad |
|---|---|---|
| 1 | **OTP generado en el cliente (frontend) y conocido por quien inicia la recuperación.** El frontend genera el OTP (`containers/index.jsx:319,397`), lo envía a `CreateRecoveryRequest` y es el valor que valida `VerifyRecoveryCode`. Quien controla el navegador conoce el código sin acceder al correo → **anula el factor de posesión**. `Math.random()` es un agravante (PRNG no criptográfico), no la causa. La validación server-side **no mitiga** (valida un secreto de origen cliente). | **Crítica** |
| 2 | `VITE_API_TOKEN_CLIENT_SECRET` expuesto en el bundle JS | Crítica |
| 3 | `VITE_MAIL_CLIENT_SECRET` expuesto en el bundle JS | Crítica |
| 4 | `.env.production` no existe → el build usa la API DEVL | Alta |
| 5 | IP hardcodeada `"127.0.0.1"` en payloads de recovery | Baja |
| — | Dependencia directa frontend → APIs corporativas sin proxy; ausencia de Azure Key Vault / backend de secretos | Decisión consciente (ver ADR-003) |

---

## 10. Próximos pasos recomendados

**Mientras el proyecto siga en desarrollo (alcance actual):**
- Completar y estabilizar el flujo funcional end-to-end.
- Mantener la documentación (este archivo, `arquitectura-actual.md`, ADRs) sincronizada con el código.
- Crear `.env.production` antes de cualquier intento de build productivo.

**Cuando se planifique la publicación productiva — fase de endurecimiento de seguridad:**
1. **Resolver el OTP (riesgo Crítico #1):** mover la generación del OTP al servidor (CSPRNG server-side), de modo que el cliente nunca conozca el código. Es justamente la mejora que aportaba el `AppRecovery.Api` retirado.
2. **Ocultar los `client_secret`:** introducir un backend/proxy (BFF) o gestor de secretos (Azure Key Vault), reevaluando ADR-003.
3. Registrar la **IP real** del usuario en lugar de `127.0.0.1`.
4. Realizar una **auditoría de seguridad completa** (OWASP) antes de exponer a usuarios reales.
5. Revisar arquitectura y gestión de secretos de extremo a extremo.

---

### Arranque rápido (desarrollo)

```bash
cd AppRecovery.Web
npm install
cp .env.example .env          # completar con valores reales (NO commitear)
npm run dev                   # http://localhost:3000
```

**Dónde tocar cada cosa:** nuevo paso del flujo → `containers/index.jsx` · plantilla de correo → `config/emailTemplates.js` · nuevo endpoint → `services/apiService.jsx` · validaciones → función `validate` de cada formulario · branding → variables `VITE_UI_*`.

**No tocar sin análisis previo:** `services/auth.jsx`, `services/mailService.js`, el interceptor Axios de `apiService.jsx`, y `public/web.config` (rewrite SPA crítico para IIS).
