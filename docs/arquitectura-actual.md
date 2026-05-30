# Arquitectura del Sistema AppRecovery — USFQ

**Versión:** 1.1 — Arquitectura consolidada  
**Fecha última actualización:** 2026-05-30  
**Commit de referencia:** `5a41d02` — tag `v1.1.0-external-active-directory`  
**Commit baseline anterior:** `1e14343` — tag `baseline-pre-react-migration`

> **Cambio en v1.1:** `AppRecovery.Api` eliminado del working tree.
> Arquitectura vigente: `AppRecovery.Web → APIs externas ActiveDirectory (USFQ)`.
> Respaldo: `C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip`  
> Decisión documentada en: `docs/decision-eliminar-apprecovery-api.md`

---

## Objetivo del sistema

Portal de autoservicio institucional para la **Universidad San Francisco de Quito (USFQ)** que permite a estudiantes y personal:

1. **Recordar** su cuenta institucional buscando por Código Banner, Cédula o Pasaporte. El sistema envía un correo al email personal registrado con las cuentas asociadas.
2. **Cambiar** su contraseña de Active Directory mediante verificación OTP (código de 6 dígitos enviado al correo personal).

El sistema opera sobre cuentas reales de Active Directory. Un error en el flujo de cambio de contraseña tiene impacto directo en usuarios que no pueden acceder a servicios institucionales (correo, plataformas académicas, VPN).

---

## Componentes

### AppRecovery.Web
- **Tecnología:** React 19, Vite 7, MUI (Material UI), React Final Form, Axios
- **Función:** SPA (Single Page Application) servida como archivos estáticos
- **Estado publicado:** `https://app-recovery-devl.usfq.edu.ec/`
- **Build:** `npm run build` → genera `dist/`
- **Routing:** SPA con fallback a `index.html` vía `public/web.config`
- **State machine de pasos:** `identify` → `recovery-otp` → `recovery-newpass` → `final-success`
- **Persistencia de sesión:** `localStorage` (sesión OTP activa), `sessionStorage` (ACCESS_TOKEN)

### AppRecovery.Api
- **Tecnología:** ASP.NET Core 10 Web API, C#
- **Función:** Backend local con flujo OTP completo implementado pero no conectado al frontend
- **Estado publicado:** Solo local en `https://localhost:7109` — NO está en producción
- **Hosting:** IIS inprocess (cuando se despliegue)
- **Seguridad:** OTP generado con `RandomNumberGenerator` (criptográficamente seguro)
- **Correo:** Enviado desde el servidor — client_secret nunca expuesto al browser
- **Base de datos:** SQL Server `USFQ_CUENTAS_INSTITUCIONALES` en `D-SQL-DB-10`

### SQL Server
- **Servidor dev:** `D-SQL-DB-10`
- **Servidor prod:** `P-SQL-DB-10`
- **Base de datos:** `USFQ_CUENTAS_INSTITUCIONALES`
- **Tabla de recuperación:** columnas RecoveryId, CodBanner, sAMAccountName, PersonalEmail, VerificationCode, TypeDomain, Status, Attempts, MaxAttempts, ExpirationDate, IpAddress, UserAgent, CreatedAt, UpdatedAt, ExpiredAt
- **Stored Procedures:** `spRecovery_CreateRequest`, `spRecovery_GetRequest`, `spRecovery_MarkVerified`, `spRecovery_MarkUsed`, `spRecovery_MarkExpired`, `spRecovery_AddAttempt`

### Active Directory
- **Acceso:** Vía API externa (`ActiveDirectory/ChangePassword`) — sin conexión LDAP directa
- **Operación:** Cambio de contraseña en el OU correspondiente al usuario
- **Códigos de error relevantes:** `0x8007052D` (política de contraseña), `0x800708C5` (cuenta bloqueada)

