# QA Consolidado — AppRecovery.Web

> **Rol:** QA Técnico Senior. **Fecha:** 2026-05-31. **Entorno:** DEVL (`api-account-devl.usfq.edu.ec`).
> **Base:** pruebas manuales ejecutadas + [`qa-plan.md`](qa-plan.md), [`qa-tecnico.md`](qa-tecnico.md), [`trazabilidad-tecnica-frontend.md`](trazabilidad-tecnica-frontend.md), [`estado-del-proyecto.md`](estado-del-proyecto.md).
> **Clasificación de hallazgos:** `P0` Crítico · `P1` Alto · `P2` Medio · `P3` Bajo.
> **Nivel de certeza:** *Confirmado* (evidencia directa) · *Sospechado* (consistente con código, falta evidencia runtime) · *Hipótesis*.

---

## 1. Resumen ejecutivo

Se ejecutaron las pruebas manuales **3 a 10** sobre AppRecovery.Web en DEVL. **Todos los flujos funcionales núcleo aprobaron** con los códigos HTTP esperados:

- ✅ **Recordar cuenta** y **Cambiar contraseña** completan end-to-end (cadena de llamadas `200`, contraseña actualizada).
- ✅ **OTP incorrecto** y **OTP expirado** manejados correctamente (API `400`, mensaje al usuario).
- ✅ **Reenvío de OTP** y **cooldown** funcionan.
- ⚠️ **URL con RID** (deep-link de correo) **no restaura la sesión**: redirige a la pantalla inicial. Defecto funcional con causa raíz identificada en código.
- ✅ **Consola:** sin errores críticos de ejecución; persisten **warnings de React** por props no válidas en DOM (cosméticos).

**Veredicto:** la aplicación es **estable para DEVL** (desarrollo/pruebas). **No apta para producción** sin la fase de endurecimiento (riesgos P0 de seguridad aceptados como deuda). Se recomienda corregir el deep-link RID (P1) y limpiar los warnings de React (P3) en el corto plazo.

---

## 2. Resultado final de cada prueba manual

| # | Prueba | Mapeo `qa-plan` | Resultado | Severidad observación |
|---|---|---|---|---|
| 3 | Recordar Cuenta (Banner) | TF-03/TF-04 | ✅ **Aprobado** | P3 (warnings React) |
| 4 | Cambiar Contraseña (flujo completo) | TF-05 | ✅ **Aprobado** | P3 (warning React en `NewPasswordForm`) |
| 5 | OTP incorrecto | TO-03 | ✅ **Aprobado** | — |
| 6 | OTP expirado | TO-06 | ✅ **Aprobado** | — |
| 7 | Reenviar OTP | TE-02 | ✅ **Aprobado** | — |
| 8 | Cooldown de reenvío | TE-01 | ✅ **Aprobado** | — |
| 9 | URL con RID | TR-01/TR-03 | ⚠️ **Aprobado con observación** | **P1** (deep-link no restaura) |
| 10 | Revisión final de consola | TS-06 | ✅ **Aprobado** | P3 (warnings React) |

> Pruebas 1-2 (arranque/redirección y obtención de token) no se reportaron por separado, pero quedan **implícitamente validadas**: los flujos 3-4 dependen del token y de la carga inicial, y completaron con `200`.

---

## 3. Evidencia técnica observada (Network / Console)

### 3.1 Prueba 3 — Recordar Cuenta
| Llamada | Método | Status |
|---|---|---|
| Token (Identity) | POST | `200` |
| `GetADAccountByCodBanner` | GET | `200` |
| `SendMail` | POST | `200` |
- Correo de recordatorio entregado correctamente.
- **Console:** warnings React por props no reconocidas en DOM.

### 3.2 Prueba 4 — Cambiar Contraseña
| Llamada | Método | Status |
|---|---|---|
| `GetADAccountByCorreo` | GET | `200` |
| `CreateRecoveryRequest` | POST | `200` |
| Token (correo) | POST | `200` |
| `SendMail` | POST | `200` |
| `VerifyRecoveryCode` | POST | `200` |
| `ChangePassword` | POST | `200` |
- Contraseña actualizada → pantalla `final-success`.
- **Console:** warning React en `NewPasswordForm.jsx` (relacionado con `inputProps`).

### 3.3 Prueba 5 — OTP incorrecto
- `VerifyRecoveryCode` → `400`. UI muestra mensaje de error (`containers/index.jsx:380-382`).

### 3.4 Prueba 6 — OTP expirado
- `VerifyRecoveryCode` → `400`. **Response capturado:**
  ```json
  { "errorMessages": ["El código ha expirado."], "isSuccessful": false, "result": null }
  ```
- UI muestra `errorMessages[0]` correctamente. **Confirma** que el contrato de error de la API se respeta (envoltura `{ isSuccessful, result, errorMessages }`).

