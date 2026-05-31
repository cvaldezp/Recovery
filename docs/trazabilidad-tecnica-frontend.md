# Trazabilidad Técnica — AppRecovery.Web (Frontend)

> **Objetivo:** seguir el camino de ejecución completo de AppRecovery.Web sin abrir el código.
> **Método:** basado en lectura del código real (no suposiciones). Cada paso cita `archivo:línea` y nombres reales de métodos, componentes y endpoints.
> **Fecha de análisis:** 2026-05-30 · **Versión package.json:** `app-recovery-web@3.0.0`
> Lo no verificable se marca explícitamente como **`(por confirmar)`**. Ver §11 (Observaciones técnicas) y §12 (Apéndice "por confirmar").

---

## 0. Convenciones y envoltura de respuesta de la API

Todas las llamadas a la Account API devuelven `response.data` con esta envoltura (observada en el uso del container):

```jsonc
{
  "isSuccessful": true,          // bandera que SIEMPRE se valida antes de usar result
  "result": { ... } | [ ... ],   // payload útil (objeto o lista según endpoint)
  "errorMessages": ["..."]       // mensajes de error de la API (se muestran al usuario)
}
```

Regla de oro respetada en todo el código: **nunca se usa `result` sin antes comprobar `isSuccessful`**.

---

## 1. Punto de entrada de la aplicación

| Orden | Archivo | Qué hace |
|---|---|---|
| 1 | `index.html:14` | Carga el módulo ES `‹script type="module" src="/src/main.jsx"›` sobre el `‹div id="root"›` (`index.html:13`). |
| 2 | `src/main.jsx:6-10` | `ReactDOM.createRoot(...).render(‹React.StrictMode›‹App /›)`. **StrictMode duplica los efectos en desarrollo** (relevante para §11.4). |
| 3 | `src/App.jsx:9-33` | Componente raíz `App`. Monta `ThemeProvider` (tema de `styles/theme`) → `BrowserRouter` → `CssBaseline` → `RoutesApp`. Además dispara la inicialización del token (§2). |
| 4 | `src/routes/index.jsx:12-31` | `RoutesApp`: si `pathname === "/"` redirige a `/home` (`routes/index.jsx:19-21`). Rutas: `/home` → `‹Home /›`; `*` → `‹ErrorPage /›`. |

**Ruta efectiva única:** `/home`, renderizada por `Home` (`src/containers/index.jsx:28`). Cualquier otra ruta cae en `ErrorPage` (404).

> **`(por confirmar)`** En `routes/index.jsx:14-16` se declaran `navigate`, `location` y `token`, pero `navigate` y `token` **no se usan** (código muerto menor — ver §11.6).

---

## 2. Flujo de inicialización

### 2.1 Orden real de ejecución

1. **Render inicial:** `App` se renderiza y monta `RoutesApp` → `Home`.
2. **Efectos de `Home` (hijo)** se ejecutan **antes** que el efecto de `App` (padre), porque en React los `useEffect` corren de abajo hacia arriba. Esto es clave: ver §11.4 (acoplamiento de orden con el token).
3. **Efecto de `App`** (`App.jsx:10-23`) se ejecuta al final.

### 2.2 Obtención del token de la Account API

- **Disparador:** `App.jsx:10` `useEffect(() => { fetchUserSession() }, [])`.
- **Método:** `fetchUserSession` (`App.jsx:11`) llama `await getRefreshToken().catch(() => {})`.
  - `getRefreshToken` es el `default export` de `src/services/auth.jsx:10`, que en realidad es **`getClientCredentials`** = `clientCredentials(axios.create(), VITE_API_TOKEN_BASE_URL, VITE_API_TOKEN_CLIENT_ID, VITE_API_TOKEN_CLIENT_SECRET)` (`auth.jsx:4-9`), de la librería `axios-oauth-client`. Flujo OAuth **Client Credentials**.
  - **Nombre engañoso:** se importa como `getRefreshToken` pero **no es un refresh token**, es client_credentials (§11.7).
- **Dónde se guarda:** `sessionStorage.setItem("ACCESS_TOKEN", auth?.access_token)` (`App.jsx:14`).
- **Cómo se usa después:** el interceptor global de Axios (`apiService.jsx:67-72`) lee `sessionStorage.getItem("ACCESS_TOKEN")` y lo inyecta como `Authorization: Bearer ‹token›` en **toda** petición del `axios` global.

### 2.3 Qué pasa si falla