### API Account (USFQ)
- **Dev:** `https://api-account-devl.usfq.edu.ec/api/`
- **Prod:** `https://api-account.usfq.edu.ec/api/`
- **Endpoints usados:**
  - `GET ActiveDirectory/GetADAccountByCodBanner`
  - `GET ActiveDirectory/GetADAccountByCedulaIdentidad`
  - `GET ActiveDirectory/GetADAccountByCorreo`
  - `GET ActiveDirectory/GetRecoveryInfo`
  - `POST ActiveDirectory/CreateRecoveryRequest`
  - `POST ActiveDirectory/VerifyRecoveryCode`
  - `POST ActiveDirectory/ChangePassword`

### OAuth Identity Server (USFQ)
- **URL:** `https://wsidentity.usfq.edu.ec/ApiAuthentication/connect/token`
- **Tipo:** Client Credentials (OAuth 2.0)
- **Scope:** `api.account.read api.mail.send api.banner.read`
- **Uso actual:** Llamado desde el browser con client_secret expuesto en el bundle JS (deuda crítica)
- **Uso objetivo:** Llamado únicamente desde AppRecovery.Api (server-side)

### Mail Service (USFQ)
- **URL:** `https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail`
- **Autenticación:** Bearer token obtenido del Identity Server
- **Formato body:** Base64 (HTML codificado en UTF-8 luego Base64)
- **Uso actual:** Llamado desde el browser vía `mailService.js`
- **Uso objetivo:** Llamado únicamente desde AppRecovery.Api vía `EmailService.cs`

### HAProxy
- **Función:** Reverse proxy con terminación TLS
- **Configuración actual:** Todo el tráfico de `app-recovery-devl.usfq.edu.ec` va al sitio React
- **Configuración objetivo:** ACL por path — `/api/*` → AppRecovery.Api, resto → React
- **Headers:** Configura `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`
- **Nota:** `UseHttpsRedirection()` y `UseHsts()` desactivados intencionalmente en AppRecovery.Api porque HAProxy maneja TLS

### IIS
- **Modelo de hosting:** inprocess (ASP.NET Core en el mismo proceso que IIS)
- **Sitio React actual:** Sirve `dist/` como archivos estáticos con rewrite a `index.html`
- **Sitio API (pendiente):** AppRecovery.Api en puerto interno (5027), accesible solo desde HAProxy

---

## Arquitectura vigente (desde v1.1)

```mermaid
graph TD
    U[Usuario Browser] --> R[React SPA\napp-recovery-devl.usfq.edu.ec]

    R -->|GET /GetADAccountBy...\nBuscar cuenta| AA[ActiveDirectory API\napi-account-devl.usfq.edu.ec]
    R -->|POST /CreateRecoveryRequest\nRegistrar solicitud OTP| AA
    R -->|GET /GetRecoveryInfo\nRestaurar sesión ?rid=| AA
    R -->|POST /VerifyRecoveryCode\nValidar OTP| AA
    R -->|POST /ChangePassword\nCambiar contraseña AD| AA

    R -->|POST /connect/token\nObtener token OAuth| IS[OAuth Identity Service\nwsidentity.usfq.edu.ec]
    R -->|POST /SendMail\nEnviar correo OTP y recordatorio| MS[Mail Service\nwsmail.usfq.edu.ec]

    AA --> AD[Active Directory\nCambio de contraseña]

    style R fill:#dbeafe,stroke:#2563eb
    style AA fill:#fef9c3,stroke:#ca8a04
    style IS fill:#fef9c3,stroke:#ca8a04
    style MS fill:#fef9c3,stroke:#ca8a04
    style AD fill:#f3f4f6,stroke:#6b7280
```

**Flujo de datos vigente:**
```
Frontend React
  ├─► ActiveDirectory API  (búsqueda de cuentas, OTP, verificación, cambio de contraseña)
  ├─► OAuth Identity Service  (obtención de tokens Bearer)
  └─► Mail Service  (envío de correos de OTP y recordatorio de cuenta)
```

---

## Arquitectura anterior (Flujo A — histórico)

