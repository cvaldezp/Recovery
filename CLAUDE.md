# CLAUDE.md — AppRecovery_Modern (USFQ)

Guía de trabajo para Claude Code en este proyecto. Leer completo antes de cualquier modificación.

> Para una visión rápida del proyecto y onboarding:
>
> Ver: [`docs/estado-del-proyecto.md`](docs/estado-del-proyecto.md)
>
> Este documento contiene el resumen ejecutivo y referencias a toda la documentación relevante.

---

## Contexto del proyecto

Sistema de recuperación y recordatorio de cuentas institucionales para la **Universidad San Francisco de Quito (USFQ)**. Permite a estudiantes y personal:

1. **Recordar** su cuenta institucional (buscar por Banner, Cédula o Pasaporte)
2. **Cambiar** su contraseña de Active Directory mediante OTP al correo personal

**Reescritura moderna** del proyecto original `AppRecovery` (ASP.NET Core MVC en `C:\RepositorioVSCore\AppRecovery`).

Sistema en desarrollo activo. Cualquier error en el flujo de cambio de contraseña tiene impacto directo en usuarios reales.

> **Decisión de arquitectura 2026-05-30:** `AppRecovery.Api` fue eliminado del working tree.
> La arquitectura vigente es `AppRecovery.Web → APIs externas ActiveDirectory (USFQ)`.
> Ver: `docs/decision-eliminar-apprecovery-api.md`

---

## Estado actual del proyecto

### Entorno

Este proyecto se desarrolla actualmente para uso local y pruebas en ambiente de desarrollo.  
Las publicaciones actuales se realizan únicamente en servidores de desarrollo (DEVL).  
**No existe todavía una publicación productiva de esta versión del sistema.**

### Criterio de decisiones

Mientras el proyecto permanezca en desarrollo:

- Priorizar funcionalidad, mantenibilidad y documentación.
- Corregir riesgos de seguridad razonables que no alteren la arquitectura.
- No introducir complejidad arquitectónica prematura.
- No crear nuevos backends, proxies o microservicios únicamente por motivos teóricos de seguridad.
- Documentar claramente las deudas técnicas y riesgos pendientes.

### Riesgos aceptados temporalmente

Los siguientes puntos quedan documentados como deuda técnica conocida para una futura fase de endurecimiento de seguridad. **No implementar correcciones para estos puntos hasta que se planifique la publicación productiva:**

- Uso de variables `VITE_*` relacionadas con OAuth (`VITE_API_TOKEN_CLIENT_SECRET`, `VITE_MAIL_CLIENT_SECRET`).
- Uso de variables `VITE_*` relacionadas con correo.
- Dependencia directa del frontend hacia APIs corporativas sin backend intermediario.
- Ausencia de Azure Key Vault.
- Ausencia de backend proxy para ocultar secretos.

### Fase futura — cuando se planifique publicación productiva

1. Revisar arquitectura completa.
2. Revisar gestión de secretos.
3. Evaluar Azure Key Vault.
4. Evaluar backend/proxy de seguridad.
5. Realizar auditoría de seguridad completa.

**Por ahora: solo documentar. No implementar.**

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, MUI (Material UI) 9 |
| Formularios | React Final Form |
| HTTP cliente | Axios con interceptor Bearer |
| Auth OAuth | `axios-oauth-client` — token para Account API |
| Email | Servicio USFQ (`wsmail.usfq.edu.ec`) — llamado desde frontend |
| Hosting | Archivos estáticos `dist/` en IIS detrás de HAProxy |

---

## Arquitectura vigente

```
AppRecovery_Modern/
└── AppRecovery.Web/          ← Único proyecto activo
    ├── src/
    │   ├── containers/       ← Home — state machine + toda la lógica de flujo
    │   ├── components/       ← IdentifyForm, OTPVerificationForm, NewPasswordForm, SuccessView, PopUpAlert
    │   ├── services/         ← apiService.jsx, mailService.js, auth.jsx, axiosHandler.jsx
    │   ├── config/           ← appConfig.js, emailTemplates.js
    │   ├── routes/           ← index.jsx (SPA, ruta única /home)
    │   └── styles/           ← theme.jsx
    ├── public/images/        ← Logos USFQ
    └── dist/                 ← Build de producción (no commitear)
```

