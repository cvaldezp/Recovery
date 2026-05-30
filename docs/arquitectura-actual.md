# Arquitectura Actual — AppRecovery_Modern (USFQ)

**Versión:** 2.0 — Fuente de verdad del proyecto  
**Fecha:** 2026-05-30  
**Commit activo:** `020daef` — tag `v1.1.0-external-active-directory`  
**Autor de la decisión:** Equipo de desarrollo USFQ

---

## Estado actual del proyecto

### Entorno

Este proyecto se desarrolla actualmente para uso local y pruebas en ambiente de desarrollo.  
Las publicaciones actuales se realizan únicamente en servidores de desarrollo (DEVL) bajo el DNS:
`https://app-recovery-devl.usfq.edu.ec`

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

| Riesgo | Estado |
|---|---|
| `VITE_API_TOKEN_CLIENT_SECRET` expuesto en bundle JS | Aceptado temporalmente — entorno DEVL |
| `VITE_MAIL_CLIENT_SECRET` expuesto en bundle JS | Aceptado temporalmente — entorno DEVL |
| Dependencia directa frontend → APIs corporativas sin proxy | Decisión arquitectónica consciente |
| Ausencia de Azure Key Vault | Fase futura |
| Ausencia de backend intermediario para secretos | Fase futura |
| OTP generado en el cliente (frontend) y conocido por quien inicia la recuperación | Riesgo Crítico — ver deuda técnica #3. `Math.random()` es un agravante, no la causa principal |

### Fase futura — cuando se planifique publicación productiva

1. Revisar arquitectura completa.
2. Revisar gestión de secretos.
3. Evaluar Azure Key Vault.
4. Evaluar backend/proxy de seguridad.
5. Realizar auditoría de seguridad completa.

**Por ahora: solo documentar. No implementar.**

---

## Estado de los proyectos

| Proyecto | Estado | Rol |
|---|---|---|
| **AppRecovery.Web** | ✅ Activo — publicado únicamente en DEVL | Único proyecto en uso |
| **AppRecovery.Api** | 🗂 Respaldo histórico | Eliminado del working tree. Conservado en ZIP y en git. No analizar salvo solicitud explícita. |

**AppRecovery.Web** es la única fuente de verdad de este repositorio a partir del 2026-05-30.

---

## Qué es AppRecovery.Web

Portal de autoservicio institucional para la **Universidad San Francisco de Quito (USFQ)**.  
Permite a estudiantes y personal:

1. **Recordar** su cuenta institucional buscando por Código Banner, Cédula o Pasaporte.
   El sistema envía un correo al email personal registrado con las cuentas asociadas.

2. **Cambiar** su contraseña de Active Directory mediante verificación OTP.
   El usuario recibe un código de 6 dígitos en su correo personal y lo usa para autenticar el cambio.

---

## Dónde está publicado

| Entorno | URL | Estado |
|---|---|---|
| Desarrollo | `https://app-recovery-devl.usfq.edu.ec` | Activo |
| Producción | Pendiente de definir | No publicado aún |

---

## Tecnología

| Capa | Tecnología | Versión |
|---|---|---|
| Framework UI | React | 19.2.4 |
| Build tool | Vite | 7.3.x |
| UI Components | MUI (Material UI) | 9.x |
| Formularios | React Final Form | 7.x |
| HTTP | Axios | 1.6.x |
| OAuth client | axios-oauth-client | 2.2.x |
| Routing | React Router DOM | 7.x |
| Alertas | SweetAlert2 | 11.x |
| Hosting | IIS — archivos estáticos (`dist/`) | Windows Server |
| Reverse proxy | HAProxy — terminación TLS | Existente |

---

## APIs externas que utiliza el frontend

El frontend llama directamente a tres servicios corporativos USFQ. No hay backend intermediario.

### 1. ActiveDirectory API (USFQ Account API)

| | Desarrollo | Producción |
|---|---|---|
| **Base URL** | `https://api-account-devl.usfq.edu.ec/api/` | `https://api-account.usfq.edu.ec/api/` |
| **Variable** | `VITE_API_GENERAL_ROOT` | `VITE_API_GENERAL_ROOT` |
| **Autenticación** | Bearer token (obtenido del Identity Server) | Bearer token |

Endpoints utilizados:

| Endpoint | Método | Propósito |
|---|---|---|
| `ActiveDirectory/GetADAccountByCodBanner` | GET | Buscar cuenta por Código Banner |
| `ActiveDirectory/GetADAccountByCedulaIdentidad` | GET | Buscar cuenta por Cédula |
| `ActiveDirectory/GetADAccountByCorreo` | GET | Buscar cuenta por correo institucional |
| `ActiveDirectory/GetRecoveryInfo` | GET | Restaurar sesión desde link `?rid=` |
| `ActiveDirectory/CreateRecoveryRequest` | POST | Registrar solicitud OTP y generar código |
| `ActiveDirectory/VerifyRecoveryCode` | POST | Verificar código OTP ingresado |
| `ActiveDirectory/ChangePassword` | POST | Cambiar contraseña en Active Directory |

Estos endpoints ya contienen toda la lógica de negocio necesaria (generación de OTP, almacenamiento, expiración, validación, cambio en AD).

### 2. OAuth Identity Service (USFQ)

| | Valor |
|---|---|
| **URL** | `https://wsidentity.usfq.edu.ec/ApiAuthentication/connect/token` |
| **Variable** | `VITE_API_TOKEN_BASE_URL` |
| **Flujo** | Client Credentials (`grant_type=client_credentials`) |
| **Propósito** | Obtener Bearer token para llamar a la Account API |

Implementado en `src/services/auth.jsx` usando `axios-oauth-client`.

### 3. Mail Service (USFQ)

| | Valor |
|---|---|
| **URL** | `https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail` |
| **Variable** | `VITE_MAIL_SEND_URL` |
| **Autenticación** | Bearer token separado (obtenido con `VITE_MAIL_CLIENT_SECRET`) |
| **Propósito** | Enviar correos de OTP y de recordatorio de cuenta |

Implementado en `src/services/mailService.js`.

---

## Flujo completo de recuperación de cuenta

### State machine (React)

El flujo vive en `src/containers/index.jsx`. La variable `step` controla el paso activo:

```
"identify"  (inicio)
  │
  ├─── tipoOperacion = "recordar"
  │       ├─ Buscar por Banner → GET GetADAccountByCodBanner
  │       ├─ Buscar por Cédula → GET GetADAccountByCedulaIdentidad
  │       ├─ Agrupar cuentas por correo personal
  │       ├─ Enviar correo recordatorio → mailService.sendMail
  │       └─ step → "success"
  │
  └─── tipoOperacion = "cambiar"
          ├─ Buscar correo → GET GetADAccountByCorreo
          ├─ Registrar OTP → POST CreateRecoveryRequest
          ├─ Enviar correo con código → mailService.sendMail
          └─ step → "recovery-otp"
                  │
                  ├─ Verificar código → POST VerifyRecoveryCode
                  └─ step → "recovery-newpass"
                          │
                          ├─ Cambiar contraseña → POST ChangePassword
                          └─ step → "final-success"
```

### Restauración de sesión

Si el usuario cierra el browser o hace clic en el link del correo:

```
URL con ?rid= → GET GetRecoveryInfo → restaurar step "recovery-otp"
localStorage recovery_session (si no expiró) → restaurar step "recovery-otp"
```

### Diagrama de secuencia — Cambio de contraseña

```mermaid
sequenceDiagram
    actor U as Usuario
    participant R as React
    participant AA as ActiveDirectory API
    participant IS as Identity Server
    participant MS as Mail Service

    U->>R: Ingresa correo institucional
    R->>IS: POST /connect/token (client_credentials)
    IS-->>R: Bearer token → sessionStorage
    R->>AA: GET GetADAccountByCorreo (Bearer)
    AA-->>R: datos de cuenta { ouPath, correoPersonal, ... }
    R->>AA: POST CreateRecoveryRequest { correo, OTP generado }
    AA-->>R: { recoveryId }
    R->>MS: POST SendMail (correo con OTP)
    MS-->>R: OK
    R->>R: setStep("recovery-otp") + localStorage recovery_session

    U->>R: Ingresa código OTP
    R->>AA: POST VerifyRecoveryCode { recoveryId, codigoOTP }
    AA-->>R: { isSuccessful: true }
    R->>R: setStep("recovery-newpass")

    U->>R: Ingresa nueva contraseña
    R->>AA: POST ChangePassword { recoveryId, newPassword, ouPath, ... }
    AA-->>R: { isSuccessful: true }
    R->>R: setStep("final-success")
    R->>R: localStorage.removeItem("recovery_session")
    R-->>U: "Contraseña actualizada"
```

---

## Estructura del proyecto