- `getRefreshToken().catch(() => {})` (`App.jsx:13`) **traga el error silenciosamente** y devuelve `undefined`.
- Luego `sessionStorage.setItem("ACCESS_TOKEN", auth?.access_token)` con `auth` indefinido guarda el **string `"undefined"`** en `ACCESS_TOKEN` (§11.3 — riesgo de cabecera `Bearer undefined`).
- El `try/catch` externo (`App.jsx:15-20`) solo registra en consola y, en `DEV`, el detalle del error.

### 2.4 Carga de configuración (en paralelo, dentro de `Home`)

- `Home` arranca con `loading = true` (`containers/index.jsx:30`) y muestra un `CircularProgress` (`containers/index.jsx:487-499`).
- `useEffect` (`containers/index.jsx:212-232`) llama `apiService.getConfig()` → que **no llama al backend**: devuelve el objeto local `appConfig` (`apiService.jsx:7-10`, `config/appConfig.js`).
- En caso de error, muestra un `Swal.fire` de "Error de conexión" (`containers/index.jsx:221-226`). Al final `setLoading(false)`.

---

## 3. Flujo "Recordar cuenta"

**Componente inicial:** `IdentifyForm` (`components/IdentifyForm.jsx`), renderizado en `step === "identify"` (`containers/index.jsx:609-613`).
**Método del container:** `handleIdentifySubmit` (`containers/index.jsx:245`), rama `values.tipoOperacion === "recordar"` (`containers/index.jsx:247`).

### 3.1 Paso a paso

| # | Acción | Código |
|---|---|---|
| 1 | El usuario elige "No recuerdo mi cuenta institucional" y un tipo de documento. Validación de formato (Banner 8 díg., Cédula 10 díg., Pasaporte ≥5) | `IdentifyForm.jsx:17-45` |
| 2 | Según `tipoDocumento` se llama `apiService.getByBanner` / `getByCedula` / `getByPasaporte` | `containers/index.jsx:249-255` |
| 3 | Endpoint externo (Banner): `GET ActiveDirectory/GetADAccountByCodBanner?codBanner=` | `apiService.jsx:13-18` |
| 3' | Endpoint externo (Cédula): `GET ActiveDirectory/GetADAccountByCedulaIdentidad?cedulaIdentidad=` | `apiService.jsx:20-25` |
| 3'' | (Pasaporte) `getByPasaporte` está **comentado/stub**: devuelve `{ isSuccessful:false, result:[] }` → siempre "no encontrado" (§11.1) | `apiService.jsx:27-34` |
| 4 | `accounts = response?.result || []`. Si vacío → `showAlert(...)` "Información no encontrada" y `return` | `containers/index.jsx:257-268` |
| 5 | Agrupa cuentas por `customExternalEmailAddress` (correo personal) en `groups` | `containers/index.jsx:274-281` |
| 6 | Por cada correo personal, arma `‹ul›` HTML y llama `mailService.sendMail(email, "Recordatorio de Cuenta Institucional", "recordarCuenta", { Cuentas })` | `containers/index.jsx:290-303` |
| 7 | `setMaskedEmails(...)` con correos enmascarados y `setStep("success")` | `containers/index.jsx:305-306` |

### 3.2 Payload de correo enviado (`mailService.sendMail`)

- Obtiene token de correo (`getAccessToken`, §7.3), renderiza plantilla `recordarCuenta` dentro de `base` (`emailTemplates.js:58-64, 2-57`) y hace `POST VITE_MAIL_SEND_URL` con:
  ```jsonc
  { "to": ["correo@personal"], "cc": [], "cco": [], "asunto": "Recordatorio de Cuenta Institucional",
    "body": "‹HTML en Base64›", "sistema_solicitante": "account", "estado": "A" }
  ```
  (`mailService.js:47-62`)

### 3.3 Respuesta esperada y resultado en UI

- `getByBanner/Cedula` → `{ isSuccessful, result:[cuentas] }`. Cada cuenta usa `customExternalEmailAddress`, `email`, `mailNickname`.
- **Pantalla final:** `SuccessView` (`components/SuccessView.jsx`), renderizado en `step === "success"` (`containers/index.jsx:615-621`). Muestra los correos enmascarados y un botón "Regresar al inicio" (`onBack` → `setStep("identify")`).

---

## 4. Flujo "Cambiar contraseña"

**Componente inicial:** `IdentifyForm` (rama "Cambiar mi contraseña" → campo correo institucional, `IdentifyForm.jsx:101-120`).
**Método del container:** `handleIdentifySubmit`, rama `else` (`containers/index.jsx:307-365`).

### 4.1 Búsqueda de cuenta por correo

| # | Acción | Código |
|---|---|---|
| 1 | `apiService.getByCorreo(values.correo)` → `GET ActiveDirectory/GetADAccountByCorreo?correo=` | `containers/index.jsx:309` · `apiService.jsx:36-41` |
| 2 | `account = Array.isArray(result) ? result[0] : result`. Si no hay cuenta → `showAlert(...)` y `return` | `containers/index.jsx:311-316` |