### 3.5 Prueba 7 — Reenviar OTP
- Nuevo `CreateRecoveryRequest` + `SendMail`; nuevo OTP entregado (`handleResendOTP`, `containers/index.jsx:393-442`).

### 3.6 Prueba 8 — Cooldown
- Bloqueo de reenvío hasta agotar el contador de 60s (`OTPVerificationForm.jsx:16,22-32,263-278`).

### 3.7 Prueba 9 — URL con RID
- Al abrir una URL con RID, la app **redirige a la pantalla inicial** en lugar de restaurar a `recovery-otp`. Ver análisis de causa raíz en §6.1.

### 3.8 Prueba 10 — Consola
- Sin errores críticos de ejecución.
- Persisten **warnings React** por props no válidas reenviadas al DOM.

---

## 4. Casos aprobados (sin observación)

| Prueba | Conclusión |
|---|---|
| 5 — OTP incorrecto | Manejo de error `400` correcto |
| 6 — OTP expirado | Mensaje de API mostrado fielmente |
| 7 — Reenviar OTP | Nuevo código generado y entregado |
| 8 — Cooldown | Bloqueo temporal funcional |

---

## 5. Casos con observaciones

| Prueba | Observación | Severidad |
|---|---|---|
| 3 — Recordar Cuenta | Funcional OK; warnings React por props no reconocidas | P3 |
| 4 — Cambiar Contraseña | Funcional OK; warning React en `NewPasswordForm` (`inputProps`) | P3 |
| 9 — URL con RID | Deep-link no restaura sesión; redirige a inicio | **P1** |
| 10 — Consola | Sin errores críticos; warnings React persistentes | P3 |

---

## 6. Hallazgos pendientes (análisis técnico)

### 6.1 ⚠️ Deep-link `?rid=` no restaura la sesión — **P1 (Alto)** · *Confirmado (causa primaria)*
**Síntoma (Prueba 9):** abrir la URL con RID lleva a la pantalla inicial, no a `recovery-otp`.

**Causa raíz primaria (Confirmada en código):**
`routes/index.jsx:19-21`
```jsx
if (location.pathname === "/") {
  return <Navigate to="/home" replace />;
}
```
`<Navigate to="/home">` redirige **sin preservar el query string**. Si el usuario abre `https://host/?rid=xxx` (raíz), el `?rid=xxx` **se descarta** en la redirección a `/home`; `Home` monta sin `rid`, cae al fallback de `localStorage` y, si no hay sesión guardada, permanece en `identify`. Coincide exactamente con el síntoma.

**Causa raíz secundaria (Sospechada):** aun cuando la URL sea `/home?rid=xxx` (sin redirección), persisten dos problemas documentados:
- **Race de token** (`trazabilidad §11.4`): `getRecoveryInfo` (efecto del hijo `Home`) puede dispararse **antes** de que `App` (padre) guarde el `ACCESS_TOKEN` → `401` → ...
- **Fallo silencioso** (`containers/index.jsx:90-95`, TR-03): si `getRecoveryInfo` falla, **solo se loguea**, no se cambia el `step` ni se avisa al usuario → queda en `identify` sin feedback.

**Evidencia a capturar para cerrar el diagnóstico:** (a) URL exacta del correo (¿`/?rid=` o `/home?rid=`?); (b) en Network, ¿se ejecutó `GetRecoveryInfo`? ¿con qué status (`200`/`401`/none)?. Con eso se confirma cuál de las dos causas aplica (probablemente ambas se combinan).

**Impacto:** rompe el botón "Continuar Recuperación" del correo. **Existe workaround:** el usuario puede ingresar el OTP manualmente en la pantalla activa.

### 6.2 Warnings de React por props inválidas en DOM — **P3 (Bajo)** · *Sospechado (texto exacto pendiente)*
**Síntoma:** warnings en consola por props no reconocidas reenviadas al DOM; uno específico en `NewPasswordForm.jsx` ligado a `inputProps`.

**Causa probable (Sospechada):** patrón `<TextField {...input} .../>` / `<input {...input} .../>` con react-final-form: el objeto `input` se **esparce** y, combinado con props MUI (`inputProps`/`InputProps`), puede reenviar atributos no estándar al nodo DOM (p. ej. `inputProps` mal capitalizado o props de final-form como `checked`/`multiple` en inputs de texto). Archivos involucrados: `NewPasswordForm.jsx:70-104`, `IdentifyForm.jsx`, `OTPVerificationForm.jsx:165-194`.

**Impacto:** **nulo en funcionalidad** — los flujos 3 y 4 completan con `200` y la contraseña se actualiza. Es ruido de consola / higiene de código.

