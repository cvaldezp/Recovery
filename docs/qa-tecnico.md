# QA Técnico — AppRecovery.Web

> **Rol:** QA Técnico. **Fecha:** 2026-05-30. **Alcance:** verificación técnica de build, imports, variables y referencias.
> **Método:** ejecución real de comandos sobre `AppRecovery.Web`. Sin modificar código. Resultados reproducibles.
> **Complementa:** [`qa-plan.md`](qa-plan.md) (casos funcionales) · [`trazabilidad-tecnica-frontend.md`](trazabilidad-tecnica-frontend.md).

---

## Resumen ejecutivo

| Verificación | Resultado |
|---|---|
| `npm run build` | ✅ **PASA** (11.766 módulos, 10.55s) |
| Imports locales resuelven | ✅ 16/16 |
| Variables `VITE_*` usadas vs. definidas | ✅ 19/19 definidas |
| Referencias muertas (`axiosHandler`, `AppRecovery.Api`, `localhost/7109`) | ✅ Ninguna en código |
| TODO/FIXME reales | ✅ Ninguno (solo falsos positivos) |

**Veredicto:** el proyecto compila y no presenta errores técnicos bloqueantes. Observaciones no bloqueantes en §5.

---

## 1. Build de producción

**Comando:** `cd AppRecovery.Web && npm run build` (= `cross-env NODE_ENV=production vite build`).

**Resultado:** ✅ éxito.

```
vite v7.3.2 building client environment for production...
✓ 11766 modules transformed.
Generated an empty chunk: "react".
dist/index.html                  0.89 kB │ gzip:   0.46 kB
dist/assets/index-eFSgubmW.css   3.52 kB │ gzip:   1.33 kB
dist/assets/react-l0sNRNKZ.js    0.00 kB │ gzip:   0.02 kB
dist/assets/emotion-DnzENHZ5.js 34.74 kB │ gzip:  13.88 kB
dist/assets/mui-CAafpnr0.js    215.94 kB │ gzip:  65.36 kB
dist/assets/index-CLXzkqBZ.js  402.53 kB │ gzip: 126.92 kB
✓ built in 10.55s
```

- **0 errores**, 0 warnings de compilación.
- **Aviso no bloqueante:** `Generated an empty chunk: "react"` — un chunk `react` queda vacío (0.00 kB) por la configuración de `manualChunks` en `vite.config.js`. No afecta el funcionamiento; es solo ruido de bundling (ver §5.1).
- **Bundle principal:** `index-*.js` 402.53 kB (126.92 kB gzip) + `mui-*.js` 215.94 kB. Tamaño razonable para una SPA MUI.

---

## 2. Revisión de imports

**Método:** extracción de todos los imports locales (`./` y `../`) en `src/` y verificación de resolución. El build (11.766 módulos transformados) confirma que **todos los imports resuelven**; un import roto habría abortado el build.

**Imports locales detectados (16, todos resueltos):**

| Import | Archivo destino | Estado |
|---|---|---|
| `./App.jsx` | `src/App.jsx` | ✅ |
| `./routes` | `src/routes/index.jsx` | ✅ |
| `./services/auth` | `src/services/auth.jsx` | ✅ |
| `./styles/theme` | `src/styles/theme.jsx` | ✅ |
| `../containers` | `src/containers/index.jsx` | ✅ |
| `../components/ErrorPage` | `src/components/ErrorPage.jsx` | ✅ |
| `../components/IdentifyForm` | `src/components/IdentifyForm.jsx` | ✅ |
| `../components/OTPVerificationForm` | `src/components/OTPVerificationForm.jsx` | ✅ |
| `../components/NewPasswordForm` | `src/components/NewPasswordForm.jsx` | ✅ |
| `../components/SuccessView` | `src/components/SuccessView.jsx` | ✅ |
| `../components/PopUpAlert` | `src/components/PopUpAlert.jsx` | ✅ |
| `../config/appConfig` | `src/config/appConfig.js` | ✅ |
| `../config/emailTemplates` | `src/config/emailTemplates.js` | ✅ |
| `../services/apiService` | `src/services/apiService.jsx` | ✅ |
| `../services/mailService` | `src/services/mailService.js` | ✅ |
| `../styles/theme` | `src/styles/theme.jsx` | ✅ |

> Nota técnica: `theme` se importa desde dos rutas relativas distintas (`./styles/theme` en `App.jsx` y `../styles/theme` en `OTPVerificationForm.jsx`/`containers`), ambas apuntan al mismo archivo. Correcto.

**Imports de CSS:** `App.css` e `index.css` se importan en `App.jsx`/`main.jsx`/`containers`; presentes y resueltos (build OK).

**Conclusión:** ✅ sin imports rotos ni archivos referenciados inexistentes.

---

## 3. Revisión de variables de entorno

**Método:** comparar todas las `import.meta.env.VITE_*` usadas en `src/` contra las claves definidas en `AppRecovery.Web/.env`.

### 3.1 Variables usadas por el código y definidas en `.env` — ✅ 19/19

```
VITE_API_GENERAL_ROOT          VITE_MAIL_CLIENT_ID            VITE_UI_FULL_NAME
VITE_API_TOKEN_BASE_URL        VITE_MAIL_CLIENT_SECRET       VITE_UI_PRIMARY_COLOR
VITE_API_TOKEN_CLIENT_ID       VITE_MAIL_GRANT_TYPE          VITE_UI_SECONDARY_COLOR
VITE_API_TOKEN_CLIENT_SECRET   VITE_MAIL_SCOPE               VITE_UI_SHORT_NAME
VITE_ENABLE_BANNER             VITE_MAIL_SEND_URL            VITE_UI_SUPPORT_EMAIL
VITE_ENABLE_CEDULA             VITE_MAIL_SISTEMA_SOLICITANTE
VITE_ENABLE_PASAPORTE          VITE_OTP_EXPIRATION_MINUTES
```