### 4.2 Generación del OTP (cliente)

- `const otpCode = Math.floor(100000 + Math.random() * 900000).toString()` (`containers/index.jsx:319`).
- ⚠️ **El OTP lo genera el frontend con `Math.random()`** — riesgo **Crítico** (§11.2 y deuda técnica #3 del proyecto).

### 4.3 `CreateRecoveryRequest`

- `apiService.createRecoveryRequest(payload)` → `POST ActiveDirectory/CreateRecoveryRequest` (`apiService.jsx:50-53`).
- **Payload enviado** (`containers/index.jsx:323-333`):
  ```jsonc
  { "CodBanner": account.customBannerID, "UserName": account.mailNickname|userName,
    "Email": account.customExternalEmailAddress|email, "Code": otpCode,
    "AccountType": account.accountType, "ExpirationMinutes": ‹VITE_OTP_EXPIRATION_MINUTES|15›,
    "OuPath": account.ouPath, "Ip": "127.0.0.1", "UserAgent": navigator.userAgent }
  ```
  - `Ip` está **hardcodeada a "127.0.0.1"** (§11.2, deuda #5).
- **Respuesta esperada:** `{ isSuccessful, result }` donde `result` = **`recoveryId`** (`containers/index.jsx:340`). Si `!isSuccessful` → `showAlert` y `return` (`:335-338`).

### 4.4 Envío del correo con el código

- Construye `recoveryLink = ‹origin›‹pathname›?rid=‹recoveryId›` (`containers/index.jsx:343`).
- `setOtpTimer(expirationSeconds)` (`:346-347`).
- `mailService.sendMail(correo, "Código de Verificación - USFQ", "recoveryCode", { Codigo: otpCode, Enlace: recoveryLink })` (`:350-358`). Plantilla `recoveryCode` (`emailTemplates.js:65-79`) — muestra el código y un botón "Continuar Recuperación" hacia el `Enlace`.
- Estado: `setRecoveryId`, `setRecoveryMaskedEmail`, `setCurrentAccount(account)`, `setOuPath`, `setStep("recovery-otp")` (`:360-364`).

### 4.5 Validación del OTP

- **Componente:** `OTPVerificationForm` (`step === "recovery-otp"`, `containers/index.jsx:623-633`).
- **Método:** `handleVerifyOTP(values)` (`containers/index.jsx:373`).
- `apiService.verifyCode({ RecoveryId: recoveryId, CodigoOTP: values.codigoOTP })` → `POST ActiveDirectory/VerifyRecoveryCode` (`apiService.jsx:55-58`).
- Respuesta `{ isSuccessful }`. Si OK → `setStep("recovery-newpass")` (`:385`); si no → `showAlert("Código incorrecto.")`.

### 4.6 Cambio de contraseña

- **Componente:** `NewPasswordForm` (`step === "recovery-newpass"`, `containers/index.jsx:635-637`).
- Validación de contraseña: mín. 16, mayúscula, minúscula, número (`NewPasswordForm.jsx:27-42`). **El carácter especial se muestra como requisito visual pero NO se valida** (§11.9).
- **Método:** `handleSetPassword(values)` (`containers/index.jsx:444`).
- `apiService.setPassword(payload)` → `POST ActiveDirectory/ChangePassword` (`apiService.jsx:60-64`).
- **Payload** (`containers/index.jsx:446-458`):
  ```jsonc
  { "RecoveryId": recoveryId, "CodBanner": currentAccount.customBannerID,
    "UserName": currentAccount.mailNickname|userName, "NewPassword": values.newPassword,
    "UsuarioRealiza": "‹mailNickname› - AppRecovery" | "AppRecovery",
    "Observaciones": "Recuperación de contraseña mediante Portal Recovery - OTP", "OUPath": ouPath }
  ```
- Respuesta `{ isSuccessful }`. Si OK → `setStep("final-success")` (`:465`).

### 4.7 Pantalla final

- Bloque inline `step === "final-success"` (`containers/index.jsx:639-669`): "¡Contraseña Actualizada!", botón "Ir al Portal Académico" (`config?.ui?.portalUrl` → **siempre fallback** a SharePoint, §11.8) y "Regresar al inicio" (`setStep("identify")`).
- El `useEffect` de persistencia borra `recovery_session` al entrar en `final-success` (`containers/index.jsx:128-130`).

---

## 5. Flujo "Recuperar sesión desde enlace `?rid=`"

- **Dónde se detecta:** `useEffect` de montaje en `Home` (`containers/index.jsx:53-115`). Lee `rid` de `new URLSearchParams(window.location.search).get("rid")` (`:54-55`).
- **Método que llama:** `apiService.getRecoveryInfo(rid)` → `GET ActiveDirectory/GetRecoveryInfo?recoveryId=` (`:61` · `apiService.jsx:43-48`).
- **Datos que restaura** (mapeo tolerante a mayúsculas, `:71-84`): `recoveryId`, `recoveryMaskedEmail` (de `email`), `otpTimer` (de `minutesRemaining*60`), `ouPath`, y `currentAccount` = `{ customBannerID, mailNickname, customExternalEmailAddress, accountType, ouPath }`.
- Si `isSuccessful` → `setStep("recovery-otp")` y limpia el `?rid=` de la URL con `window.history.replaceState` (`:86-87`).
- **Si falla:** `.catch` registra `"[Recovery] No se pudo restaurar la sesión desde el enlace."` (`:90-95`). **No cambia el `step`** → el usuario permanece en `identify` (no hay feedback visual de fallo, solo consola — §11.10).
- **Fallback sin `rid`:** si existe `localStorage.recovery_session` y no expiró (`expiryTimestamp > now`), restaura desde ahí y entra en `recovery-otp`; si expiró, lo elimina (`:96-114`).

---

## 6. Flujo "Reenviar código OTP"

- **Componente que dispara:** `OTPVerificationForm`. El enlace "Reenviar código ahora" aparece cuando `countdown` (cuenta interna de 60s, `OTPVerificationForm.jsx:16,22-32`) llega a 0; `handleResend` (`OTPVerificationForm.jsx:47-61`) invoca `onResend(recoveryId)`.
- **Método del container:** `handleResendOTP` (`containers/index.jsx:393`).
- **Datos reutilizados:** `currentAccount` (del estado). Si no existe → `return` (`:395`).
- **Genera un nuevo OTP** con `Math.random()` (`:397`) y llama `apiService.createRecoveryRequest({...})` con los mismos campos que §4.3 pero tomados de `currentAccount` (`:400-410`).
- Recibe un **nuevo `recoveryId`** (`:417`), reinicia `otpTimer` (`:424-425`) y envía correo `mailService.sendMail(correo, "Nuevo Código de Verificación - USFQ", "recoveryCode", { Codigo, Enlace })` (`:427-435`).
- Feedback: `showAlert("Se ha enviado un nuevo código...", "success")` (`:437`).

> **Duplicación:** §4.3–4.4 y §6 comparten la misma lógica (generar OTP → `createRecoveryRequest` → `sendMail`). Ver §11.5.

---

## 7. Servicios involucrados

### 7.1 `src/services/apiService.jsx`
- Objeto `apiService` con métodos: `getConfig`, `getByBanner`, `getByCedula`, `getByPasaporte` (stub), `getByCorreo`, `getRecoveryInfo`, `createRecoveryRequest`, `verifyCode`, `setPassword`.
- Todas usan el `axios` **global** con base `VITE_API_GENERAL_ROOT`.
- **Interceptor de request** (`apiService.jsx:67-72`): inyecta `Authorization: Bearer ‹sessionStorage.ACCESS_TOKEN›` en cada petición del axios global. **Este es el único "axiosHandler" que existe** (§7.4).

### 7.2 `src/services/auth.jsx`
- Exporta `getClientCredentials` (importado como `getRefreshToken` en `App.jsx`). Configura el cliente OAuth Client Credentials para la Account API. 11 líneas, sin lógica adicional.

### 7.3 `src/services/mailService.js`
- Instancia **separada** `mailAxios = axios.create()` (`:4`) → **no** pasa por el interceptor global (token de correo independiente).
- `getAccessToken()` (`:8-35`): `POST VITE_API_TOKEN_BASE_URL` (form-urlencoded) con `VITE_MAIL_CLIENT_ID/SECRET/GRANT_TYPE/SCOPE`; devuelve `access_token`. Token **no se cachea**: se pide en cada `sendMail`.
- `sendMail(to, subject, templateName, data)` (`:37-71`): renderiza plantilla, codifica el HTML en Base64 (`btoa(unescape(encodeURIComponent(...)))`, `:52`) y hace `POST VITE_MAIL_SEND_URL` con Bearer del token de correo.

### 7.4 `axiosHandler.jsx` — **NO EXISTE**
- Referenciado en `CLAUDE.md` y `docs/arquitectura-actual.md`, pero **no hay ningún archivo `axios*` en `src/`** (verificado). La funcionalidad de "handler" (interceptor Bearer) vive embebida en `apiService.jsx:67-72`. Ver §12.

### 7.5 `src/config/appConfig.js`
- Exporta `appConfig = { documentTypes:{enableBanner,enableCedula,enablePasaporte}, ui:{fullName,shortName,supportEmail,styles:{primaryColor,secondaryColor}} }` desde variables `VITE_*` con defaults.
- ⚠️ La clave es `documentTypes`, pero `IdentifyForm` lee `documentTypeSettings` → desajuste (§11.8).

---

## 8. Tabla de endpoints externos

### 8.1 Account API — base `VITE_API_GENERAL_ROOT`

| HTTP | Endpoint | Archivo · método | Payload / params | Respuesta esperada | Uso de la respuesta |
|---|---|---|---|---|---|
| GET | `ActiveDirectory/GetADAccountByCodBanner` | `apiService.jsx:13` · `getByBanner` | `?codBanner=` | `{ isSuccessful, result:[] }` | Agrupar cuentas → correos recordatorio (§3) |
| GET | `ActiveDirectory/GetADAccountByCedulaIdentidad` | `apiService.jsx:20` · `getByCedula` | `?cedulaIdentidad=` | `{ isSuccessful, result:[] }` | Idem §3 |
| GET | *(`GetADAccountByPasaporte`)* | `apiService.jsx:27` · `getByPasaporte` | — (**stub comentado**) | `{ isSuccessful:false, result:[] }` | Siempre "no encontrado" (§11.1) |
| GET | `ActiveDirectory/GetADAccountByCorreo` | `apiService.jsx:36` · `getByCorreo` | `?correo=` | `{ isSuccessful, result }` (obj o lista) | Tomar `account` para cambiar contraseña (§4) |
| GET | `ActiveDirectory/GetRecoveryInfo` | `apiService.jsx:43` · `getRecoveryInfo` | `?recoveryId=` | `{ isSuccessful, result:{ email, minutesRemaining, codBanner, userName, accountType, ouPath } }` | Restaurar sesión desde `?rid=` (§5) |
| POST | `ActiveDirectory/CreateRecoveryRequest` | `apiService.jsx:50` · `createRecoveryRequest` | `{ CodBanner, UserName, Email, Code, AccountType, ExpirationMinutes, OuPath, Ip, UserAgent }` | `{ isSuccessful, result:‹recoveryId› }` | Guardar `recoveryId`, enviar OTP (§4.3, §6) |
| POST | `ActiveDirectory/VerifyRecoveryCode` | `apiService.jsx:55` · `verifyCode` | `{ RecoveryId, CodigoOTP }` | `{ isSuccessful }` | Avanzar a `recovery-newpass` (§4.5) |
| POST | `ActiveDirectory/ChangePassword` | `apiService.jsx:60` · `setPassword` | `{ RecoveryId, CodBanner, UserName, NewPassword, UsuarioRealiza, Observaciones, OUPath }` | `{ isSuccessful }` | Avanzar a `final-success` (§4.6) |

### 8.2 Identity Server + Mail Service

| HTTP | Endpoint (var) | Archivo · método | Payload | Respuesta | Uso |
|---|---|---|---|---|---|
| POST | `VITE_API_TOKEN_BASE_URL` (Account) | `App.jsx` ← `auth.jsx` · `getClientCredentials` | client_credentials (id/secret) | `{ access_token }` | `sessionStorage.ACCESS_TOKEN` → interceptor |
| POST | `VITE_API_TOKEN_BASE_URL` (Mail) | `mailService.js:16` · `getAccessToken` | urlencoded `client_id, client_secret, grant_type, scope` | `{ access_token }` | Bearer para enviar correo |
| POST | `VITE_MAIL_SEND_URL` | `mailService.js:57` · `sendMail` | `{ to, cc, cco, asunto, body(Base64), sistema_solicitante, estado }` | `response.data` | Entregar correo OTP/recordatorio |

---

## 9. Tabla de estados del container (`step`)

Estado inicial: `"identify"` (`containers/index.jsx:31`). El `step` decide qué se renderiza dentro de la tarjeta (`containers/index.jsx:608-670`).

| `step` | Componente renderizado | Cómo se llega | Transición de salida | Pantalla que ve el usuario |
|---|---|---|---|---|
| `identify` | `IdentifyForm` (`:611`) | Inicial / "Regresar" / `handleCancelRecovery` (`:481`) | `recordar`→`success`; `cambiar`→`recovery-otp` | Formulario "Autoservicio de Cuentas" |
| `success` | `SuccessView` (`:616`) | `handleIdentifySubmit` recordar OK (`:306`) | `onBack` → `identify` (`:619`) | "¡Correo enviado!" + correos enmascarados |
| `recovery-otp` | `OTPVerificationForm` (`:624`) | `cambiar` OK (`:364`), restore `?rid=` (`:86`) o `localStorage` (`:109`) | `handleVerifyOTP` OK → `recovery-newpass` (`:385`); `onCancel` → `identify` | "Verifica tu Identidad" + 6 casillas + timer |
| `recovery-newpass` | `NewPasswordForm` (`:636`) | `handleVerifyOTP` OK (`:385`) | `handleSetPassword` OK → `final-success` (`:465`) | "Nueva Contraseña" + requisitos |
| `final-success` | Bloque inline (`:639-669`) | `handleSetPassword` OK (`:465`) | Botón → `identify` (`:664`) | "¡Contraseña Actualizada!" |

> **Estado "error":** **no existe** un `step === "error"` en el state machine. Los errores se muestran como **overlay** (`PopUpAlert`/`Swal`) vía `showAlert` (`containers/index.jsx:45-50`) sin cambiar de `step`. La página `ErrorPage` es **a nivel de routing** (ruta `*`, `routes/index.jsx:27`), no un estado del container. **`(por confirmar)`** si se desea un estado de error explícito.

---

## 10. Diagramas Mermaid

### 10.1 Arranque general

```mermaid
flowchart TD
    A["index.html<br/>script src=/src/main.jsx"] --> B["main.jsx<br/>ReactDOM.createRoot().render(App)"]
    B --> C["App.jsx<br/>ThemeProvider › BrowserRouter › RoutesApp"]
    C --> D{"RoutesApp<br/>pathname === '/' ?"}
    D -->|sí| E["Navigate to /home"]
    D -->|/home| F["Home (containers/index.jsx)"]
    D -->|otra ruta| G["ErrorPage (404)"]
    C -. "useEffect (corre al final)" .-> H["fetchUserSession()<br/>getRefreshToken() = getClientCredentials"]
    H --> I["sessionStorage.ACCESS_TOKEN"]
    F -. "useEffect (corre primero)" .-> J["loadConfig() → apiService.getConfig() (appConfig local)"]
    F -. "useEffect montaje" .-> K["restaurar sesión (?rid / localStorage)"]
```

### 10.2 Flujo "Recordar cuenta"

```mermaid
sequenceDiagram
    actor U as Usuario
    participant IF as IdentifyForm
    participant H as Home.handleIdentifySubmit
    participant API as apiService
    participant AA as Account API
    participant MS as mailService
    U->>IF: tipoOperacion=recordar + documento
    IF->>H: onSubmit(values)
    H->>API: getByBanner/getByCedula
    API->>AA: GET GetADAccountByCodBanner / GetADAccountByCedulaIdentidad
    AA-->>API: { isSuccessful, result:[cuentas] }
    H->>H: agrupar por customExternalEmailAddress
    loop por cada correo personal
        H->>MS: sendMail(correo, "Recordatorio...", "recordarCuenta", {Cuentas})
        MS->>AA: (token) + POST VITE_MAIL_SEND_URL
    end
    H->>H: setMaskedEmails() + setStep("success")
    H-->>U: SuccessView "¡Correo enviado!"
```

### 10.3 Flujo "Cambiar contraseña"

```mermaid
sequenceDiagram
    actor U as Usuario
    participant H as Home
    participant API as apiService
    participant AA as Account API
    participant MS as mailService
    U->>H: tipoOperacion=cambiar + correo
    H->>API: getByCorreo(correo)
    API->>AA: GET GetADAccountByCorreo
    AA-->>API: { isSuccessful, result:account }
    H->>H: otpCode = Math.random() (cliente)
    H->>API: createRecoveryRequest({...,Code:otpCode,Ip:"127.0.0.1"})
    API->>AA: POST CreateRecoveryRequest
    AA-->>API: { isSuccessful, result: recoveryId }
    H->>MS: sendMail(correo,"Código...","recoveryCode",{Codigo,Enlace})
    H->>H: setStep("recovery-otp")
    U->>H: handleVerifyOTP(codigoOTP)
    H->>API: verifyCode({RecoveryId,CodigoOTP})
    API->>AA: POST VerifyRecoveryCode
    AA-->>API: { isSuccessful }
    H->>H: setStep("recovery-newpass")
    U->>H: handleSetPassword(newPassword)
    H->>API: setPassword({RecoveryId,...,NewPassword,OUPath})
    API->>AA: POST ChangePassword
    AA-->>API: { isSuccessful }
    H->>H: setStep("final-success")
    H-->>U: "¡Contraseña Actualizada!"
```

### 10.4 Flujo "Recuperar sesión por `?rid=`"

```mermaid
flowchart TD
    A["Home useEffect montaje"] --> B{"URLSearchParams.get('rid')?"}
    B -->|sí| C["apiService.getRecoveryInfo(rid)<br/>GET GetRecoveryInfo"]
    C --> D{"isSuccessful?"}
    D -->|sí| E["restaurar recoveryId, maskedEmail,<br/>otpTimer, ouPath, currentAccount"]
    E --> F["setStep('recovery-otp')<br/>history.replaceState (limpia ?rid)"]
    D -->|no / catch| G["console.error — NO cambia step<br/>(usuario queda en identify)"]
    B -->|no| H{"localStorage.recovery_session<br/>expiryTimestamp > now?"}
    H -->|sí| E
    H -->|no| I["removeItem('recovery_session')"]
```

### 10.5 Flujo "Reenviar OTP"

```mermaid
sequenceDiagram
    actor U as Usuario
    participant OTP as OTPVerificationForm
    participant H as Home.handleResendOTP
    participant API as apiService
    participant AA as Account API
    participant MS as mailService
    U->>OTP: countdown=0 → "Reenviar código ahora"
    OTP->>H: onResend(recoveryId)
    H->>H: if(!currentAccount) return
    H->>H: otpCode = Math.random()
    H->>API: createRecoveryRequest({...desde currentAccount})
    API->>AA: POST CreateRecoveryRequest
    AA-->>API: { isSuccessful, result: nuevo recoveryId }
    H->>H: setRecoveryId(nuevo) + reiniciar otpTimer
    H->>MS: sendMail(correo,"Nuevo Código...","recoveryCode",{Codigo,Enlace})
    H-->>U: showAlert("Se ha enviado un nuevo código...","success")
```

---

## 11. Observaciones técnicas

Hallazgos detectados durante el recorrido del código. Severidad indicada cuando aplica.

### 11.1 Código muerto — `getByPasaporte` (stub)
`apiService.jsx:27-34`: el cuerpo real está comentado; siempre devuelve `{ isSuccessful:false, result:[] }`. Seleccionar "Pasaporte" en recordar cuenta → siempre "no encontrado". **Funcionalidad incompleta, no rota.**

### 11.2 Seguridad — OTP generado en el cliente · **Crítica**
`containers/index.jsx:319` y `:397`: el OTP se genera con `Math.random()` en el frontend, se envía en `Code` a `CreateRecoveryRequest` y es el valor que valida `VerifyRecoveryCode`. **Quien controla el navegador conoce el OTP sin acceder al correo → anula el factor de posesión.** `Math.random()` (PRNG no criptográfico) es un agravante, no la causa. La validación server-side **no mitiga** (valida un secreto de origen cliente). Coincide con la deuda técnica #3 del proyecto. Además, `Ip:"127.0.0.1"` hardcodeada (`:331,408`, deuda #5).

### 11.3 Seguridad/robustez — `ACCESS_TOKEN = "undefined"` ante fallo de token
`App.jsx:13-14`: si `getRefreshToken()` falla, `.catch(()=>{})` devuelve `undefined` y se guarda el string `"undefined"` en `ACCESS_TOKEN`. El interceptor (`apiService.jsx:68`) enviará `Authorization: Bearer undefined`. **`(por confirmar)`** comportamiento del servidor ante ese header.

### 11.4 Acoplamiento de orden — token vs. primeras llamadas API
Los `useEffect` de `Home` (hijo) corren **antes** que el de `App` (padre) en React. La restauración por `?rid=` (`containers/index.jsx:61`) llama `getRecoveryInfo` en el montaje de `Home`, **antes** de que `App` haya solicitado/guardado el token (`App.jsx:14`). Riesgo de `Bearer null/undefined` en esa primera llamada. Agravado por `StrictMode` (doble montaje en DEV). **`(por confirmar)`** con pruebas en runtime. **Acoplamiento temporal fuerte e implícito.**

### 11.5 Duplicación de lógica — generación OTP + envío
`handleIdentifySubmit` rama cambiar (`:318-358`) y `handleResendOTP` (`:397-435`) repiten: generar OTP, `createRecoveryRequest` con el mismo payload, `sendMail` con plantilla `recoveryCode`. Candidato a extraer a una función única (p. ej. `requestOtp(account)`).

### 11.6 Código muerto — variables sin uso en `RoutesApp`
`routes/index.jsx:14-16`: `navigate` y `token` se declaran y no se usan. El comentario `:13` describe un useEffect inexistente.

### 11.7 Nombre engañoso — `getRefreshToken`
`App.jsx:6` importa el default de `auth.jsx` como `getRefreshToken`, pero es **Client Credentials**, no refresh token. Riesgo de confusión de mantenimiento.

### 11.8 Discrepancia de configuración — `documentTypes` vs `documentTypeSettings` · y `portalUrl`
- `appConfig.js:2` expone `documentTypes`, pero `IdentifyForm.jsx:144-146` lee `config?.documentTypeSettings?.enable*`. La clave **nunca coincide**, así que siempre se usan los defaults del `?? true/true/false`. **Las feature flags `VITE_ENABLE_*` no tienen efecto en el dropdown.** Además, en el container la validación de OTP/UI usa `config?.ui?.styles?.primaryColor` correctamente, pero `config?.ui?.portalUrl` (`:656`) **no existe** en `appConfig` → siempre cae al fallback SharePoint.

### 11.9 Discrepancia UX — requisito de contraseña mostrado pero no validado
`NewPasswordForm.jsx`: `getRequirements` (`:44-50`) muestra "Un carácter especial" como requisito, pero `validate` (`:27-42`) **no lo exige**. Una contraseña sin carácter especial pasa la validación pese a mostrarse el ítem.

### 11.10 UX — fallo silencioso al restaurar por `?rid=`
`containers/index.jsx:90-95`: si `getRecoveryInfo` falla, solo se registra en consola; el usuario queda en `identify` sin mensaje. Considerar `showAlert`.

### 11.11 Tema duplicado — `createTheme` no usado en el container
`containers/index.jsx:146-210`: `Home` construye un `theme` con `useMemo(createTheme(...))`, pero el JSX devuelto (`:501`) **no** lo envuelve en `‹ThemeProvider›` ni lo referencia. El tema efectivo proviene del `ThemeProvider` de `App.jsx:26`. → `theme` local y los imports `ThemeProvider/createTheme/CssBaseline` del container son **código muerto**. (Nota: `OTPVerificationForm.jsx:13` sí importa `theme` desde `styles/theme` directamente.)

### 11.12 Dos sistemas de token independientes
Account API (interceptor global, `apiService.jsx:67-72`, token en `sessionStorage`) y Mail Service (`mailAxios` propio, token por envío, sin cache). Es intencional y correcto, pero conviene documentarlo: `mailAxios` **no** recibe el Bearer del interceptor global.

### 11.13 Estilos Bootstrap sin efecto en `ErrorPage`
`ErrorPage.jsx:11-12`: usa clases Bootstrap (`display-1`, `fw-bold`, `text-center`) y un import `IoHome` sin uso. El proyecto usa MUI; sin Bootstrap cargado, esas clases no aplican. Cosmético.

---

## 12. Apéndice — elementos "por confirmar" / discrepancias

| # | Elemento | Estado |
|---|---|---|
| 1 | `axiosHandler.jsx` | **No existe** en `src/`. Documentado en CLAUDE.md/arquitectura. El interceptor real está en `apiService.jsx:67-72`. Recomendado corregir esos docs. |
| 2 | `step === "error"` | No existe en el state machine; errores vía overlay. `ErrorPage` es ruta `*`. |
| 3 | Comportamiento de `Bearer undefined`/`null` | Server-side, no verificable desde el frontend (§11.3, §11.4). |
| 4 | Race token vs. primeras llamadas | Inferido por orden de efectos React; **confirmar en runtime** (§11.4). |
| 5 | `config.portalUrl` y `config.documentTypeSettings` | Claves leídas que no existen en `appConfig` (§11.8). |

---

## Referencias rápidas de archivos

| Archivo | Líneas | Rol |
|---|---|---|
| `index.html` | 16 | Punto de entrada HTML |
| `src/main.jsx` | 10 | Bootstrap React |
| `src/App.jsx` | 35 | Raíz: tema, router, init token |
| `src/routes/index.jsx` | 31 | Routing SPA (`/home`, `*`) |
| `src/containers/index.jsx` | 721 | State machine + toda la lógica de flujo |
| `src/services/apiService.jsx` | 74 | Account API + interceptor Bearer |
| `src/services/auth.jsx` | 10 | Token OAuth Client Credentials |
| `src/services/mailService.js` | 72 | Token de correo + envío |
| `src/config/appConfig.js` | 16 | Configuración local (`VITE_*`) |
| `src/config/emailTemplates.js` | 92 | Plantillas HTML + `renderTemplate` |
| `src/components/IdentifyForm.jsx` | 242 | Formulario inicial |
| `src/components/OTPVerificationForm.jsx` | 298 | Entrada OTP + reenvío |
| `src/components/NewPasswordForm.jsx` | 151 | Nueva contraseña |
| `src/components/SuccessView.jsx` | 70 | Vista recordar OK |
| `src/components/ErrorPage.jsx` | 31 | 404 a nivel routing |
| `src/components/PopUpAlert.jsx` | 217 | Alertas modales (SweetAlert2) |