**Acción recomendada:** capturar el **texto literal** del warning (nombre exacto de la prop y componente) para corregir con precisión. **No corregir a ciegas.** Marcado *por confirmar* hasta tener el mensaje exacto.

---

## 7. Riesgos técnicos conocidos

Hallazgos solicitados para evaluación especial, con severidad y certeza:

| Hallazgo | Severidad | Certeza | Evidencia / referencia |
|---|---|---|---|
| **OTP generado en el cliente** y conocido por quien inicia la recuperación | **P0** | Confirmado | `containers/index.jsx:319,397`; deuda #3; `trazabilidad §11.2`. `Math.random()` es agravante, no la causa. Validación server-side **no mitiga** (valida secreto de origen cliente). |
| **`client_secret` en el frontend** (bundle JS) | **P0** | Confirmado | `auth.jsx:8`, `mailService.js:11`; deudas #1/#2; visible en `dist/*.js`. |
| **Posible `Bearer undefined`** ante fallo de token + race | **P1** | Sospechado | `App.jsx:13-14` guarda `"undefined"` si falla; orden de efectos hijo→padre (`trazabilidad §11.3/§11.4`). Confirmar status del request server-side. |
| **Deep-link `?rid=` no restaura** | **P1** | Confirmado | §6.1 — `routes/index.jsx:19-21` descarta query string. |
| **`documentTypes` vs `documentTypeSettings`** | **P2** | Confirmado | `appConfig.js:2` expone `documentTypes`; `IdentifyForm.jsx:144-146` lee `documentTypeSettings` → las flags `VITE_ENABLE_*` **no surten efecto**; ganan los defaults `?? true/true/false`. |
| **Warnings React props inválidas** | **P3** | Sospechado | §6.2 — sin impacto funcional. |
| Requisito "carácter especial" mostrado pero no validado | P2 | Confirmado | `NewPasswordForm.jsx:27-50`; `trazabilidad §11.9`. |
| `getByPasaporte` stub (siempre "no encontrado") | P3 | Confirmado | `apiService.jsx:27-34`; `trazabilidad §11.1`. |

### Nota sobre los P0 de seguridad
Los dos P0 (`OTP en cliente`, `client_secret en bundle`) están **aceptados temporalmente como deuda técnica para DEVL** según el criterio del proyecto (`estado-del-proyecto.md`, ADR-003). **No deben pasar a producción sin resolverse** en la fase de endurecimiento (OTP server-side / proxy o Key Vault).

---

## 8. Recomendación final — ¿estable para DEVL?

### Veredicto: ✅ **ESTABLE para DEVL**, con condiciones. ❌ **NO apto para producción** sin endurecimiento.

**Sustento:**
- **Funcionalidad núcleo:** ✅ todos los flujos críticos (recordar, cambiar contraseña, OTP correcto/incorrecto/expirado, reenvío, cooldown) aprueban con los códigos HTTP esperados. La cadena completa de cambio de contraseña funciona end-to-end.
- **Estabilidad de ejecución:** ✅ sin errores críticos en consola; solo warnings cosméticos (P3).
- **Defecto funcional abierto:** ⚠️ deep-link RID (P1) con causa raíz confirmada y **workaround disponible** → no bloquea el uso en DEVL, pero degrada la experiencia del enlace de correo.
- **Seguridad:** los P0 son **deuda aceptada y documentada** para DEVL; bloquean producción, no DEVL.

**Condiciones / acciones recomendadas antes de productivo (por prioridad):**

| Prioridad | Acción |
|---|---|
| P0 | Mover la generación del OTP al servidor (CSPRNG); no exponerlo al cliente. |
| P0 | Ocultar `client_secret` (backend/proxy o Key Vault) — reevaluar ADR-003. |
| P1 | Corregir el deep-link: preservar query string en la redirección (`<Navigate to={"/home" + location.search}>` o equivalente) y/o dar feedback en el fallo de `getRecoveryInfo`. |
| P1 | Mitigar `Bearer undefined` / race: garantizar token listo antes de la primera llamada o reintentar. |
| P2 | Corregir `documentTypeSettings` → `documentTypes` para que las flags `VITE_ENABLE_*` funcionen. |
| P2 | Alinear validación de contraseña con el requisito visual (carácter especial). |
| P3 | Limpiar warnings de React (capturar texto exacto primero). |

**Resumen de una línea:** *AppRecovery.Web es funcionalmente estable y apto para uso en DEVL; requiere cerrar el deep-link RID y, obligatoriamente, los P0 de seguridad antes de cualquier publicación productiva.*

---

### Anexo — trazabilidad de evidencia
Toda observación de este documento proviene de: (a) resultados de pruebas manuales reportados por el tester (status HTTP y consola), y (b) verificación en código citada por `archivo:línea`. Los puntos sin evidencia runtime suficiente se marcan *Sospechado* o *por confirmar* y no se presentan como hechos.