El frontend llama directamente a las APIs externas de USFQ. No hay backend local intermedio.

---

## Flujo de recuperación (React State Machine)

State machine en `containers/index.jsx`. El estado `step` controla qué componente se renderiza:

```
"identify"
  ├── tipoOperacion = "recordar"
  │     → apiService.getByBanner/getByCedula
  │     → mailService.sendMail (recordatorio)
  │     → step: "success"
  │
  └── tipoOperacion = "cambiar"
        → apiService.getByCorreo
        → apiService.createRecoveryRequest  ← OTP enviado por la API externa
        → mailService.sendMail (código OTP)
        → step: "recovery-otp"
              → apiService.verifyCode
              → step: "recovery-newpass"
                    → apiService.setPassword
                    → step: "final-success"
```

**Persistencia de sesión:**
- `sessionStorage.ACCESS_TOKEN` — token OAuth para Account API
- `localStorage.recovery_session` — recoveryId + maskedEmail + expiryTimestamp
- URL `?rid=[recoveryId]` — enlace directo enviado por correo

---

## APIs externas que el frontend llama directamente

Todas bajo `VITE_API_GENERAL_ROOT`:

| Endpoint | Método | Usado en |
|---|---|---|
| `ActiveDirectory/GetADAccountByCodBanner` | GET | `apiService.getByBanner` |
| `ActiveDirectory/GetADAccountByCedulaIdentidad` | GET | `apiService.getByCedula` |
| `ActiveDirectory/GetADAccountByCorreo` | GET | `apiService.getByCorreo` |
| `ActiveDirectory/GetRecoveryInfo` | GET | `apiService.getRecoveryInfo` |
| `ActiveDirectory/CreateRecoveryRequest` | POST | `apiService.createRecoveryRequest` |
| `ActiveDirectory/VerifyRecoveryCode` | POST | `apiService.verifyCode` |
| `ActiveDirectory/ChangePassword` | POST | `apiService.setPassword` |

---

## Variables de entorno del frontend (VITE_*)

> ⚠️ Todas las variables `VITE_*` son bundleadas en el JavaScript — visibles al browser. No usar para secretos reales en producción.

| Variable | Propósito |
|---|---|
| `VITE_API_GENERAL_ROOT` | URL base de la USFQ Account API |
| `VITE_API_TOKEN_BASE_URL` | URL del servidor OAuth de identidad |
| `VITE_API_TOKEN_CLIENT_ID` | Client ID para Account API — visible en JS |
| `VITE_API_TOKEN_CLIENT_SECRET` | **Deuda crítica** — Client Secret expuesto en JS |
| `VITE_MAIL_CLIENT_ID` | Client ID para servicio de correo — visible en JS |
| `VITE_MAIL_CLIENT_SECRET` | **Deuda crítica** — Client Secret expuesto en JS |
| `VITE_MAIL_GRANT_TYPE` | Tipo OAuth (client_credentials) |
| `VITE_MAIL_SCOPE` | Scope del servicio de correo |
| `VITE_MAIL_SEND_URL` | URL del endpoint de envío de correo |
| `VITE_MAIL_SISTEMA_SOLICITANTE` | Identificador del sistema en el correo |
| `VITE_OTP_EXPIRATION_MINUTES` | Minutos de expiración del OTP (default: 15) |

---

## Configuración de entornos

| Archivo | Entorno | API Account |
|---|---|---|
| `.env` | Base (usado en todos los modos) | `api-account-devl.usfq.edu.ec` ⚠️ apunta a devl |
| `.env.development` | Dev | `api-account-devl.usfq.edu.ec` |
| `.env.production` | Producción | **No existe** — pendiente crear |

---

## Restricciones — LEER ANTES DE MODIFICAR

- **No commitear archivos `.env`** — contienen secretos reales.
- **No loguear contraseñas, OTPs ni datos personales** en `console.log` (visible en DevTools del usuario).
- **No almacenar contraseñas ni OTPs en localStorage o sessionStorage.**
- **No convertir endpoints POST a GET** si implican cambio de estado.
- **No bypassear la verificación de `isSuccessful`** antes de usar `result` en respuestas de API.

---

## Convenciones de código