```mermaid
graph TD
    U[Usuario Browser] --> R[React SPA\napp-recovery-devl.usfq.edu.ec]

    R -->|GET /GetADAccountBy...\nVITE_API_GENERAL_ROOT| AA[USFQ Account API\napi-account-devl.usfq.edu.ec]
    R -->|POST /connect/token\nVITE_MAIL_CLIENT_SECRET expuesto| IS[USFQ Identity Server\nwsidentity.usfq.edu.ec]
    R -->|POST /SendMail\nBearer token| MS[USFQ Mail Service\nwsmail.usfq.edu.ec]
    R -->|POST /CreateRecoveryRequest\nOTP generado con Math.random| AA
    R -->|POST /VerifyRecoveryCode| AA
    R -->|POST /ChangePassword| AA

    AA --> AD[Active Directory\nCambio de contraseña]
    AA --> SQLEXT[(SQL Server externo\nUSFQ Account DB)]

    style R fill:#dbeafe,stroke:#2563eb
    style AA fill:#fef9c3,stroke:#ca8a04
    style IS fill:#fef9c3,stroke:#ca8a04
    style MS fill:#fef9c3,stroke:#ca8a04
    style AD fill:#f3f4f6,stroke:#6b7280
    style SQLEXT fill:#f3f4f6,stroke:#6b7280
```

**Problemas de la arquitectura actual:**
- El `client_secret` OAuth viaja en el bundle JavaScript — visible para cualquier usuario en DevTools
- El OTP se genera con `Math.random()` (no criptográfico) en el browser
- La IP registrada siempre es `"127.0.0.1"` (hardcodeada) — sin trazabilidad real
- Las llamadas entre frontend y APIs externas son cross-origin — dependen de CORS de terceros

---

## Arquitectura futura propuesta (Flujo B)

```mermaid
graph TD
    U[Usuario Browser] --> HAP[HAProxy\nTLS termination]

    HAP -->|/* archivos estáticos| R[React SPA\ndist/]
    HAP -->|/api/* | API[AppRecovery.Api\nASP.NET Core 10]

    R -->|POST /api/Recovery/start-recovery\nMismo origen — sin CORS| API
    R -->|POST /api/Recovery/verify-code| API
    R -->|POST /api/Recovery/set-password| API
    R -->|POST /api/Recovery/remember-account| API

    API -->|GET /GetADAccountBy...\nServer-side con OAuth seguro| AA[USFQ Account API\napi-account-devl.usfq.edu.ec]
    API -->|POST /connect/token\nclient_secret solo en servidor| IS[USFQ Identity Server\nwsidentity.usfq.edu.ec]
    API -->|POST /SendMail| MS[USFQ Mail Service\nwsmail.usfq.edu.ec]
    API -->|spRecovery_CreateRequest\nspRecovery_GetRequest\netc.| SQL[(SQL Server\nD-SQL-DB-10\nUSFQ_CUENTAS_INSTITUCIONALES)]

    AA --> AD[Active Directory\nCambio de contraseña]

    style R fill:#dbeafe,stroke:#2563eb
    style API fill:#dcfce7,stroke:#16a34a
    style HAP fill:#f0fdf4,stroke:#16a34a
    style AA fill:#fef9c3,stroke:#ca8a04
    style IS fill:#fef9c3,stroke:#ca8a04
    style MS fill:#fef9c3,stroke:#ca8a04
    style SQL fill:#ede9fe,stroke:#7c3aed
    style AD fill:#f3f4f6,stroke:#6b7280
```

**Mejoras de la arquitectura futura:**
- `client_secret` nunca sale del servidor — no está en el bundle JS
- OTP generado con `RandomNumberGenerator` (criptográficamente seguro)
- IP real del usuario registrada desde el servidor (no `"127.0.0.1"`)
- CORS eliminado entre frontend y API local (mismo origen)
- Cooldown de reenvío de OTP funciona (cookies de sesión en mismo origen)

---

## Flujo A — Detalle (Arquitectura actual)

