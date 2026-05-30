Analiza un incidente operativo en AppRecovery_Modern y genera hipótesis de causa raíz con plan de diagnóstico.

Descripción del incidente: $ARGUMENTS

Lee CLAUDE.md para obtener el contexto de infraestructura (IIS inprocess para la API, frontend estático Vite, HAProxy, SQL Server con Integrated Security, APIs externas de USFQ). Coordina el análisis entre los agentes `infra-admin` y `devops` según la capa afectada.

## Paso 1 — Recopilar contexto

Si la descripción en `$ARGUMENTS` no incluye todos estos datos, solicitarlos antes de continuar:

- ¿Cuándo comenzó el incidente? (fecha, hora aproximada)
- ¿Qué comportamiento exacto se observa? (error HTTP, pantalla en blanco, error JS en consola, mensaje de error en la UI)
- ¿Afecta a todos los usuarios o solo algunos? ¿Es reproducible?
- ¿Hubo algún deploy (frontend o API), reinicio de IIS o cambio de configuración reciente?
- ¿Hay logs disponibles? (pegar en el chat si es posible)
- ¿El error aparece en la consola del browser o en logs del servidor?

## Paso 2 — Clasificar el incidente por capa probable

| Síntoma observado | Capa probable | Agente a invocar |
|---|---|---|
| Pantalla en blanco al cargar la app | Frontend / Vite build / IIS estático | `devops` |
| Error JS en consola del browser (module not found, etc.) | Vite build / dist/ desactualizado | `devops` |
| Error CORS en consola del browser | Configuración CORS en API / HAProxy | `infra-admin` |
| Error 500 en todas las llamadas al API | IIS / AppPool / crash de la API | `infra-admin` |
| Error 500 solo en una llamada específica | Código de la API | Analizar directamente |
| OTP no llega al correo | mailService / OAuth VITE_MAIL_* / servicio de correo USFQ | `devops` |
| Error "No se pudo autenticar con el servicio de correos" | VITE_MAIL_CLIENT_SECRET / VITE_API_TOKEN_BASE_URL | `devops` |
| Timer OTP expira antes de tiempo | VITE_OTP_EXPIRATION_MINUTES mal configurado / reloj del servidor | Analizar directamente |
| Sesión no se restaura desde localStorage | Cambio en estructura de datos de recovery_session | Analizar directamente |
| Error al cambiar contraseña en AD | Active Directory API / conectividad | `infra-admin` |
| Error de conexión a base de datos (API) | SQL Server / AppPool identity / permisos | `infra-admin` |
| Loop de redirección | HAProxy / ForwardedHeaders | `infra-admin` |
| API lenta o sin respuesta | Performance / thread pool | `devops` |

## Paso 3 — Fuentes de log a revisar

| Fuente | Ubicación | Qué buscar |
|---|---|---|
| **Browser Console** | DevTools → Console | Errores JS, errores de red (CORS, 4xx, 5xx), warnings de React |
| **Browser Network** | DevTools → Network | Request/response de cada llamada API, headers CORS, payload |
| **App API (stdout)** | `logs\stdout*.log` (solo si `stdoutLogEnabled=true`) | Excepciones .NET, stack traces |
| **Event Viewer — Application** | `eventvwr.msc` → Windows Logs → Application | Errores de IIS ANCM, crashes de AppPool |
| **IIS Logs** | `%SystemDrive%\inetpub\logs\LogFiles\` | Códigos HTTP 500/503, tiempos de respuesta |
| **HAProxy Logs** | Según configuración del servidor HAProxy | Conexiones rechazadas, timeouts upstream |
| **SQL Server Error Log** | SQL Server Management Studio → Management → SQL Server Logs | Errores de conexión |

## Paso 4 — Generar hipótesis ordenadas

Basándose en el síntoma y la capa identificada, generar entre 3 y 5 hipótesis ordenadas de más a menos probable. Para cada una:

- Descripción de la hipótesis
- Evidencia que la apoyaría
- Comando o acción para confirmarla en menos de 5 minutos
- Mitigación inmediata si se confirma

## Formato de salida

```
INCIDENT REVIEW
Incidente: $ARGUMENTS
Fecha de análisis: [fecha]

INFORMACIÓN ADICIONAL REQUERIDA:
  [Lista de preguntas o "Contexto completo — proceder al análisis"]

CAPA PROBABLE: [nombre de la capa]

FUENTES DE LOG A REVISAR (en orden de prioridad):
  1. [Fuente]: [ubicación] — buscar: [qué]
  2. [Fuente]: [ubicación] — buscar: [qué]

HIPÓTESIS (orden de probabilidad):

  1. [Hipótesis más probable]
     Confirmar con: [comando/acción — tiempo estimado: Xmin]
     Mitigación inmediata: [acción de corto plazo]
     Solución definitiva: [corrección permanente]

  2. [Segunda hipótesis]
     Confirmar con: [comando/acción]
     Mitigación inmediata: [o "Ninguna disponible"]
     Solución definitiva: [corrección]

PLAN DE DIAGNÓSTICO (secuencia recomendada):
  Paso 1: [acción concreta] — ~[X] min
  Paso 2: [acción concreta] — ~[X] min

ESCALAMIENTO:
  Si no se resuelve en [X] minutos: escalar a [rol] con: [información a llevar]
```
