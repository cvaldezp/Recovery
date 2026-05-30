Ejecuta el checklist de revisión pre-despliegue para el entorno indicado.

Entorno destino: $ARGUMENTS
Valores válidos: `Development`, `Test`, `Production`

Lee CLAUDE.md para obtener la configuración de entornos, APIs externas y variables VITE_*. Usa el agente `devops` para verificaciones que requieran conocimiento operativo profundo.

Este proyecto tiene dos artefactos: **AppRecovery.Web (frontend Vite)** y **AppRecovery.Api (ASP.NET Core)**. Ambos deben revisarse.

## Sección A — Frontend (AppRecovery.Web)

Claude puede verificar estos puntos leyendo los archivos del proyecto:

**A1. Archivo .env correcto para el entorno**
Verificar existencia de `.env.$ARGUMENTS` o `.env.production` (según entorno). Si no existe, advertir que las variables VITE_* usarán valores de `.env` base.

**A2. VITE_API_GENERAL_ROOT apunta al entorno correcto**
Leer `.env.$ARGUMENTS` o `.env.production`:
- Development / Test: debe contener `api-account-devl.usfq.edu.ec`
- Production: debe contener `api-account.usfq.edu.ec` (sin `-devl`)

**A3. VITE_API_TOKEN_BASE_URL configurado**
Verificar que la URL del servidor de identidad OAuth está presente y no es vacía.

**A4. Sin valores de desarrollo en el .env de producción**
Si `$ARGUMENTS` es `Production`: verificar que `VITE_API_GENERAL_ROOT` no contiene `localhost`, `devl` o `dev`.

**A5. VITE_MAIL_CLIENT_SECRET — revisión de riesgo**
Si `$ARGUMENTS` es `Production`: recordar que esta variable queda expuesta en el bundle JavaScript. Verificar si el equipo ha tomado una decisión documentada sobre este riesgo o si está pendiente de resolución.

## Sección B — API (AppRecovery.Api)

**B1. ASPNETCORE_ENVIRONMENT correcta**
Leer configuración de `web.config` o `Properties/launchSettings.json` → verificar que el entorno coincide con `$ARGUMENTS`.

**B2. Servidor de base de datos correcto**
Leer `appsettings.$ARGUMENTS.json` → verificar `ConnectionStrings:conexionRecovery`:
- Development / Test: debe contener `D-SQL-DB-10`
- Production: debe contener `P-SQL-DB-10`

**B3. ApiBaseUrl correcta en OAuthSettings**
Leer `appsettings.$ARGUMENTS.json` → verificar `OAuthSettings:ApiBaseUrl`:
- Development / Test: debe contener `api-account-devl.usfq.edu.ec`
- Production: debe contener `api-account.usfq.edu.ec` (sin `-devl`)

**B4. AllowedHosts no es wildcard en producción**
Si `$ARGUMENTS` es `Production`: verificar que `AllowedHosts` ≠ `"*"` en `appsettings.Production.json`.

**B5. Sin valores de desarrollo en código de API**
Buscar en archivos `.cs` strings literales: `localhost`, `127.0.0.1` fuera de comentarios.

**B6. appsettings sin secretos de desarrollo en producción**
Si `$ARGUMENTS` es `Production`: verificar que `ClientSecret` no contiene el valor de desarrollo conocido y que `SecretKey` de reCAPTCHA es el correcto para producción.

## Verificaciones manuales requeridas

Estas no pueden automatizarse — se listan como recordatorio:

| # | Verificación | Responsable |
|---|---|---|
| C1 | dist/ del frontend desplegado en la ruta correcta del sitio IIS | DevOps |
| C2 | web.config del frontend tiene rewrite rule hacia index.html para SPA routing | DevOps |
| C3 | AppPool de la API tiene permisos en BD del entorno correcto | Infra/DBA |
| C4 | HAProxy enruta correctamente al servidor destino | Infra |
| C5 | Certificados SSL no vencen en los próximos 30 días | Infra |
| C6 | CORS del API permite el origen real del frontend en ese entorno | Desarrollador |

## Formato de salida

```
DEPLOYMENT REVIEW — Entorno: $ARGUMENTS
Fecha: [fecha]

FRONTEND (AppRecovery.Web):
VERIFICACIONES AUTOMÁTICAS ([X]/5):
  ✅/❌  [Nombre de la verificación]
         [Detalle si hay problema]

API (AppRecovery.Api):
VERIFICACIONES AUTOMÁTICAS ([X]/6):
  ✅/❌  [Nombre de la verificación]
         [Detalle si hay problema]

VERIFICACIONES MANUALES PENDIENTES:
  ☐  [C1] dist/ frontend desplegado
  ☐  [C2] SPA rewrite rule en web.config
  ☐  [C3] AppPool con permisos en BD
  ☐  [C4] HAProxy enruta correctamente
  ☐  [C5] Certificados SSL vigentes
  ☐  [C6] CORS configurado para este entorno

──────────────────────────────────────────────
VEREDICTO:
  ✅ LISTO PARA DEPLOY — Completar verificaciones manuales antes de proceder
  ❌ NO DEPLOYAR — Resolver primero: [lista de bloqueantes automáticos]
```