### Remember Account

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React (browser)
    participant AA as USFQ Account API
    participant IS as Identity Server
    participant MS as Mail Service

    U->>R: Selecciona "Recordar cuenta"<br/>Ingresa Banner/Cédula
    R->>AA: GET /GetADAccountByCodBanner?codBanner=...
    AA-->>R: [{ email, mailNickname, customExternalEmailAddress }]
    R->>R: Agrupa cuentas por correo personal
    R->>IS: POST /connect/token (VITE_MAIL_CLIENT_SECRET expuesto)
    IS-->>R: access_token
    R->>MS: POST /SendMail (HTML en Base64)
    MS-->>R: OK
    R->>R: setStep("success") — muestra emails enmascarados
    R-->>U: "Se envió un correo con tu cuenta"
```

### OTP — Cambio de contraseña

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React (browser)
    participant AA as USFQ Account API
    participant IS as Identity Server
    participant MS as Mail Service

    U->>R: Ingresa correo institucional
    R->>AA: GET /GetADAccountByCorreo?correo=...
    AA-->>R: { customBannerID, mailNickname, ouPath, ... }

    R->>R: otpCode = Math.floor(100000 + Math.random() * 900000)
    Note over R: OTP generado en browser — no criptográfico

    R->>AA: POST /CreateRecoveryRequest<br/>{ CodBanner, Code: otpCode, Ip: "127.0.0.1", ... }
    AA-->>R: { isSuccessful: true, result: "GUID" }

    R->>IS: POST /connect/token (VITE_MAIL_CLIENT_SECRET expuesto)
    IS-->>R: access_token
    R->>MS: POST /SendMail (OTP en correo Base64)
    MS-->>R: OK

    R->>R: setStep("recovery-otp")
    U->>R: Ingresa código OTP de 6 dígitos

    R->>AA: POST /VerifyRecoveryCode { RecoveryId, CodigoOTP }
    AA-->>R: { isSuccessful: true }

    R->>R: setStep("recovery-newpass")
    U->>R: Ingresa nueva contraseña

    R->>AA: POST /ChangePassword<br/>{ RecoveryId, CodBanner, NewPassword, OUPath, ... }
    AA-->>R: { isSuccessful: true }

    R->>R: setStep("final-success")
    R-->>U: "Contraseña actualizada"
```

---

## Flujo B — Detalle (Implementado, no conectado)

AppRecovery.Api tiene el flujo completo implementado en `RecoveryService.cs`. El frontend actual no lo invoca — sigue usando el Flujo A.

### StartRecovery

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React (browser)
    participant API as AppRecovery.Api
    participant AA as USFQ Account API
    participant MS as Mail Service

    U->>R: Ingresa correo institucional
    R->>API: POST /api/Recovery/start-recovery<br/>{ "Correo": "user@usfq.edu.ec" }

    API->>AA: GET /GetADAccountByCorreo (con OAuth server-side)
    AA-->>API: ADAccounts { CustomBannerID, MailNickname, OuPath, ... }

    API->>API: code = RandomNumberGenerator.GetInt32(100000, 999999)
    Note over API: OTP generado en servidor — criptográficamente seguro

    API->>API: spRecovery_CreateRequest (ExpirationDate = UtcNow+10min)
    Note over API: IP real del usuario registrada

    API->>MS: POST /SendMail con OTP (server-side — sin exponer secrets)
    MS-->>API: OK

    API-->>R: { success: true, recoveryId, maskedEmail, ouPath }
    R->>R: setStep("recovery-otp")
    R-->>U: Formulario OTP con timer
```

### VerifyCode

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React (browser)
    participant API as AppRecovery.Api
    participant SQL as SQL Server

    U->>R: Ingresa OTP de 6 dígitos
    R->>API: POST /api/Recovery/verify-code<br/>{ RecoveryId, CodigoOTP }

    API->>SQL: spRecovery_GetRequest(@RecoveryId)
    SQL-->>API: RecoveryRequest { Status, VerificationCode, ExpirationDate, ... }

    API->>API: Check: Status == "Pending"
    API->>API: Check: VerificationCode == CodigoOTP
    API->>API: Check: UtcNow < ExpirationDate

    API->>SQL: spRecovery_MarkVerified(@RecoveryId)

    API-->>R: { success: true, recoveryId }
    R->>R: setStep("recovery-newpass")
    R-->>U: Formulario de nueva contraseña
```