```
AppRecovery.Web/
├── public/
│   ├── images/           ← Logos USFQ (Logo-Blanco-USFQ.png, getsitelogo.png, ...)
│   └── web.config        ← Rewrite a index.html para SPA routing en IIS
├── src/
│   ├── containers/
│   │   └── index.jsx     ← Home — state machine completo, toda la lógica de flujo
│   ├── components/
│   │   ├── IdentifyForm.jsx       ← Formulario inicial (operación + documento)
│   │   ├── OTPVerificationForm.jsx ← Entrada de código OTP con timer
│   │   ├── NewPasswordForm.jsx    ← Nueva contraseña + confirmación
│   │   ├── SuccessView.jsx        ← Vista de cuenta recordada
│   │   ├── ErrorPage.jsx          ← Página de error genérica
│   │   └── PopUpAlert.jsx         ← Alertas modales internas
│   ├── services/
│   │   ├── apiService.jsx  ← Todas las llamadas a la Account API
│   │   ├── mailService.js  ← Envío de correos vía Mail Service USFQ
│   │   └── auth.jsx        ← Obtención de Bearer token OAuth
│   ├── config/
│   │   ├── appConfig.js        ← Lee VITE_* y exporta configuración tipada
│   │   └── emailTemplates.js   ← Plantillas HTML de correos (renderizadas en browser)
│   ├── routes/
│   │   └── index.jsx       ← Routing SPA (/ → /home)
│   └── styles/
│       └── theme.jsx       ← Tema MUI (colores, tipografía, bordes)
├── .env                    ← Variables de entorno (NO commitear)
├── .env.development        ← Override para desarrollo (NO commitear)
├── package.json
└── vite.config.js          ← Configuración Vite + proxies de desarrollo
```

---

## Variables de entorno

Todas las variables tienen prefijo `VITE_` — son bakeadas en el bundle JavaScript por Vite en tiempo de build. Son visibles para cualquier usuario en DevTools.

| Variable | Propósito | Sensibilidad |
|---|---|---|
| `VITE_API_GENERAL_ROOT` | URL base de la Account API | Ninguna — URL pública |
| `VITE_API_TOKEN_BASE_URL` | URL del Identity Server | Ninguna — URL pública |
| `VITE_API_TOKEN_CLIENT_ID` | Client ID OAuth | Baja — semi-público |
| `VITE_API_TOKEN_CLIENT_SECRET` | **Client Secret OAuth** | **⚠ Crítica — expuesto en bundle** |
| `VITE_ENABLE_BANNER/CEDULA/PASAPORTE` | Feature flags de tipos de documento | Ninguna |
| `VITE_OTP_EXPIRATION_MINUTES` | Minutos de expiración del OTP para el timer | Ninguna |
| `VITE_UI_*` | Branding: nombre, email, colores | Ninguna — información pública |
| `VITE_MAIL_CLIENT_ID` | Client ID para el servicio de correo | Baja — semi-público |
| `VITE_MAIL_CLIENT_SECRET` | **Client Secret del servicio de correo** | **⚠ Crítica — expuesto en bundle** |
| `VITE_MAIL_SEND_URL` | URL del Mail Service | Ninguna — URL pública |
| `VITE_MAIL_SCOPE / GRANT_TYPE` | Parámetros OAuth para correo | Ninguna |
| `VITE_MAIL_SISTEMA_SOLICITANTE` | Identificador del sistema en el correo | Ninguna |

---

## Decisiones arquitectónicas tomadas

### DEC-001 — Usar APIs corporativas USFQ como fuente única de verdad

**Fecha:** 2026-05-30  
**Decisión:** El frontend llama directamente a las APIs corporativas USFQ (`api-account-devl.usfq.edu.ec`). No se crea backend intermediario.  
**Razón:** Las APIs corporativas ya implementan toda la lógica necesaria (OTP, verificación, cambio en AD). Duplicar esta lógica en un backend local crea mantenimiento innecesario.  
**Consecuencia aceptada:** El `client_secret` OAuth permanece en el frontend como deuda técnica conocida hasta que se implemente un proxy (fuera del alcance actual).

### DEC-002 — Eliminar AppRecovery.Api del working tree

**Fecha:** 2026-05-30  
**Decisión:** El proyecto `AppRecovery.Api` (ASP.NET Core 10 Web API) fue eliminado del working tree. Se conserva como respaldo en:
- `C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip`
- Commit git `1e14343` (tag `baseline-pre-react-migration`)  

