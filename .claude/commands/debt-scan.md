Evalúa la deuda técnica y el nivel de riesgo antes de modificar un módulo.

Módulo a analizar: $ARGUMENTS

## Pasos

**Paso 1 — Localizar el archivo**
Busca el archivo correspondiente a `$ARGUMENTS` usando estos patrones en orden:

*Frontend (AppRecovery.Web):*
- `AppRecovery.Web/src/containers/$ARGUMENTS.jsx`
- `AppRecovery.Web/src/components/$ARGUMENTS.jsx`
- `AppRecovery.Web/src/services/$ARGUMENTS.jsx`
- `AppRecovery.Web/src/services/$ARGUMENTS.js`
- `AppRecovery.Web/src/config/$ARGUMENTS.js`

*API (AppRecovery.Api):*
- `AppRecovery.Api/Services/Implementations/$ARGUMENTS.cs`
- `AppRecovery.Api/Controllers/$ARGUMENTS.cs`
- `AppRecovery.Api/Clients/Implementations/$ARGUMENTS.cs`
- `AppRecovery.Api/Repositories/Implementations/$ARGUMENTS.cs`
- `AppRecovery.Api/Utils/$ARGUMENTS.cs`

Si hay múltiples coincidencias, listarlas y analizar la más relevante.

**Paso 2 — Leer el archivo completo**

**Paso 3 — Cruzar con CLAUDE.md**
Identificar qué items de la tabla de deuda técnica en CLAUDE.md afectan directamente a este módulo.

**Paso 4 — Detectar antipatrones según el tipo de archivo**

*Para archivos JS/JSX (frontend):*

| Antipatrón | Qué buscar | Severidad |
|---|---|---|
| OTP inseguro | `Math.random()` para generar códigos | 🔴 Crítica |
| Secret expuesto | `import.meta.env.VITE_*SECRET*` o `*CLIENT_SECRET*` | 🔴 Crítica |
| Llamada API directa | `axios.get/post` fuera de `apiService.jsx` o `mailService.js` | 🟠 Alta |
| Logger incorrecto | `console.log` en código de producción | 🟡 Media |
| IP hardcodeada | String literal `"127.0.0.1"` en payload | 🟡 Media |
| Lógica en componente | Llamadas a API o validaciones de negocio dentro de componentes presentacionales | 🟡 Media |
| Duplicación | Función duplicada también presente en otro archivo (ej. maskEmail) | 🟢 Baja |

*Para archivos C# (API):*

| Antipatrón | Qué buscar | Severidad |
|---|---|---|
| Logger incorrecto | `Console.WriteLine` o `Console.Write(` | 🟡 Media |
| HttpClient mal gestionado | `new HttpClient()` dentro de un método | 🟠 Alta |
| Async bloqueante | `.Result` o `.Wait()` en contexto async | 🟠 Alta |
| Estado compartido sin protección | Campo `static` mutable sin `lock` | 🔴 Crítica |
| Excepción silenciada | `catch` vacío o con solo un comentario | 🟡 Media |
| Código muerto | Métodos o bloques completos comentados | 🟢 Baja |
| Violación de capa | Acceso a BD directamente desde Service sin repositorio | 🟠 Alta |

**Paso 5 — Calcular nivel de riesgo de modificación**

| Nivel | Criterio |
|---|---|
| 🟢 BAJO | Sin antipatrones, lógica limpia, sin items de deuda en CLAUDE.md |
| 🟡 MEDIO | 1-2 antipatrones de baja severidad, o 1 item de deuda media |
| 🟠 ALTO | 3+ antipatrones o al menos 1 de alta severidad |
| 🔴 CRÍTICO | Antipatrón de severidad Crítica, o módulo relacionado con OTP/AD/auth |

## Formato de salida

```
DEBT SCAN — $ARGUMENTS
Archivo: [ruta relativa]
Tipo: [Frontend JSX/JS / Backend C#]
Líneas: [N]

DEUDA EN TABLA CLAUDE.md:
  [item de deuda relacionado] → Prioridad: [nivel] | Estado: [Pendiente/✅ Resuelto]
  [o "Ningún item registrado"]

ANTIPATRONES DETECTADOS EN CÓDIGO:
  🔴/🟠/🟡/🟢  [descripción] → línea [N]
  [o "Ninguno detectado"]

CÓDIGO MUERTO:
  [descripción o "Ninguno"]

RIESGO DE MODIFICACIÓN: [🟢 BAJO / 🟡 MEDIO / 🟠 ALTO / 🔴 CRÍTICO]

RECOMENDACIÓN:
  [🟢 BAJO]    Proceder. Evitar introducir nuevos antipatrones.
  [🟡 MEDIO]   Proceder con atención. Anotar si introduces deuda nueva.
  [🟠 ALTO]    Considerar proponer un PR separado para limpiar deuda antes
               de agregar funcionalidad.
  [🔴 CRÍTICO] Proponer limpieza de deuda como prerequisito. No agregar
               funcionalidad sobre código en este estado.

RECORDATORIO: Si resuelves algún item de deuda en este PR →
  Cambiar "Pendiente" a "✅ Resuelto (YYYY-MM-DD)" en tabla de CLAUDE.md
```
