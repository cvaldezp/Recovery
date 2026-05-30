# CLAUDE.md — AppRecovery_Modern (USFQ)

Guía de trabajo para Claude Code en este proyecto. Leer completo antes de cualquier modificación.

---

## Contexto del proyecto

Sistema de recuperación y recordatorio de cuentas institucionales para la **Universidad San Francisco de Quito (USFQ)**. Permite a estudiantes y personal:

1. **Recordar** su cuenta institucional (buscar por Banner, Cédula o Pasaporte)
2. **Cambiar** su contraseña de Active Directory mediante OTP al correo personal

**Reescritura moderna** del proyecto original `AppRecovery` (ASP.NET Core MVC). Este proyecto usa React + Vite como frontend y mantiene un API backend en ASP.NET Core 10.

Sistema en desarrollo activo. Cualquier error en el flujo de cambio de contraseña tiene impacto directo en usuarios reales.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, React Router, MUI (Material UI) |
| Formularios | React Final Form |
| HTTP cliente | Axios con interceptor Bearer |
| Backend API | ASP.NET Core 10 Web API (no MVC) |
| Base de datos | SQL Server vía ADO.NET + Stored Procedures |
| Auth externa | OAuth 2.0 Client Credentials |
| Email | Servicio USFQ (`wsmail.usfq.edu.ec`) — llamado desde frontend |
| Hosting API | IIS (inprocess) detrás de HAProxy |
| Hosting Frontend | Archivos estáticos (dist/) en IIS o servidor separado |

---

## Arquitectura de dos proyectos

```
AppRecovery_Modern/
├── AppRecovery.Web/          ← Frontend React + Vite
│   ├── src/
│   │   ├── containers/       ← Home.jsx — state machine + lógica de flujo
│   │   ├── components/       ← IdentifyForm, OTPVerificationForm, NewPasswordForm, SuccessView, PopUpAlert
│   │   ├── services/         ← apiService.jsx, mailService.js, auth.jsx, axiosHandler.jsx
│   │   ├── config/           ← appConfig.js, emailTemplates.js
│   │   ├── routes/           ← index.jsx (SPA, una sola ruta /home)
│   │   └── styles/           ← theme.jsx
│   ├── public/images/        ← Logos USFQ
│   └── dist/                 ← Build de producción (no commitear)
│
└── AppRecovery.Api/          ← Backend ASP.NET Core 10 Web API
    ├── Controllers/          ← RecoveryController.cs, ConfigController.cs
    ├── Services/             ← Implementations/, Interfaces/
    ├── Repositories/         ← Implementations/, Interfaces/
    ├── Clients/              ← Implementations/, Interfaces/, Models/
    ├── Models/ViewModels/    ← ViewModels con DataAnnotations
    └── EmailTemplates/       ← HTML para correos (usados por la API)
```

---

## Flujo de recuperación (React State Machine)

El state machine vive en `containers/index.jsx`. El estado `step` controla qué componente se renderiza:

```
"identify"
  ├── tipoOperacion = "recordar"
  │     → apiService.getByBanner/getByCedula → mailService.sendMail
  │     → step: "success"
  │
  └── tipoOperacion = "cambiar"
        → apiService.getByCorreo → apiService.createRecoveryRequest
        → mailService.sendMail (OTP generado en frontend con Math.random)
        → step: "recovery-otp"
              → handleVerifyOTP → apiService.verifyCode
              → step: "recovery-newpass"
                    → handleSetPassword → apiService.setPassword
                    → step: "final-success"
```

**Persistencia de sesión:**
- `sessionStorage.ACCESS_TOKEN` — token OAuth para llamadas a la Account API
- `localStorage.recovery_session` — recoveryId + maskedEmail + expiryTimestamp (persiste entre recargas)
- URL `?rid=[recoveryId]` — enlace directo a sesión activa (enviado por correo)

---

## APIs externas que el frontend llama directamente

El frontend llama a `VITE_API_GENERAL_ROOT` (USFQ Account API) directamente — **no pasa por AppRecovery.Api** para estas operaciones:

| Endpoint | Usado en |
|---|---|
| `GET ActiveDirectory/GetADAccountByCodBanner` | `apiService.getByBanner` |
| `GET ActiveDirectory/GetADAccountByCedulaIdentidad` | `apiService.getByCedula` |
| `GET ActiveDirectory/GetADAccountByCorreo` | `apiService.getByCorreo` |
| `GET ActiveDirectory/GetRecoveryInfo` | `apiService.getRecoveryInfo` |
| `POST ActiveDirectory/CreateRecoveryRequest` | `apiService.createRecoveryRequest` |
| `POST ActiveDirectory/VerifyRecoveryCode` | `apiService.verifyCode` |
| `POST ActiveDirectory/ChangePassword` | `apiService.setPassword` |

