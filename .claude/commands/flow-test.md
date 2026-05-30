Guía de testing manual del flujo completo de recuperación de AppRecovery_Modern (React SPA).

Lee CLAUDE.md para obtener las URLs, el state machine de pasos y las restricciones del proyecto antes de comenzar. Presenta al desarrollador los escenarios en orden. Para cada uno indica: condición inicial del state machine, pasos exactos en la UI, resultado esperado. Si el desarrollador reporta un resultado diferente al esperado, sugiere en qué archivo y función buscar la causa.

## Contexto del state machine

El flujo vive íntegramente en `containers/index.jsx`. El estado `step` puede ser:
- `"identify"` — formulario inicial
- `"success"` — vista de cuenta recordada (solo flujo "recordar")
- `"recovery-otp"` — verificación de código OTP
- `"recovery-newpass"` — formulario nueva contraseña
- `"final-success"` — confirmación de cambio exitoso

La aplicación se sirve desde `/home`. No hay navegación de páginas — todo es el mismo componente React.

## Escenarios de prueba

### Escenario 1 — Recordar cuenta por Código Banner
- **Step inicial:** `identify`
- **Pasos:** Seleccionar "No recuerdo mi cuenta institucional" → Tipo: "Código Banner" → Ingresar 8 dígitos numéricos → Siguiente
- **Esperado:** Step cambia a `"success"`. Se muestra la vista de éxito con los emails enmascarados a los que se envió el recordatorio. Correo enviado al email personal.
- **Si falla investigar:** `handleIdentifySubmit` (rama `tipoOperacion === "recordar"`) → `apiService.getByBanner` → `mailService.sendMail`

### Escenario 2 — Recordar cuenta por Cédula
- **Step inicial:** `identify`
- **Pasos:** Seleccionar "No recuerdo mi cuenta institucional" → Tipo: "Cédula de Identidad" → Ingresar 10 dígitos → Siguiente
- **Esperado:** Igual que Escenario 1
- **Si falla investigar:** `apiService.getByCedula` en `apiService.jsx`

### Escenario 3 — Cambiar contraseña por correo institucional
- **Step inicial:** `identify`
- **Pasos:** Seleccionar "Cambiar mi contraseña" → Ingresar correo institucional completo (`@usfq.edu.ec`) → Siguiente
- **Esperado:** Step cambia a `"recovery-otp"`. Se muestra el formulario OTP con el email personal enmascarado y el temporizador activo. Correo de OTP enviado al email personal.
- **Si falla investigar:** `handleIdentifySubmit` (rama `tipoOperacion === "cambiar"`) → `apiService.getByCorreo` → `apiService.createRecoveryRequest` → `mailService.sendMail`

### Escenario 4 — OTP correcto
- **Step inicial:** `recovery-otp` (después del Escenario 3)
- **Pasos:** Ingresar el código de 6 dígitos recibido en el correo → Verificar
- **Esperado:** Step cambia a `"recovery-newpass"`. Se muestra el formulario de nueva contraseña.
- **Si falla investigar:** `handleVerifyOTP` → `apiService.verifyCode` → endpoint `ActiveDirectory/VerifyRecoveryCode`

### Escenario 5 — OTP incorrecto
- **Step inicial:** `recovery-otp`
- **Pasos:** Ingresar un código de 6 dígitos incorrecto → Verificar
- **Esperado:** Permanece en step `"recovery-otp"`. Se muestra PopUpAlert con mensaje de error. No avanza a `"recovery-newpass"`.
- **⚠️ Deuda conocida:** Verificar cuántos intentos incorrectos se permiten antes de bloquear.
- **Si falla investigar:** `handleVerifyOTP` → respuesta de `apiService.verifyCode` → manejo del error en el catch

### Escenario 6 — OTP expirado (timer agotado)
- **Step inicial:** `recovery-otp` con `otpTimer` llegando a 0
- **Pasos:** Esperar a que el temporizador llegue a `0:00` → Intentar verificar cualquier código
- **Esperado:** El temporizador muestra `0:00`. La API rechaza el código con mensaje de expiración. No avanza al paso siguiente.
- **Si falla investigar:** `OTPVerificationForm.jsx` (render del timer) y la respuesta de `VerifyRecoveryCode` cuando el request ha expirado en BD

### Escenario 7 — Reenviar OTP
- **Step inicial:** `recovery-otp` con timer activo
- **Pasos:** Clic en el botón de reenviar código
- **Esperado:** PopUpAlert de éxito con email enmascarado. Timer reinicia al valor completo (VITE_OTP_EXPIRATION_MINUTES × 60 segundos). Se genera y registra un nuevo recoveryId.
- **Si falla investigar:** `handleResendOTP` → `apiService.createRecoveryRequest` → `mailService.sendMail`

### Escenario 8 — Restaurar sesión desde URL con ?rid=
- **Step inicial:** `identify` (página recién cargada con parámetro en URL)
- **Pasos:** Navegar a `http://[host]/home?rid=[recoveryId-válido]`
- **Esperado:** La app detecta `rid` en URL, llama `apiService.getRecoveryInfo`, y si el request está activo, salta directamente a step `"recovery-otp"` con el email enmascarado y el timer con los minutos restantes reales. La URL se limpia (elimina `?rid=`).
- **Si falla investigar:** `useEffect` inicial en `containers/index.jsx` → `apiService.getRecoveryInfo` → lógica de mapeo de respuesta (capitalización flexible con `||`)

### Escenario 9 — Restaurar sesión desde localStorage
- **Step inicial:** `identify` (página recién cargada, sin `?rid=` en URL, con `recovery_session` en localStorage)
- **Pasos:** Cerrar y reabrir el browser antes de que expire `expiryTimestamp`
- **Esperado:** La app detecta `recovery_session` en localStorage, verifica que `expiryTimestamp > Date.now()`, y restaura step `"recovery-otp"` con los datos de sesión guardados.
- **Si falla investigar:** Segundo bloque del `useEffect` inicial → verificación de `session.expiryTimestamp`

### Escenario 10 — Cancelar recuperación activa
- **Step inicial:** `recovery-otp`
- **Pasos:** Clic en el botón de cancelar
- **Esperado:** `localStorage.removeItem("recovery_session")` se ejecuta. Step regresa a `"identify"`. recoveryId y timer se limpian.
- **Si falla investigar:** `handleCancelRecovery` en `containers/index.jsx`

### Escenario 11 — Cambio de contraseña exitoso
- **Step inicial:** `recovery-newpass`
- **Pasos:** Ingresar nueva contraseña válida → confirmarla → Guardar
- **Esperado:** Step cambia a `"final-success"`. Se muestra mensaje de éxito con botón al Portal Académico.
- **Si falla investigar:** `handleSetPassword` → `apiService.setPassword` → endpoint `ActiveDirectory/ChangePassword`

## Formato de resultado

```
[ ] Escenario N — [Nombre]
    Step inicial: [nombre del step]
    Pasos: [descripción breve]
    Esperado: [resultado esperado]
    Observado: _______________
    ✅ OK / ❌ FALLO / ⏭️ NO PROBADO
    [Si FALLO: dónde investigar]
```

Al finalizar:
```
RESULTADO: [X]/11 escenarios OK
REGRESIONES DETECTADAS: [lista o "Ninguna"]
DEUDA VISIBLE EN PRUEBAS: [comportamiento de items de deuda conocida observado]
```