### SetPassword

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React (browser)
    participant API as AppRecovery.Api
    participant SQL as SQL Server
    participant AA as USFQ Account API
    participant AD as Active Directory

    U->>R: Ingresa nueva contraseña + confirmación
    R->>API: POST /api/Recovery/set-password<br/>{ Model: { RecoveryId, NewPassword, ConfirmPassword }, OUPath }

    API->>SQL: spRecovery_GetRequest(@RecoveryId)
    SQL-->>API: RecoveryRequest { Status: "Verified", ... }

    API->>API: Check: Status == "Verified"
    API->>API: Check: UtcNow < ExpirationDate

    API->>AA: POST /ActiveDirectory/ChangePassword<br/>{ OUPath, CodBanner, UserName, NewPassword }
    AA->>AD: Cambio en Active Directory
    AD-->>AA: OK
    AA-->>API: { IsSuccessful: true }

    API->>SQL: spRecovery_MarkUsed(@RecoveryId)

    API-->>R: { success: true, message: "Contraseña actualizada correctamente." }
    R->>R: setStep("final-success")
    R-->>U: Confirmación de cambio
```

---

## DNS actuales

| Dominio | Apunta a | Estado |
|---|---|---|
| `app-recovery-devl.usfq.edu.ec` | React `dist/` vía HAProxy + IIS | Publicado — producción dev |
| `api-account-devl.usfq.edu.ec` | USFQ Account API (externa) | Solo dev — en control de USFQ |
| `api-account.usfq.edu.ec` | USFQ Account API (producción externa) | En control de USFQ |
| `wsidentity.usfq.edu.ec` | USFQ Identity Server OAuth | En control de USFQ |
| `wsmail.usfq.edu.ec` | USFQ Mail Service | En control de USFQ |
| `localhost:7109` | AppRecovery.Api (solo desarrollo) | Solo local |

---

## Puertos

| Puerto | Servicio | Acceso |
|---|---|---|
| 443 | HAProxy (HTTPS externo) | Público |
| 80 | HAProxy (HTTP, redirige a 443) | Público |
| 8080 (aprox.) | IIS — React static files | Solo desde HAProxy |
| 5027 | AppRecovery.Api HTTP (objetivo) | Solo desde HAProxy |
| 7109 | AppRecovery.Api HTTPS (desarrollo) | Solo local (localhost) |
| 1433 | SQL Server D-SQL-DB-10 | Solo red interna |

---

## Variables de entorno

### Frontend — AppRecovery.Web (`.env`)

| Variable | Valor actual | Sensible | Notas |
|---|---|---|---|
| `VITE_ENVIRONMENT` | `PROD` | No | Descriptivo — no usa Vite en lógica |
| `VITE_API_GENERAL_ROOT` | `https://api-account-devl.usfq.edu.ec/api/` | No | URL de la USFQ Account API |
| `VITE_API_TOKEN_BASE_URL` | `https://wsidentity.usfq.edu.ec/.../token` | No | URL del Identity Server |
| `VITE_API_TOKEN_CLIENT_ID` | `ac_so0W40@0bnw` | Medio | Visible en bundle JS |
| `VITE_API_TOKEN_CLIENT_SECRET` | `CONFIGURAR` | **CRÍTICO** | No debe existir como VITE_ |
| `VITE_OTP_EXPIRATION_MINUTES` | `15` | No | Timer del frontend |
| `VITE_MAIL_CLIENT_ID` | `ac_so0W40@0bnw` | Medio | Misma credencial que API_TOKEN |
| `VITE_MAIL_CLIENT_SECRET` | `CONFIGURAR` | **CRÍTICO** | No debe existir como VITE_ |
| `VITE_MAIL_SEND_URL` | `https://wsmail.usfq.edu.ec/...` | No | URL del servicio de correo |
| `VITE_MAIL_SCOPE` | `api.account.read api.mail.send ...` | No | Scopes OAuth |
| `VITE_MAIL_GRANT_TYPE` | `client_credentials` | No | Tipo OAuth |
| `VITE_MAIL_SISTEMA_SOLICITANTE` | `account` | No | Identificador en el correo |
| `VITE_ENABLE_BANNER` | `true` | No | Feature flag |
| `VITE_ENABLE_CEDULA` | `true` | No | Feature flag |
| `VITE_ENABLE_PASAPORTE` | `false` | No | Feature flag |