**Endpoints de AppRecovery.Api** (controller local — verificar cuáles están activamente en uso):
- `POST /api/Recovery/remember-account`
- `POST /api/Recovery/start-recovery`
- `POST /api/Recovery/verify-code`
- `POST /api/Recovery/resend-code`
- `POST /api/Recovery/set-password`

---

## Variables de entorno del frontend (VITE_*)

> ⚠️ Todas las variables `VITE_*` son bundleadas en el JavaScript y **visibles al browser**. No usar para secretos reales en producción.

| Variable | Propósito |
|---|---|
| `VITE_API_GENERAL_ROOT` | URL base de la USFQ Account API |
| `VITE_API_TOKEN_BASE_URL` | URL del servidor OAuth de identidad |
| `VITE_MAIL_CLIENT_ID` | Client ID para el servicio de correo |
| `VITE_MAIL_CLIENT_SECRET` | Client Secret OAuth del correo — **expuesto en browser** |
| `VITE_MAIL_GRANT_TYPE` | Tipo de grant OAuth (client_credentials) |
| `VITE_MAIL_SCOPE` | Scope OAuth del servicio de correo |
| `VITE_MAIL_SEND_URL` | URL del endpoint de envío de correo |
| `VITE_MAIL_SISTEMA_SOLICITANTE` | Identificador del sistema en el correo |
| `VITE_OTP_EXPIRATION_MINUTES` | Minutos de expiración del OTP (default: 15) |

---

## Configuración de entornos de la API

| Archivo | Entorno | Servidor BD |
|---|---|---|
| `appsettings.Development.json` | Development | D-SQL-DB-10 |
| `appsettings.Test.json` | Test | D-SQL-DB-10 |
| `appsettings.Production.json` | Production | P-SQL-DB-10 |

**API Dev:** `api-account-devl.usfq.edu.ec`
**API Prod:** `api-account.usfq.edu.ec` (sin `-devl`)

---

## Restricciones de seguridad — LEER ANTES DE MODIFICAR

### Lo que NO se debe hacer

- **No agregar secretos reales en variables VITE_*.** Son visibles en el browser. Si el sistema de correo necesita un secret en producción, la llamada debe moverse al backend.
- **No commitear archivos .env** con valores reales.
- **No loguear contraseñas, OTPs completos ni datos personales** en console.log (visible en DevTools).
- **No almacenar contraseñas ni OTPs en localStorage o sessionStorage.**
- **No convertir endpoints POST a GET** si implican cambio de estado en BD o AD.
- **No deshabilitar `TrustServerCertificate=true`** sin coordinar con infraestructura.
- **No bypassear la verificación de `isSuccessful`** antes de usar `result` en respuestas de API.

### Restricciones de infraestructura conocidas

- `app.UseHttpsRedirection()` desactivado intencionalmente — HAProxy maneja TLS.
- `app.UseHsts()` desactivado por la misma razón.
- El modelo de hosting de la API es `inprocess` (IIS). No cambiar sin pruebas.
- El frontend es una SPA — el servidor de archivos estáticos necesita rewrite rule a `index.html`.

---

## Convenciones de código

### Frontend (React)
- **Componentes:** PascalCase (`IdentifyForm`, `OTPVerificationForm`)
- **Servicios:** camelCase exports (`apiService`, `mailService`)
- **Variables de entorno:** siempre via `import.meta.env.VITE_*`
- **Alertas:** usar `showAlert(message, type, title)` del container, nunca `alert()` nativo
- **Llamadas API:** siempre via `apiService.jsx` o `mailService.js`, nunca axios directo en componentes
- **Formularios:** usar `react-final-form` con función `validate` separada del render

### API (ASP.NET Core)
- **Clases y métodos:** PascalCase
- **Interfaces:** prefijo `I` (`IRecoveryService`)
- **Results de servicio:** sufijo `Result` (`StartRecoveryResult`)
- Cada operación de servicio retorna objeto Result con `IsSuccessful` y `ErrorMessage`
- Usar `System.Text.Json` para código nuevo
- Solo usar `Microsoft.Data.SqlClient` (no `System.Data.SqlClient`)
- Usar `ILogger<T>` inyectado. Nunca `Console.WriteLine`