**Razón:** AppRecovery.Api nunca fue conectado al frontend en producción. Las APIs corporativas cubren la misma funcionalidad.  
**Restauración:** Ver `docs/decision-eliminar-apprecovery-api.md`.

### DEC-003 — No crear nuevos backends, proxies ni BFF

**Fecha:** 2026-05-30  
**Decisión:** No se creará ningún backend nuevo en el alcance actual.  
**Razón:** El objetivo es completar AppRecovery.Web como app estática. Los problemas de seguridad que requieren backend (client_secret expuesto) son deuda conocida documentada, no bloqueantes funcionales.

### DEC-004 — OTP generado en el cliente y almacenado por la API corporativa

**Decisión:** La API corporativa `CreateRecoveryRequest` recibe el código OTP como parámetro y lo almacena. La generación del OTP ocurre en el cliente (`Math.random()`).  
**Estado:** Deuda técnica conocida de severidad **Crítica** (ver hallazgo #3). El OTP es generado y conocido por el frontend que inicia la recuperación, por lo que quien controla ese navegador conoce el código sin necesidad de acceder al correo personal de la víctima, anulando el factor de posesión. La validación server-side (`VerifyRecoveryCode`) **no mitiga** este riesgo porque valida un secreto de origen cliente. `Math.random()` es un agravante (PRNG no criptográfico), no la causa principal.

---

## Deuda técnica conocida — no bloquea el proyecto actual

| # | Problema | Ubicación | Prioridad | Solución |
|---|---|---|---|---|
| 1 | `VITE_MAIL_CLIENT_SECRET` expuesto en bundle JS | `mailService.js:11` + `.env:26` | Crítica | Requiere proxy backend — fuera del alcance actual |
| 2 | `VITE_API_TOKEN_CLIENT_SECRET` expuesto en bundle JS | `auth.jsx:8` + `.env:7` | Crítica | Requiere proxy backend — fuera del alcance actual |
| 3 | OTP generado en el cliente (frontend) y conocido por quien inicia la recuperación | `containers/index.jsx:319,397` | Crítica | El frontend genera el OTP, lo envía a `CreateRecoveryRequest` y es el valor que valida `VerifyRecoveryCode`. Quien controla el navegador conoce el OTP sin acceder al correo → anula el factor de posesión. `Math.random()` es un agravante, no la causa. La validación server-side NO mitiga (valida un secreto de origen cliente) |
| 4 | `.env.production` no existe | Raíz de AppRecovery.Web | Alta | Crear antes del deploy a producción |
| 5 | IP hardcodeada `"127.0.0.1"` en payloads | `containers/index.jsx:323,401` | Baja | Solo afecta trazabilidad en la API corporativa |

---

## Respaldo de AppRecovery.Api

| Ubicación | Tipo | Contenido |
|---|---|---|
| `C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip` | ZIP local | Código fuente completo sin bin/obj |
| Commit `1e14343` (tag `baseline-pre-react-migration`) | Git | Estado completo del proyecto antes de la eliminación |

Para restaurar: ver `docs/decision-eliminar-apprecovery-api.md` sección "Cómo restaurar".

---

## Para futuros desarrolladores

### Cómo arrancar en desarrollo

```bash
cd AppRecovery.Web
npm install
cp .env.example .env          # Completar con valores reales
npm run dev                   # http://localhost:3000
```

### Cómo construir para producción

```bash
cd AppRecovery.Web
npm run build                 # Genera dist/
# Desplegar dist/ en IIS — el web.config ya está en public/
```

### Dónde está cada cosa

| Necesidad | Archivo |
|---|---|
| Agregar un nuevo paso al flujo | `src/containers/index.jsx` — agregar case al state machine |
| Cambiar una plantilla de correo | `src/config/emailTemplates.js` |
| Modificar el tema visual | `src/styles/theme.jsx` |
| Agregar un endpoint de API | `src/services/apiService.jsx` |
| Cambiar validaciones de formulario | Función `validate` dentro de cada componente |
| Modificar textos o branding | Variables `VITE_UI_*` en `.env` |

### Qué NO modificar sin análisis previo

- `src/services/auth.jsx` — afecta la autenticación de todas las llamadas a la Account API
- `src/services/mailService.js` — afecta el envío de correos OTP y recordatorios
- El interceptor de Axios en `src/services/apiService.jsx` (líneas 67-72)
- `public/web.config` — el rewrite a `index.html` es crítico para el routing SPA en IIS