### Backend — AppRecovery.Api (`appsettings.json` sanitizado + variables IIS)

| Configuración | Valor en repo | Valor real | Dónde configurar |
|---|---|---|---|
| `ConnectionStrings:conexionRecovery` | `CONFIGURAR_EN_IIS` | `Server=D-SQL-DB-10;Database=USFQ_CUENTAS_INSTITUCIONALES;...` | Variable de entorno IIS |
| `OAuthSettings:ClientId` | `CONFIGURAR_EN_IIS` | `ac_so0W40@0bnw` | Variable de entorno IIS |
| `OAuthSettings:ClientSecret` | `CONFIGURAR_EN_IIS` | **Valor real** | Variable de entorno IIS |
| `OAuthSettings:ApiBaseUrl` | `CONFIGURAR_SEGUN_ENTORNO` | `https://api-account-devl.usfq.edu.ec/api/` | Variable de entorno IIS |
| `OAuthSettings:TokenUrl` | `https://wsidentity.usfq.edu.ec/...` | Mismo | En repo (no sensible) |
| `OAuthSettings:Scope` | `api.account.read api.mail.send...` | Mismo | En repo (no sensible) |
| `GoogleReCaptcha:SiteKey` | `6LfiuQ8sAAAA...` | Mismo | En repo (pública) |
| `GoogleReCaptcha:SecretKey` | `CONFIGURAR_EN_IIS` | **Valor real** | Variable de entorno IIS |
| `AllowedHosts` | `*` | Restringir en producción | `appsettings.Production.json` |

---

## Dependencias

```
AppRecovery.Web
├── react 19.2.4
├── react-router-dom 7.x
├── @mui/material 9.x
├── react-final-form 7.x
├── axios 1.6.x
├── axios-oauth-client 2.2.x  ← usado en auth.jsx para Account API token
├── sweetalert2 11.x
└── vite 7.3.x (build tool)

AppRecovery.Api (.NET 10)
├── Microsoft.AspNetCore.OpenApi (Swagger)
├── Swashbuckle.AspNetCore
├── Microsoft.Data.SqlClient      ← acceso a SQL Server
├── Newtonsoft.Json               ← legado en EmailService y ActiveDirectoryClient
├── Microsoft.IdentityModel.*     ← JWT
└── Microsoft.AspNetCore.DataProtection  ← keys en SQL (SqlXmlRepository)

Infraestructura
├── SQL Server (D-SQL-DB-10 / P-SQL-DB-10)
│   └── USFQ_CUENTAS_INSTITUCIONALES
│       ├── Tabla de Recovery (6 stored procedures)
│       └── DataProtectionKeys (sesiones ASP.NET Core)
├── IIS + ANCM V2 (Application Pool inprocess)
└── HAProxy (TLS termination + routing)
```

---

## Riesgos conocidos