- **Componentes:** PascalCase (`IdentifyForm`, `OTPVerificationForm`)
- **Servicios:** camelCase exports (`apiService`, `mailService`)
- **Variables de entorno:** siempre via `import.meta.env.VITE_*`
- **Alertas al usuario:** `showAlert(message, type, title)` del container — nunca `alert()` nativo
- **Llamadas API:** siempre via `apiService.jsx` o `mailService.js` — nunca axios directo en componentes
- **Formularios:** `react-final-form` con función `validate` separada del render

---

## Deuda técnica conocida (no agravar)

| Problema | Ubicación | Prioridad | Estado |
|---|---|---|---|
| `VITE_MAIL_CLIENT_SECRET` expuesto en bundle JS | `mailService.js:11` + `.env:26` | Crítica | Pendiente |
| `VITE_API_TOKEN_CLIENT_SECRET` expuesto en bundle JS | `auth.jsx:8` + `.env:7` | Crítica | Pendiente |
| OTP generado en el cliente (frontend) y conocido por quien inicia la recuperación | `containers/index.jsx:319,397` | Crítica | Pendiente — `Math.random()` es agravante, no la causa; validación server-side no mitiga (valida secreto de origen cliente) |
| `.env.production` no existe — build usa API devl | `.env:10` | Alta | Pendiente |
| IP hardcodeada `"127.0.0.1"` en payloads | `containers/index.jsx:323,401` | Media | Pendiente |
| `console.error` expone datos de respuesta del servidor | `mailService.js:26-27` | Media | Pendiente |
| `maskEmail` duplicada (frontend y API externa) | `containers/index.jsx:225` | Baja | Pendiente |
| Archivos "Copia" en EmailTemplates (backend eliminado) | N/A — resuelto al eliminar AppRecovery.Api | Baja | Resuelto |

---

## Lo que NO modificar sin autorización explícita

- **Plantillas de email** — cambios de contenido requieren revisión del equipo de comunicación.
- **Flujo OAuth** — cualquier cambio en `auth.jsx` o `mailService.js` puede romper autenticación.
- **Archivos `.env`** — valores reales configurados por el equipo de infraestructura.

---

## Flujo recomendado de trabajo

| Momento | Acción | Invocar |
|---|---|---|
| Al entrar a un módulo | Evaluar deuda y riesgo | `/debt-scan [módulo]` |
| Al revisar un componente React | Auditar estructura y seguridad | `/frontend-review [componente]` |
| Al proponer un cambio de diseño | Validar arquitectura | `/architecture [propuesta]` |
| Al terminar desarrollo del flujo | Verificar comportamiento | `/flow-test` |
| Ante cualquier incidente | Analizar causa raíz | `/incident-review [descripción]` |
| Antes de `git commit` | Escanear secretos y antipatrones | `/pre-commit` |
| Antes de PR con cambios en auth/OTP | Auditoría de seguridad | `/security-check` |
| Antes de deploy | Checklist operativo | `/deployment-review [entorno]` |

---

## Skills disponibles

| Skill | Propósito |
|---|---|
| `/security-check` | Audita requisitos de seguridad del proyecto |
| `/frontend-review [componente]` | Revisa componente React: estructura, seguridad, patrones |
| `/flow-test` | Testing manual del flujo completo (11 escenarios) |
| `/pre-commit` | Detecta secretos y antipatrones en cambios staged |
| `/debt-scan [módulo]` | Evalúa riesgo y deuda antes de modificar |
| `/architecture [propuesta]` | Evalúa cambios arquitectónicos |
| `/deployment-review [entorno]` | Checklist pre-despliegue |
| `/incident-review [descripción]` | Analiza incidentes operativos |
| `/api-review [endpoint]` | Revisa contratos con las APIs externas de USFQ |

## Agentes especializados

| Agente | Especialidad |
|---|---|
| `architect` | Arquitectura React + APIs USFQ, refactoring, ADRs |
| `security-auditor` | OWASP, OTP, secretos expuestos, clasificación Confirmado/Sospechado/Hipótesis |
| `devops` | Vite build, IIS, deploy, variables de entorno |
| `qa` | Testing React state machine, criterios de aceptación |
| `api-contract-inspector` | Contratos APIs USFQ, null safety, payloads |
| `infra-admin` | IIS operativo, HAProxy, AD, SQL, troubleshooting |
