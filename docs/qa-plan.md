# Plan de QA — AppRecovery.Web

> **Rol:** QA Senior. **Fecha:** 2026-05-30. **Alcance:** frontend `AppRecovery.Web` (SPA React).
> **Fuentes:** [`estado-del-proyecto.md`](estado-del-proyecto.md), [`trazabilidad-tecnica-frontend.md`](trazabilidad-tecnica-frontend.md), `AppRecovery.Web/src`.
> **Tipo de testing:** **manual / exploratorio**. El proyecto **no tiene runner de pruebas** (no existe script `test` en `package.json`); no hay tests automatizados. Las pruebas se ejecutan en navegador con DevTools (consola + pestaña Network) y, donde se indica, **mock/intercepción de respuestas** de la Account API y el Mail Service.

---

## 0. Convenciones

- **Prioridad:** `Crítica` (bloquea release / impacto en seguridad o cambio de contraseña) · `Alta` · `Media` · `Baja`.
- **Entorno objetivo:** DEVL (`api-account-devl.usfq.edu.ec`). No probar contra producción.
- **Datos sensibles:** no usar cuentas reales de terceros; usar cuentas de prueba institucionales.
- **Envoltura de respuesta API:** `{ isSuccessful, result, errorMessages[] }`. Toda validación parte de `isSuccessful`.
- **IDs de caso:** `TF`=funcional, `TS`=seguridad, `TO`=OTP, `TM`=correo (mail), `TR`=recuperación por rid, `TE`=reenvío OTP, `TN`=negativo, `TB`=borde.

---

## 1. Casos de prueba funcionales

### TF-01 — Arranque y redirección de ruta · Prioridad: Alta
- **Precondición:** app desplegada, `.env` válido.
- **Pasos:** abrir `/`.
- **Esperado:** redirige a `/home` (`routes/index.jsx:19-21`); se muestra la tarjeta "Autoservicio de Cuentas" con `IdentifyForm`. Spinner inicial mientras `loading=true` (`containers/index.jsx:487-499`).

### TF-02 — Token de Account API se obtiene al cargar · Prioridad: Alta
- **Pasos:** abrir `/home` con Network abierto.
- **Esperado:** `POST` a `VITE_API_TOKEN_BASE_URL` (client_credentials); `sessionStorage.ACCESS_TOKEN` queda poblado (`App.jsx:11-14`). Llamadas posteriores a Account API llevan `Authorization: Bearer ‹token›` (`apiService.jsx:67-72`).

### TF-03 — Recordar cuenta por Código Banner · Prioridad: Alta
- **Precondición:** Banner de 8 dígitos con cuenta(s) y correo personal registrado.
- **Pasos:** "No recuerdo mi cuenta institucional" → tipo "Código Banner" → ingresar 8 dígitos → Siguiente.
- **Esperado:** `GET GetADAccountByCodBanner` (`apiService.jsx:13`); agrupa por `customExternalEmailAddress`; envía `sendMail("recordarCuenta")`; pantalla `success` "¡Correo enviado!" con correos enmascarados (`SuccessView`).

### TF-04 — Recordar cuenta por Cédula · Prioridad: Alta
- **Pasos:** tipo "Cédula" → 10 dígitos → Siguiente.
- **Esperado:** `GET GetADAccountByCedulaIdentidad` (`apiService.jsx:20`); mismo flujo que TF-03 → `success`.

### TF-05 — Cambiar contraseña: flujo feliz completo · Prioridad: Crítica
- **Precondición:** correo institucional con cuenta y correo personal.
- **Pasos:** "Cambiar mi contraseña" → correo → Siguiente → (recibir OTP) → ingresar OTP → nueva contraseña válida + confirmación → Cambiar.
- **Esperado, en orden:** `GET GetADAccountByCorreo` → `POST CreateRecoveryRequest` (devuelve `recoveryId`) → `sendMail("recoveryCode")` → `step=recovery-otp` → `POST VerifyRecoveryCode` ok → `step=recovery-newpass` → `POST ChangePassword` ok → `step=final-success` "¡Contraseña Actualizada!" → `recovery_session` eliminado de localStorage (`containers/index.jsx:128-130`).