**Ninguna variable usada está ausente del `.env`.** No hay riesgo de `undefined` por variable faltante.

### 3.2 Variables built-in de Vite usadas
- `import.meta.env.DEV` — built-in (gating de logs). Correcto.

### 3.3 Variables definidas en `.env` pero NO usadas por el código (informativo)
| Variable | Observación |
|---|---|
| `VITE_ENVIRONMENT` | Definida; no referenciada en `src/`. Metadato de entorno. |
| `VITE_WEB_VERSION` | Definida; no referenciada en `src/`. Metadato de versión. |

No son errores; son metadatos sin consumo en el código actual. Pueden conservarse para trazabilidad de despliegue o documentarse como no usados.

---

## 4. Revisión de referencias

**Método:** búsqueda en `src/` de referencias a artefactos retirados o de entornos incorrectos.

| Referencia buscada | Resultado | Detalle |
|---|---|---|
| `axiosHandler` | ✅ Ninguna | El archivo `axiosHandler.jsx` no existe; el interceptor Bearer vive en `apiService.jsx:67-72`. (Mencionado en CLAUDE.md/arquitectura — discrepancia documental, no de código.) |
| `AppRecovery.Api` | ✅ Ninguna | No hay referencias al backend retirado. |
| `localhost` / `7109` | ✅ Ninguna | No hay endpoints locales/del backend retirado. |
| `TODO` / `FIXME` / `XXX` | ✅ Ninguno real | Las coincidencias son **falsos positivos**: la cadena `xxxx` de placeholders de ejemplo (`"Ej. 00xxxxxx"`, `"Ej. 17xxxxxxx6"`, `"Ej. A18xxx35N"` en `IdentifyForm.jsx`) y comentarios normales. No hay marcadores de deuda en código. |

**Conclusión:** ✅ el código está limpio de referencias a componentes retirados y de endpoints de desarrollo locales.

---

## 5. Observaciones no bloqueantes

### 5.1 Chunk `react` vacío
El build emite `Generated an empty chunk: "react"` y `dist/assets/react-*.js` pesa 0.00 kB. Indica que la regla de `manualChunks` para `react` en `vite.config.js` no captura módulos (probablemente React queda absorbido en otro chunk). Cosmético; no afecta el runtime. Acción sugerida (futura): ajustar/eliminar esa regla de `manualChunks`.

### 5.2 Variables de entorno sin uso
`VITE_ENVIRONMENT` y `VITE_WEB_VERSION` definidas pero no consumidas (§3.3). Decidir si exponerlas en la UI (p. ej. versión en footer) o documentarlas como metadatos.

### 5.3 Vulnerabilidad de dependencias
`npm install` reporta **1 vulnerabilidad de severidad alta** (`npm audit`). No bloquea el build. Recomendado: ejecutar `npm audit` en un paso de QA aparte para evaluar `npm audit fix` sin romper versiones mayores.

### 5.4 Discrepancias funcionales conocidas (fuera del alcance de "build limpio")
Estas **no** afectan la compilación, pero el lector técnico debe conocerlas (detalladas en `trazabilidad-tecnica-frontend.md` §11):
- `documentTypes` vs `documentTypeSettings` → las flags `VITE_ENABLE_*` no afectan el dropdown.
- Requisito "carácter especial" mostrado pero no validado en `NewPasswordForm`.
- `getByPasaporte` es un stub.
- `createTheme` del container es código muerto (no envuelto en `ThemeProvider`).

---

## 6. Tabla de validación técnica

| Validación | Resultado | Observación |
|---|---|---|
| `npm run build` | ✅ PASA | 11.766 módulos, 10.55s, 0 errores |
| Imports locales | ✅ 16/16 | Todos resuelven; sin imports rotos |
| Archivos referenciados existen | ✅ | Confirmado por build |
| `VITE_*` usadas definidas en `.env` | ✅ 19/19 | Ninguna faltante |
| `import.meta.env` no definidas | ✅ | Solo `DEV` (built-in) + 19 `VITE_*` definidas |
| Variables `.env` sin uso | ⚠️ Informativo | `VITE_ENVIRONMENT`, `VITE_WEB_VERSION` |
| Referencia `axiosHandler` en código | ✅ Ninguna | Solo en docs (discrepancia documental) |
| Referencia `AppRecovery.Api` | ✅ Ninguna | — |
| Referencia `localhost`/`7109` | ✅ Ninguna | — |
| TODO/FIXME reales | ✅ Ninguno | Falsos positivos por placeholders `xxxx` |
| Chunk `react` vacío | ⚠️ No bloqueante | Ajuste de `manualChunks` (cosmético) |
| `npm audit` | ⚠️ No bloqueante | 1 vulnerabilidad alta — evaluar aparte |

---

### Cómo reproducir esta revisión

```bash
cd AppRecovery.Web
npm install
npm run build                                   # debe terminar en "✓ built in ..."
# Variables usadas vs definidas:
grep -rhoE 'import\.meta\.env\.VITE_[A-Z_]+' src | sed 's/import.meta.env.//' | sort -u
# Referencias retiradas:
grep -rniE "axiosHandler|AppRecovery\.Api|localhost|7109" src/
```
