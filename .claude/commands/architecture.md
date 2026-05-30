Evalúa arquitectónicamente la propuesta indicada para este proyecto React + Vite + ASP.NET Core API.

Propuesta a evaluar: $ARGUMENTS

Lee CLAUDE.md para obtener la arquitectura de capas, patrones establecidos y restricciones de infraestructura del proyecto. Luego usa el agente `architect` para ejecutar la evaluación en 6 dimensiones.

## Dimensiones de evaluación

### Dimensión 1 — Separación de capas

*En la API (AppRecovery.Api):*
¿La propuesta respeta la jerarquía Controller → Service → Repository → Client?
¿Introduce lógica de negocio en una capa incorrecta?

*En el frontend (AppRecovery.Web):*
¿La propuesta coloca lógica de negocio en componentes (incorrecto) o en el container `Home` / services (correcto)?
¿Los componentes nuevos son presentacionales o mezclan lógica de negocio?
¿Las llamadas API nuevas pasan por `apiService.jsx` o son directas con axios?

### Dimensión 2 — Patrones establecidos

*API:*
¿Las operaciones de servicio nuevas retornan un objeto Result con `IsSuccessful` y `ErrorMessage`?
¿Las nuevas dependencias se abstraen con interfaces y se registran en DI?
¿Los repositorios usan únicamente stored procedures?

*Frontend:*
¿Los formularios usan `react-final-form` con funciones `validate` separadas?
¿Los errores se muestran vía `PopUpAlert` o `Swal` (no `alert()` nativo)?
¿Las llamadas API tienen manejo de error en el catch con `showAlert`?

### Dimensión 3 — Dependencias nuevas
Si la propuesta introduce un paquete npm o NuGet nuevo:
- ¿Existe una alternativa nativa que logre lo mismo?
- ¿Genera conflicto con las dependencias existentes?
- ¿Cuál es el historial de mantenimiento del paquete?

### Dimensión 4 — Impacto en seguridad
¿La propuesta afecta el flujo de OTP, cambio de contraseña en AD, o generación de tokens?
¿Introduce nuevas variables VITE_* con información sensible?
¿Expone datos en localStorage, sessionStorage o logs de consola?
¿Requiere ejecutar `/security-check` después de implementar?
¿La propuesta mejora o empeora la deuda de OTP en frontend (Math.random)?

### Dimensión 5 — Impacto operativo
¿Afecta el modelo de despliegue (IIS inprocess para API, dist/ estático para frontend)?
¿Requiere nuevas variables VITE_* o nuevas entradas en appsettings?
¿Tiene implicaciones para CORS o HAProxy?
¿Requiere nuevos permisos para el AppPool?

### Dimensión 6 — Complejidad vs. valor
¿La propuesta resuelve un problema real y concreto?
¿Existe una solución más simple que logre el mismo objetivo?
¿La complejidad introducida está justificada?

## Formato de salida

```
EVALUACIÓN ARQUITECTÓNICA
Propuesta: $ARGUMENTS
Fecha: [fecha]

VEREDICTO: ✅ APROBAR / ⚠️ APROBAR CON CONDICIONES / ❌ NO RECOMENDADO

DIMENSIONES:
  ✅/⚠️/❌  Separación de capas      → [detalle — API y/o Frontend]
  ✅/⚠️/❌  Patrones establecidos    → [detalle]
  ✅/⚠️/❌  Dependencias             → [detalle]
  ✅/⚠️/❌  Impacto en seguridad     → [detalle]
  ✅/⚠️/❌  Impacto operativo        → [detalle]
  ✅/⚠️/❌  Complejidad vs. valor    → [detalle]

CONDICIONES PARA APROBAR (si aplica):
  → [cambio requerido antes de implementar]

ALTERNATIVA SUGERIDA (si no se aprueba):
  → [propuesta más simple]

¿Requiere ADR en docs/decisions.md?
  [Sí — descripción de la decisión / No]
```
