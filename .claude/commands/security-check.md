Ejecuta una auditoría de seguridad completa del proyecto AppRecovery_Modern.

Lee CLAUDE.md para obtener el contexto del proyecto y la tabla de deuda técnica. Usa el agente `security-auditor` para analizar los archivos críticos y verificar los 8 requisitos de seguridad. Cada hallazgo debe clasificarse como **Confirmado**, **Sospechado** o **Hipótesis** antes de asignar severidad.

## Requisitos a verificar

### 1. OTP generado con Math.random() en frontend
- **Archivo:** `AppRecovery.Web/src/containers/index.jsx`
- **Buscar:** `Math.random()` o `Math.floor(100000 + Math.random()` dentro de `handleIdentifySubmit` o `handleResendOTP`
- **Clasificación esperada:** Confirmado (el patrón es visible en el código)
- **Riesgo si confirma:** `Math.random()` no es criptográficamente seguro. Un atacante con acceso al algoritmo de PRNG del motor JS puede predecir códigos generados. Alternativa segura: mover generación al backend con `RandomNumberGenerator` o usar `crypto.getRandomValues()` mínimo en frontend.

### 2. IP hardcodeada como "127.0.0.1"
- **Archivo:** `AppRecovery.Web/src/containers/index.jsx`
- **Buscar:** La cadena literal `"127.0.0.1"` dentro de los payloads de `CreateRecoveryRequest`
- **Clasificación esperada:** Confirmado (si el string aparece)
- **Riesgo si confirma:** El campo Ip del request de recuperación siempre registra `127.0.0.1` — pierde valor de auditoría y trazabilidad. No impide la operación pero elimina capacidad forense.

### 3. VITE_MAIL_CLIENT_SECRET expuesto al browser
- **Archivo:** `AppRecovery.Web/src/services/mailService.js`
- **Buscar:** Uso de `import.meta.env.VITE_MAIL_CLIENT_SECRET` dentro de `getAccessToken`
- **Clasificación esperada:** Confirmado si el patrón existe
- **Riesgo si confirma:** Las variables `VITE_*` son bundleadas por Vite en el JavaScript servido al browser. El `client_secret` OAuth del servicio de correo es visible para cualquier usuario que abra DevTools → Sources. Cualquiera puede obtener tokens de acceso al servicio de correo institucional.

### 4. ClientSecret OAuth en appsettings.json en texto plano
- **Archivo:** `AppRecovery.Api/appsettings.json`
- **Buscar:** Valor concreto en `OAuthSettings.ClientSecret` que no sea placeholder vacío o `"REPLACE_ME"`
- **Clasificación esperada:** Confirmado si el valor no es placeholder
- **Riesgo si confirma:** Si el archivo se commitea a git, el secreto queda en el historial permanentemente.

### 5. reCAPTCHA no validado server-side en la API
- **Archivos:** `AppRecovery.Api/Controllers/RecoveryController.cs`, `AppRecovery.Api/Program.cs`
- **Buscar:** Llamada HTTP a `https://www.google.com/recaptcha/api/siteverify` en los métodos POST del controlador, o middleware que valide el token reCAPTCHA
- **Clasificación esperada:** Sospechado si no se encuentra la llamada (el reCAPTCHA está configurado en appsettings pero puede no estar implementado en el controller)
- **Riesgo si confirma:** El reCAPTCHA en el frontend es bypasseable — si el API no valida, los bots pueden llamar directamente a los endpoints sin restricción.

### 6. CORS no configurado o demasiado permisivo en la API
- **Archivos:** `AppRecovery.Api/Program.cs` (si existe)
- **Buscar:** `builder.Services.AddCors` y `app.UseCors` — verificar política de orígenes permitidos
- **Clasificación esperada:** Sospechado si no se encuentra Program.cs o si la política es `AllowAnyOrigin`
- **Riesgo si confirma:** Sin CORS restrictivo, cualquier origen puede hacer requests a la API. En producción, debe restringirse al dominio del frontend.

### 7. AllowedHosts con wildcard en configuración
- **Archivo:** `AppRecovery.Api/appsettings.json`
- **Buscar:** `"AllowedHosts": "*"`
- **Clasificación esperada:** Confirmado para Development (aceptable), Hipótesis para Production (depende de si existe appsettings.Production.json)
- **Riesgo en producción:** Vulnerable a Host header injection si no se restringe.

### 8. console.error con datos de respuesta del servidor en mailService
- **Archivo:** `AppRecovery.Web/src/services/mailService.js`
- **Buscar:** `console.error` que loguea `error.response.data` o el objeto completo de error del servidor
- **Clasificación esperada:** Confirmado si el patrón existe
- **Riesgo si confirma:** Las respuestas de error del servidor de identidad pueden contener información sobre la configuración interna. Aunque es información de consola, puede ser útil para reconocimiento.

## Formato de salida requerido

```
╔══════════════════════════════════════════════════╗
║   AUDITORÍA DE SEGURIDAD — AppRecovery_Modern    ║
║   Fecha: [fecha]                                 ║
╚══════════════════════════════════════════════════╝

✅/❌  [Nombre del requisito]
      Clasificación: [Confirmado / Sospechado / Hipótesis]
      Archivo: [ruta:línea si aplica]
      Estado: [descripción concisa del hallazgo]

─────────────────────────────────────────────────
RESULTADO: [X]/8 requisitos cumplidos

PENDIENTES POR CLASIFICACIÓN:
  Confirmados:  [lista]
  Sospechados:  [lista — requieren verificación adicional]
  Hipótesis:    [lista — requieren acceso a runtime o archivos no disponibles]

VEREDICTO:
  ✅ Sin hallazgos Confirmados críticos — revisar Sospechados antes de PR
  ❌ No hacer PR hasta resolver los hallazgos Confirmados listados
```