---

## Deuda técnica conocida (no agravar)

| Problema | Ubicación | Prioridad | Estado |
|---|---|---|---|
| OTP generado con Math.random() (no criptográfico) | `containers/index.jsx:310, 388` | Crítica | Pendiente |
| VITE_MAIL_CLIENT_SECRET expuesto en bundle JS | `mailService.js:10` + `.env` | Crítica | Pendiente |
| IP hardcodeada "127.0.0.1" en payload de CreateRecoveryRequest | `containers/index.jsx:323, 401` | Media | Pendiente |
| maskEmail duplicada en frontend y API | `containers/index.jsx:225` y `RecoveryController.cs:141` | Baja | Pendiente |
| console.error con datos de respuesta del servidor | `mailService.js:25-33` | Media | Pendiente |
| ClientSecret OAuth en appsettings.json en texto plano | `appsettings.json:14` | Alta | Pendiente |
| SecretKey reCAPTCHA en appsettings.json en texto plano | `appsettings.json:22` | Alta | Pendiente |
| AllowedHosts: "*" (aceptable en dev, riesgo en producción) | `appsettings.json:5` | Media | Pendiente |
| reCAPTCHA configurado pero sin validación server-side visible | `RecoveryController.cs` | Sospechado | Pendiente |
| Archivos "Copia" en EmailTemplates | `AppRecovery.Api/EmailTemplates/` | Baja | Pendiente |
| AppRecovery.Api tiene endpoints que el frontend no usa directamente | `RecoveryController.cs` | Baja — aclarar | Pendiente |

---

## Lo que NO modificar sin autorización explícita

- **Stored procedures** — gestionados por separado.
- **`appsettings.Production.json`** — solo en contexto de deploy autorizado.
- **El flujo OAuth en mailService** — cualquier cambio puede romper el envío de correos.
- **Plantillas de email** — cambios de contenido requieren revisión del equipo de comunicación.

---

## Flujo recomendado de trabajo

| Momento | Acción | Invocar |
|---|---|---|
| Al entrar a un módulo | Evaluar deuda y riesgo | `/debt-scan [módulo]` |
| Al revisar un componente React | Auditar estructura y seguridad | `/frontend-review [componente]` |
| Al revisar un endpoint del API | Auditar contrato y seguridad | `/api-review [controller]` |
| Al proponer un cambio de diseño | Validar arquitectura | `/architecture [propuesta]` |
| Al terminar desarrollo del flujo | Verificar comportamiento completo | `/flow-test` |
| Ante cualquier incidente | Analizar causa raíz | `/incident-review [descripción]` |
| Antes de `git commit` | Escanear secretos y antipatrones | `/pre-commit` |
| Antes de PR con cambios en auth/OTP | Auditoría de seguridad | `/security-check` |
| Antes de deploy a cualquier entorno | Checklist operativo | `/deployment-review [entorno]` |

---

## Skills disponibles

| Skill | Propósito | Agente que usa |
|---|---|---|
| `/security-check` | Audita 8 requisitos de seguridad del proyecto | `security-auditor` |
| `/frontend-review [componente]` | Revisa componente React: estructura, seguridad, patrones | — |
| `/api-review [controller]` | Revisa endpoint API: métodos, validación, contratos | — |
| `/flow-test` | Testing manual del flujo completo (11 escenarios) | — |
| `/pre-commit` | Detecta secretos y antipatrones en cambios staged | — |
| `/debt-scan [módulo]` | Evalúa riesgo y deuda antes de modificar | — |
| `/architecture [propuesta]` | Evalúa cambios arquitectónicos | `architect` |
| `/deployment-review [entorno]` | Checklist pre-despliegue Frontend + API | `devops` |
| `/incident-review [descripción]` | Analiza incidentes operativos | `infra-admin`, `devops` |

## Agentes especializados

| Agente | Especialidad |
|---|---|
| `architect` | Arquitectura React+API, SOLID, refactoring, ADRs |
| `security-auditor` | OWASP, OTP, secretos expuestos, CORS, clasificación Confirmado/Sospechado/Hipótesis |
| `devops` | Vite build, IIS, deploy, variables de entorno, CI/CD |
| `qa` | Testing React state machine, criterios de aceptación, Vitest/RTL |
| `api-contract-inspector` | Contratos API USFQ, apiService vs controller, null safety |
| `infra-admin` | IIS operativo, HAProxy, AD, SQL, troubleshooting |
