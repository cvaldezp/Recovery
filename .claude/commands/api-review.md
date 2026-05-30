Ejecuta una revisión del endpoint o controller indicado en AppRecovery.Api.

Controller o endpoint a revisar: $ARGUMENTS

Lee CLAUDE.md para obtener el contexto de la API, los patrones establecidos y la deuda técnica documentada. Si no se indica un archivo específico, revisar `RecoveryController.cs`.

## Dimensiones de revisión

### 1. Métodos HTTP correctos
- ¿Los endpoints que mutan estado usan POST (no GET)?
- ¿Los endpoints GET son idempotentes (no producen efectos secundarios)?
- ¿El routing `[Route]` es consistente con el patrón `api/[controller]`?

### 2. Validación de request
- ¿Los action methods verifican `ModelState.IsValid` antes de procesar?
- ¿Los ViewModels tienen DataAnnotations apropiados?
- ¿Los parámetros de entrada están validados antes de usarse en operaciones de negocio?

### 3. Consistencia del envelope de respuesta
- ¿Los endpoints de éxito retornan objetos consistentes (siempre con `success: true`)?
- ¿Los endpoints de error retornan `BadRequest(new { message = ... })` consistentemente?
- ¿Los mensajes de error son suficientemente descriptivos para el frontend sin revelar detalles internos?

### 4. Separación de responsabilidades
- ¿Los controllers solo hacen: validar modelo, llamar servicio, retornar respuesta?
- ¿Hay lógica de negocio directamente en el controller que debería estar en un servicio?
- ¿Los servicios retornan objetos Result con `IsSuccessful` y `ErrorMessage`?

### 5. CORS y seguridad de API
- ¿Los endpoints POST son apropiados para ser llamados desde el frontend React?
- ¿Hay validación del origen del request (si aplica)?
- ¿Los datos sensibles (contraseñas, OTP completo) no aparecen en las respuestas?
- ¿Los logs dentro del controller evitan registrar datos sensibles?

### 6. Manejo de sesión
- ¿El uso de `HttpContext.Session` es apropiado para el dato almacenado?
- ¿El cooldown de reenvío de código (60s) está implementado correctamente con Session?
- ¿La sesión es stateful en múltiples nodos? (riesgo si hay balanceo de carga)

### 7. Antipatrones C#
- ¿Hay `Console.WriteLine` en lugar de `ILogger`?
- ¿Hay `new HttpClient()` en métodos (debe usar IHttpClientFactory)?
- ¿Hay `.Result` o `.Wait()` en métodos async?

### 8. Funcionalidad en uso real
- ¿Los endpoints del controller son realmente llamados desde `apiService.jsx`?
- ¿Hay endpoints en el controller que el frontend no usa (dead code)?
- ¿El frontend llama APIs externas directamente que deberían pasar por este controller?

## Formato de salida

```
API REVIEW — $ARGUMENTS
Archivo: [ruta relativa]
Endpoints analizados: [lista de rutas]

MÉTODOS HTTP:
  ✅/⚠️/❌  [endpoint] — [método] — [hallazgo]

VALIDACIÓN:
  ✅/⚠️/❌  [hallazgo] → [línea si aplica]

CONSISTENCIA DE RESPUESTAS:
  ✅/⚠️/❌  [hallazgo]

SEPARACIÓN DE RESPONSABILIDADES:
  ✅/⚠️/❌  [hallazgo]

SEGURIDAD:
  [ALTO/MEDIO/BAJO] — [Confirmado/Sospechado/Hipótesis] — [hallazgo] → [línea]

ANTIPATRONES C#:
  [hallazgo o "Sin antipatrones detectados"]

ENDPOINTS EN USO REAL (vs apiService.jsx):
  ✅ En uso: [lista]
  ⚠️ Sin llamada conocida desde frontend: [lista]
  ℹ️ Frontend llama directamente a API externa en lugar de este endpoint: [lista]

RESUMEN:
  [N] hallazgos — [X] a resolver / [Y] advertencias

RECOMENDACIÓN:
  ✅ Listo para PR / ⚠️ Revisar advertencias / ❌ Resolver hallazgos primero
```