| # | Riesgo | Clasificación | Ubicación | Estado |
|---|---|---|---|---|
| 1 | `VITE_MAIL_CLIENT_SECRET` expuesto en bundle JS del browser | Confirmado — Crítico | `.env:26` + `mailService.js:11` | Pendiente |
| 2 | OTP generado con `Math.random()` (no criptográfico) | Confirmado — Crítico | `containers/index.jsx:310,388` | Pendiente |
| 3 | `VITE_API_TOKEN_CLIENT_SECRET` expuesto en bundle JS | Confirmado — Crítico | `.env:7` + `auth.jsx:8` | Pendiente |
| 4 | CORS `AllowAnyOrigin()` en AppRecovery.Api para todos los entornos | Confirmado — Alto | `Program.cs:72` | Pendiente |
| 5 | `.env.production` no existe — build de prod usa API devl | Confirmado — Alto | `.env:10` | Pendiente |
| 6 | Cooldown de reenvío OTP no funciona en cross-origin | Sospechado — Alto | `Program.cs:56` + `RecoveryController.cs:106` | Pendiente |
| 7 | reCAPTCHA configurado pero sin validación server-side visible | Sospechado — Alto | `RecoveryController.cs` | Pendiente |
| 8 | `ClientSecret` en `appsettings.json` (ya sanitizado en repo) | Confirmado — Alto | `appsettings.json` | Mitigado en repo — pendiente rotar credencial |
| 9 | IP hardcodeada `"127.0.0.1"` en payloads de OTP | Confirmado — Medio | `containers/index.jsx:323,401` | Pendiente |
| 10 | `EmailService` usa `new HttpClient()` y `.Result` (bloqueo) | Confirmado — Medio | `EmailService.cs:88,95` | Pendiente |
| 11 | `ExpirationDate` hardcodeada en 10 min (frontend muestra 15) | Confirmado — Medio | `RecoveryRepository.cs:45` | Pendiente |
| 12 | `AddAttemptAsync` nunca se llama — OTP sin límite de intentos | Confirmado — Medio | `RecoveryService.cs:270-288` | Pendiente |
| 13 | `maskEmail` duplicada en frontend y backend | Confirmado — Bajo | `containers/index.jsx:225` + `RecoveryController.cs:141` | Pendiente |

---

## Decisión pendiente

### ¿Se elimina AppRecovery.Api o se adopta como backend oficial?

**Contexto de la decisión:**

AppRecovery.Api tiene implementado un flujo OTP completo y más seguro que el Flujo A actual. Los stored procedures en SQL Server están creados y funcionan. El flujo fue analizado en detalle y no tiene bloqueantes funcionales excepto un endpoint faltante (`GetRecoveryInfo`).

**Argumentos para adoptar AppRecovery.Api:**

- Elimina la exposición del `client_secret` OAuth en el browser (riesgo crítico #1 y #3)
- OTP criptográficamente seguro (`RandomNumberGenerator` en lugar de `Math.random()`)
- IP real del usuario registrada para auditoría
- Cooldown de reenvío OTP funciona con mismo origen
- Ya está implementado y probado localmente — esfuerzo estimado de conexión: 10-14h

**Argumentos para mantener Flujo A:**

- El Flujo A funciona en producción hoy
- La USFQ Account API externa ya maneja `CreateRecoveryRequest` y `VerifyRecoveryCode`
- Si la API externa ya hace OTP seguro, la mejora local puede ser redundante

**Pendiente verificar antes de decidir:**

1. ¿La USFQ Account API externa genera el OTP de forma segura? (si ya lo hace, el riesgo #2 es menor)
2. ¿El `client_secret` OAuth puede obtenerse de otro modo que no sea VITE_? (renovar credencial es urgente de todas formas)
3. ¿El equipo puede mantener AppRecovery.Api a largo plazo o genera deuda operativa?

**Recomendación técnica:**

Adoptar AppRecovery.Api como backend oficial. La exposición del `client_secret` en el bundle JS es un riesgo concreto e independiente de cómo funcione la API externa — cualquier usuario autenticado puede obtener tokens de acceso al tenant OAuth de USFQ. Ese riesgo no desaparece hasta que el secret salga del frontend.

El camino mínimo: publicar AppRecovery.Api bajo el mismo DNS (`/api/`), conectar el flujo "cambiar contraseña" al Flujo B, y rotar el `client_secret` OAuth para invalidar la credencial actualmente expuesta.

---

## Respaldo

**ZIP de AppRecovery.Api:**
`AppRecovery.Api-backup-2026-05-30.zip` — 35.1 KB (código fuente, sin bin/ ni obj/)

**Commit de referencia:**
- `1e14343` — `baseline-pre-react-migration`
- Tag: `v1.0.0-flujo-b-validado`