### TF-06 — Botón "Regresar al inicio" desde success/final-success · Prioridad: Media
- **Esperado:** vuelve a `step=identify` (`containers/index.jsx:619, 664`); formulario limpio.

### TF-07 — Cancelar recuperación desde OTP · Prioridad: Media
- **Pasos:** en `recovery-otp`, clic "Cancelar / Usar otra cuenta".
- **Esperado:** `handleCancelRecovery` borra `recovery_session`, `step=identify`, limpia `recoveryId/otpTimer/currentAccount` (`containers/index.jsx:479-485`).

### TF-08 — Feature flags de tipo de documento · Prioridad: Media
- **Objetivo:** validar el comportamiento real de `VITE_ENABLE_BANNER/CEDULA/PASAPORTE`.
- **Esperado actual (documentar como BUG conocido):** cambiar las flags **NO** afecta el dropdown, porque `IdentifyForm.jsx:144-146` lee `config.documentTypeSettings` mientras `appConfig` expone `documentTypes` (§11.8 trazabilidad). Banner/Cédula siempre visibles, Pasaporte siempre oculto por el default `?? false`. **Resultado esperado de la prueba: reproducir el desajuste.**

---

## 2. Casos de prueba de seguridad

### TS-01 — OTP predecible / generado en cliente · Prioridad: Crítica
- **Objetivo:** demostrar que el OTP es conocido por quien inicia la recuperación.
- **Pasos:** iniciar "cambiar contraseña"; en DevTools, inspeccionar el payload de `POST CreateRecoveryRequest` (campo `Code`) o el valor `otpCode` en ejecución.
- **Esperado:** el OTP es visible en el cliente **antes** de leer el correo (`containers/index.jsx:319`); permite continuar a `VerifyRecoveryCode` sin acceso al correo de la víctima. **Hallazgo Crítico confirmado** (deuda #3). `Math.random()` es agravante.

### TS-02 — Secretos en el bundle · Prioridad: Crítica
- **Pasos:** build (`npm run build`) y `grep` en `dist/assets/*.js` por los valores de `VITE_API_TOKEN_CLIENT_SECRET` / `VITE_MAIL_CLIENT_SECRET`.
- **Esperado:** los secretos aparecen embebidos en el JS (deuda #1/#2). Documentar; no corregir (fuera de alcance actual).

### TS-03 — `Authorization: Bearer undefined` ante fallo de token · Prioridad: Alta
- **Pasos:** bloquear/mockear fallo del endpoint de token; recargar `/home`; disparar una llamada a Account API.
- **Esperado:** `ACCESS_TOKEN` = string `"undefined"` (`App.jsx:13-14`); las requests envían `Bearer undefined`. Verificar manejo del servidor (`(por confirmar)` server-side).

### TS-04 — Race: primera llamada antes del token · Prioridad: Alta
- **Pasos:** abrir un enlace `/home?rid=‹id›` con Network y throttling; observar orden de `POST token` vs `GET GetRecoveryInfo`.
- **Esperado:** `getRecoveryInfo` puede dispararse **antes** de que exista el token (efecto del hijo corre antes que el del padre; agravado por StrictMode en DEV) → posible `Bearer null/undefined` en esa llamada (§11.4 trazabilidad).

### TS-05 — No se persisten contraseñas ni OTP en storage · Prioridad: Alta
- **Pasos:** completar flujo; inspeccionar `localStorage` y `sessionStorage`.
- **Esperado:** `recovery_session` contiene `recoveryId, maskedEmail, currentAccount, ouPath, expiryTimestamp` — **nunca** la contraseña ni el OTP en claro (`containers/index.jsx:121-127`). `sessionStorage` solo `ACCESS_TOKEN`.

### TS-06 — No logging sensible en producción · Prioridad: Media
- **Pasos:** build de producción; ejecutar flujos con consola abierta.
- **Esperado:** sin `console.*` (todos gateados tras `import.meta.env.DEV`); `mailService` ya **no** vuelca `error.response.data` (deuda #6 mitigada).

### TS-07 — Enmascaramiento de correo · Prioridad: Media
- **Esperado:** la UI muestra correos enmascarados (`maskEmail`, `containers/index.jsx:234-243`); el correo completo no se expone en pantalla.

---

## 3. Casos de prueba de OTP

### TO-01 — Formato de OTP: solo 6 dígitos · Prioridad: Alta
- **Pasos:** en `recovery-otp`, intentar letras / menos de 6 / más de 6.
- **Esperado:** input filtra no-dígitos y corta a 6 (`OTPVerificationForm.jsx:173-176`); validación exige exactamente 6 (`:67-69`). Botón "Verificar" no procede con formato inválido.

### TO-02 — OTP correcto avanza de paso · Prioridad: Crítica
- **Esperado:** `VerifyRecoveryCode` con `isSuccessful:true` → `step=recovery-newpass` (`containers/index.jsx:385`).

### TO-03 — OTP incorrecto · Prioridad: Crítica
- **Pasos:** ingresar 6 dígitos erróneos.
- **Esperado:** `isSuccessful:false` → `showAlert(errorMessages[0] || "Código incorrecto.")` (`:380-382`); permanece en `recovery-otp`.

### TO-04 — Temporizador de expiración del OTP · Prioridad: Alta
- **Esperado:** cuenta regresiva visible (`formatTime`, `:473-477`) iniciada en `VITE_OTP_EXPIRATION_MINUTES`×60 (`:346`); decrementa cada segundo (`:134-144`).

### TO-05 — Persistencia del timer al recargar · Prioridad: Media
- **Pasos:** en `recovery-otp`, recargar la página.
- **Esperado:** restaura desde `localStorage` si `expiryTimestamp > now`; el timer continúa con el tiempo restante (`:103-109`). Si expiró, limpia y vuelve a `identify`.

### TO-06 — OTP expirado en servidor · Prioridad: Alta
- **Pasos:** esperar a que expire (o mockear) y verificar.
- **Esperado:** `VerifyRecoveryCode` responde `isSuccessful:false`; UI muestra el `errorMessages` del servidor. `(por confirmar)` el texto exacto.

---

## 4. Casos de prueba de correo

### TM-01 — Token de correo independiente · Prioridad: Alta
- **Esperado:** `mailService.getAccessToken` hace `POST VITE_API_TOKEN_BASE_URL` form-urlencoded con `VITE_MAIL_*` (`mailService.js:8-35`) usando `mailAxios` propio (no el interceptor global). Token no cacheado: se pide en cada `sendMail`.

### TM-02 — Correo de recordatorio · Prioridad: Alta
- **Esperado:** `sendMail(correo,"Recordatorio de Cuenta Institucional - USFQ","recordarCuenta",{Cuentas})`; plantilla `recordarCuenta` renderizada dentro de `base`; `body` en Base64 UTF-8 (`mailService.js:52`).

### TM-03 — Correo de código OTP · Prioridad: Crítica
- **Esperado:** `sendMail(correo,"Código de Verificación - USFQ","recoveryCode",{Codigo,Enlace})`; el correo muestra el código y botón "Continuar Recuperación" con `?rid=` (`emailTemplates.js:65-79`).

### TM-04 — Fallo de envío de correo · Prioridad: Alta
- **Pasos:** mockear error 4xx/5xx en `VITE_MAIL_SEND_URL`.
- **Esperado:** `sendMail` lanza error; el `catch` de `handleIdentifySubmit` muestra `showAlert` (`containers/index.jsx:366-369`). **`(por confirmar)`**: en "cambiar", el `CreateRecoveryRequest` ya se ejecutó antes del correo → si el correo falla, hay `recoveryId` válido sin OTP entregado (revisar UX).

### TM-05 — Fallo de autenticación del Mail Service · Prioridad: Media
- **Esperado:** `getAccessToken` lanza `"No se pudo autenticar con el servicio de correos."` (`mailService.js:33`); propaga al `catch` del flujo → `showAlert`.

### TM-06 — Múltiples correos en recordar · Prioridad: Media
- **Pasos:** cuenta con varias cuentas agrupadas en distintos correos personales.
- **Esperado:** un `sendMail` por cada correo personal (loop `containers/index.jsx:290-303`); `maskedEmails` lista todos en `SuccessView`.

---

## 5. Casos de prueba de recuperación por `rid`

### TR-01 — Restaurar sesión desde enlace `?rid=` válido · Prioridad: Alta
- **Pasos:** abrir `/home?rid=‹recoveryId válido›`.
- **Esperado:** `GET GetRecoveryInfo`; con `isSuccessful` restaura `recoveryId, maskedEmail, otpTimer, ouPath, currentAccount` y `step=recovery-otp`; limpia `?rid=` de la URL con `history.replaceState` (`containers/index.jsx:61-87`).

### TR-02 — Mapeo tolerante a mayúsculas · Prioridad: Media
- **Esperado:** funciona con `email`/`Email`, `minutesRemaining`/`MinutesRemaining`, `ouPath`/`OuPath`, etc. (`:71-84`).

### TR-03 — `rid` inválido o expirado · Prioridad: Alta
- **Pasos:** abrir `/home?rid=invalido`.
- **Esperado actual (documentar UX):** `isSuccessful:false` o `catch` → **solo log en consola, NO cambia `step`** → el usuario queda en `identify` sin mensaje (§11.10 trazabilidad). Sugerir `showAlert`. **Resultado esperado: reproducir el fallo silencioso.**

### TR-04 — Fallback por localStorage sin `rid` · Prioridad: Media
- **Pasos:** tener `recovery_session` vigente; abrir `/home` sin `rid`.
- **Esperado:** restaura desde localStorage si `expiryTimestamp > now` → `recovery-otp`; si expiró, `removeItem` y queda en `identify` (`:96-114`).

### TR-05 — `rid` tiene prioridad sobre localStorage · Prioridad: Baja
- **Esperado:** si hay `rid` en URL, se usa la rama `getRecoveryInfo` y no el fallback de localStorage (`:57` vs `:96`).

---

## 6. Casos de prueba de reenvío OTP

### TE-01 — Cooldown de 60s antes de reenviar · Prioridad: Alta
- **Esperado:** al entrar a `recovery-otp`, "Reenviar" deshabilitado hasta que `countdown` (60s) llega a 0 (`OTPVerificationForm.jsx:16,22-32,263-278`).

### TE-02 — Reenvío genera nuevo OTP y nuevo `recoveryId` · Prioridad: Alta
- **Pasos:** esperar 60s → "Reenviar código ahora".
- **Esperado:** `handleResendOTP` genera nuevo `otpCode`, `POST CreateRecoveryRequest`, obtiene **nuevo `recoveryId`** (`containers/index.jsx:417-418`), reinicia timer, `sendMail("Nuevo Código...")`, `showAlert(success)` (`:437`).

### TE-03 — Reenvío sin `currentAccount` · Prioridad: Media
- **Pasos:** forzar estado sin `currentAccount` (p. ej. restauración parcial).
- **Esperado:** `handleResendOTP` hace `return` temprano sin llamar API (`:395`).

### TE-04 — OTP anterior tras reenvío · Prioridad: Alta
- **Objetivo:** confirmar invalidez del código viejo.
- **Pasos:** reenviar; intentar verificar con el OTP anterior.
- **Esperado:** **`(por confirmar)` server-side** — el `recoveryId` cambió en el cliente, por lo que `VerifyRecoveryCode` usa el nuevo; el código viejo debería ser inválido. Validar comportamiento real de la API.

---

## 7. Casos negativos

### TN-01 — Banner con formato inválido · Prioridad: Alta
- **Pasos:** Banner con letras o ≠ 8 dígitos.
- **Esperado:** error de validación "El Código Banner debe tener exactamente 8 dígitos" (`IdentifyForm.jsx:33-34`); no llama API.

### TN-02 — Cédula ≠ 10 dígitos · Prioridad: Alta
- **Esperado:** "La Cédula... debe tener exactamente 10 dígitos" (`:36-37`).

### TN-03 — Correo con formato inválido (cambiar) · Prioridad: Alta
- **Esperado:** "Formato de correo inválido" (`:26-27`); no llama API.

### TN-04 — Documento sin resultados · Prioridad: Alta
- **Pasos:** Banner/Cédula válidos pero sin cuentas.
- **Esperado:** `showAlert("No encontramos información asociada...")` (`containers/index.jsx:259-268`); permanece en `identify`.

### TN-05 — Correo sin cuenta asociada (cambiar) · Prioridad: Alta
- **Esperado:** `showAlert("No se encontró una cuenta asociada a este correo.")` (`:313-315`).

### TN-06 — Cuentas sin correo personal (recordar) · Prioridad: Media
- **Esperado:** `showAlert("No hay correos personales registrados...")` (`:284-286`).

### TN-07 — Selección de Pasaporte (stub) · Prioridad: Media
- **Esperado:** `getByPasaporte` devuelve `{isSuccessful:false,result:[]}` (stub, `apiService.jsx:27-34`) → siempre "no encontrado". Documentar como funcionalidad incompleta (§11.1).

### TN-08 — Nueva contraseña no cumple política · Prioridad: Crítica
- **Pasos:** < 16 chars, o sin mayúscula/minúscula/número.
- **Esperado:** error de validación correspondiente (`NewPasswordForm.jsx:31-36`); no llama `ChangePassword`.

### TN-09 — Confirmación de contraseña no coincide · Prioridad: Alta
- **Esperado:** "Las contraseñas no coinciden" (`:38-40`).

### TN-10 — `CreateRecoveryRequest` falla · Prioridad: Alta
- **Pasos:** mockear `isSuccessful:false`.
- **Esperado:** `showAlert(errorMessages[0] || "No se pudo registrar la solicitud de recuperación.")` (`:335-338`); no avanza a `recovery-otp`.

### TN-11 — `ChangePassword` falla · Prioridad: Crítica
- **Esperado:** `showAlert(errorMessages[0] || "No se pudo cambiar la contraseña.")` (`:460-463`); permanece en `recovery-newpass`.

### TN-12 — Ruta inexistente · Prioridad: Baja
- **Pasos:** navegar a `/cualquier-cosa`.
- **Esperado:** `ErrorPage` 404 (`routes/index.jsx:27`).

---

## 8. Casos de borde

### TB-01 — Contraseña válida SIN carácter especial · Prioridad: Alta
- **Objetivo:** discrepancia UI vs validación.
- **Pasos:** contraseña de 16+ con mayúscula, minúscula y número pero **sin** símbolo.
- **Esperado actual (BUG conocido):** **PASA** la validación pese a que la UI muestra "Un carácter especial" como requisito (`NewPasswordForm.jsx:27-42` vs `:44-50`, §11.9). Reproducir.

### TB-02 — `result` objeto vs lista en `getByCorreo` · Prioridad: Media
- **Esperado:** maneja ambos: `Array.isArray(result) ? result[0] : result` (`containers/index.jsx:311`).

### TB-03 — Timer del OTP llega a 0 · Prioridad: Media
- **Esperado:** `otpTimer` se detiene en 0 (`:140-142`); validar UX (¿permite verificar con código ya expirado? → server decide, TO-06).

### TB-04 — `portalUrl` inexistente en final-success · Prioridad: Baja
- **Esperado:** botón "Ir al Portal Académico" siempre usa el fallback SharePoint porque `config.ui.portalUrl` no existe (`:656`, §11.8).

### TB-05 — Doble montaje por StrictMode (DEV) · Prioridad: Media
- **Esperado:** en DEV, efectos de montaje corren 2 veces → posible doble `GetRecoveryInfo`/doble token. Verificar que no genere doble `CreateRecoveryRequest` ni estados inconsistentes.

### TB-06 — Email con usuario ≤ 3 caracteres en maskEmail · Prioridad: Baja
- **Esperado:** rama `user.length <= 3` → `${user[0]}***@${domain}` (`:238`). Sin crash con correos cortos.

### TB-07 — Recarga en `recovery-newpass` · Prioridad: Media
- **Objetivo:** verificar continuidad.
- **Esperado:** al recargar, la restauración solo cubre `recovery-otp` (no `recovery-newpass`); el usuario vuelve a `recovery-otp` si la sesión sigue vigente. **`(por confirmar)`** si se pierde el avance al paso de contraseña (probable regreso a OTP).

### TB-08 — Caracteres especiales/acentos en correo de recordatorio · Prioridad: Baja
- **Esperado:** `body` en Base64 con `encodeURIComponent` soporta UTF-8 (`mailService.js:52`); el correo renderiza tildes correctamente.

---

## 9. Riesgos conocidos (de `estado-del-proyecto.md` y trazabilidad)

| # | Riesgo | Severidad | Caso(s) QA relacionados |
|---|---|---|---|
| 1 | OTP generado en el cliente; conocido por quien inicia la recuperación | **Crítica** | TS-01, TO-02 |
| 2 | `VITE_API_TOKEN_CLIENT_SECRET` expuesto en bundle | Crítica | TS-02 |
| 3 | `VITE_MAIL_CLIENT_SECRET` expuesto en bundle | Crítica | TS-02 |
| 4 | `.env.production` no existe → build usa API DEVL | Alta | TF-02 (verificar base URL) |
| 5 | IP hardcodeada `"127.0.0.1"` en payloads | Baja | TF-05 (inspeccionar payload) |
| 6 | `ACCESS_TOKEN="undefined"` y race token vs. primera llamada | Alta | TS-03, TS-04 |
| 7 | Fallo silencioso al restaurar por `rid` | Media | TR-03 |
| 8 | Feature flags `VITE_ENABLE_*` sin efecto (clave `documentTypeSettings`) | Media | TF-08 |
| 9 | Requisito "carácter especial" mostrado pero no validado | Alta | TB-01 |
| 10 | `getByPasaporte` stub (funcionalidad incompleta) | Media | TN-07 |
| 11 | Correo OTP enviado tras crear `recoveryId`: si el correo falla, queda solicitud sin código entregado | Media | TM-04 |

---

## 10. Matriz de casos

| Caso | Prioridad | Resultado esperado |
|---|---|---|
| TF-01 Arranque y redirección | Alta | `/` → `/home`; `IdentifyForm` visible |
| TF-02 Token al cargar | Alta | `ACCESS_TOKEN` poblado; requests con Bearer |
| TF-03 Recordar por Banner | Alta | `GetADAccountByCodBanner` → correo → `success` |
| TF-04 Recordar por Cédula | Alta | `GetADAccountByCedulaIdentidad` → correo → `success` |
| TF-05 Cambiar contraseña (feliz) | Crítica | getByCorreo→Create→OTP→Verify→Change→`final-success` |
| TF-06 Regresar al inicio | Media | `step=identify`, formulario limpio |
| TF-07 Cancelar recuperación | Media | Limpia estado y `recovery_session`; `identify` |
| TF-08 Feature flags documento | Media | (BUG) flags no afectan el dropdown |
| TS-01 OTP cliente predecible | Crítica | OTP visible en cliente antes del correo |
| TS-02 Secretos en bundle | Crítica | `client_secret` presente en `dist/*.js` |
| TS-03 Bearer undefined | Alta | `ACCESS_TOKEN="undefined"` ante fallo token |
| TS-04 Race token/primera llamada | Alta | `GetRecoveryInfo` puede ir sin token |
| TS-05 Sin contraseñas/OTP en storage | Alta | `recovery_session` sin secretos en claro |
| TS-06 Sin logs sensibles en prod | Media | Consola limpia; sin `response.data` |
| TS-07 Enmascaramiento de correo | Media | Correos enmascarados en UI |
| TO-01 Formato OTP 6 dígitos | Alta | Filtra no-dígitos; exige exactamente 6 |
| TO-02 OTP correcto avanza | Crítica | `Verify` ok → `recovery-newpass` |
| TO-03 OTP incorrecto | Crítica | Alert "Código incorrecto"; sin avanzar |
| TO-04 Timer de expiración | Alta | Cuenta regresiva desde `EXP_MIN`×60 |
| TO-05 Timer tras recarga | Media | Continúa con tiempo restante o limpia si expiró |
| TO-06 OTP expirado en servidor | Alta | `Verify` falla; muestra error de API |
| TM-01 Token de correo independiente | Alta | `mailAxios`, token por envío |
| TM-02 Correo recordatorio | Alta | Plantilla `recordarCuenta` en Base64 |
| TM-03 Correo OTP | Crítica | Plantilla `recoveryCode` con código + enlace |
| TM-04 Fallo envío correo | Alta | `showAlert`; revisar `recoveryId` huérfano |
| TM-05 Fallo auth Mail Service | Media | Error "No se pudo autenticar..."; alert |
| TM-06 Múltiples correos | Media | Un `sendMail` por correo personal |
| TR-01 Restaurar por `rid` válido | Alta | Restaura estado → `recovery-otp`; limpia URL |
| TR-02 Mapeo mayús/minús | Media | Funciona con ambas capitalizaciones |
| TR-03 `rid` inválido/expirado | Alta | (UX) fallo silencioso; queda en `identify` |
| TR-04 Fallback localStorage | Media | Restaura si vigente; limpia si expiró |
| TR-05 `rid` > localStorage | Baja | Prioriza rama `getRecoveryInfo` |
| TE-01 Cooldown 60s | Alta | "Reenviar" deshabilitado hasta 0 |
| TE-02 Reenvío nuevo OTP/rid | Alta | Nuevo `recoveryId`; reinicia timer; alert éxito |
| TE-03 Reenvío sin cuenta | Media | `return` temprano; sin llamada API |
| TE-04 OTP viejo tras reenvío | Alta | (server) código viejo inválido — confirmar |
| TN-01 Banner inválido | Alta | Error validación; sin API |
| TN-02 Cédula inválida | Alta | Error validación; sin API |
| TN-03 Correo inválido | Alta | Error validación; sin API |
| TN-04 Documento sin resultados | Alta | Alert "No encontramos información..." |
| TN-05 Correo sin cuenta | Alta | Alert "No se encontró una cuenta..." |
| TN-06 Sin correo personal | Media | Alert "No hay correos personales..." |
| TN-07 Pasaporte (stub) | Media | Siempre "no encontrado" |
| TN-08 Contraseña débil | Crítica | Error validación; sin `ChangePassword` |
| TN-09 Confirmación no coincide | Alta | "Las contraseñas no coinciden" |
| TN-10 `CreateRecoveryRequest` falla | Alta | Alert; no avanza a OTP |
| TN-11 `ChangePassword` falla | Crítica | Alert; permanece en `recovery-newpass` |
| TN-12 Ruta inexistente | Baja | `ErrorPage` 404 |
| TB-01 Contraseña sin símbolo | Alta | (BUG) pasa pese a requisito mostrado |
| TB-02 `result` objeto vs lista | Media | Maneja ambos formatos |
| TB-03 Timer a 0 | Media | Se detiene en 0 |
| TB-04 `portalUrl` inexistente | Baja | Usa fallback SharePoint |
| TB-05 Doble montaje StrictMode | Media | Sin doble `CreateRecoveryRequest` ni inconsistencia |
| TB-06 maskEmail usuario corto | Baja | Sin crash; enmascara igual |
| TB-07 Recarga en newpass | Media | Probable regreso a `recovery-otp` |
| TB-08 UTF-8 en correo | Baja | Tildes correctas (Base64) |

---

### Notas de ejecución
- Para casos que requieren forzar respuestas (`isSuccessful:false`, errores 4xx/5xx, expiración), usar intercepción de red (DevTools → Network → block/override, o un proxy local) ya que no hay backend propio ni mocks integrados.
- Los casos marcados **(BUG conocido)** y **`(por confirmar)`** no deben tratarse como fallos del tester: su resultado esperado es **reproducir** el comportamiento documentado y dejar evidencia.
- Priorizar para un smoke test mínimo: **TF-05, TO-02, TO-03, TN-08, TN-11, TM-03, TR-01**.
