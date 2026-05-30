Ejecuta una revisión del código frontend React para el archivo o componente indicado.

Componente o archivo a revisar: $ARGUMENTS

Lee CLAUDE.md para obtener el contexto del proyecto, la arquitectura de componentes y la deuda técnica documentada. Si no se indica un archivo específico, revisar `containers/index.jsx` como punto de entrada principal.

## Dimensiones de revisión

### 1. Tipo de módulo y responsabilidad
Identificar si el archivo es:
- **Container** (lógica de estado, orquestación de flujo, llamadas a services) — correcto en `src/containers/`
- **Component** (solo renderiza props, sin estado complejo) — correcto en `src/components/`
- **Service** (llamadas a APIs, lógica de integración) — correcto en `src/services/`

Verificar si la clasificación es correcta o si mezcla responsabilidades.

### 2. Estructura del state machine (solo para containers)
Verificar que las transiciones de paso son claras y que cada `setStep(...)` tiene justificación lógica.
Verificar que no hay transiciones de paso sin cleanup del estado anterior.

### 3. Llamadas a API
- ¿Las llamadas pasan por `apiService.jsx` o `mailService.js`? (correcto)
- ¿Hay llamadas directas con `axios` dentro del componente? (incorrecto — viola separación)
- ¿Los errores de API tienen manejo en catch con `showAlert`?
- ¿Se verifica `response.isSuccessful` antes de usar `response.result`?

### 4. Validación de formularios
- ¿Los formularios usan `react-final-form` con función `validate` separada?
- ¿Los mensajes de error son descriptivos y específicos?
- ¿Los campos de entrada tienen restricciones de formato (maxLength, pattern)?

### 5. Manejo de errores y UX
- ¿Los errores del servidor se muestran al usuario (PopUpAlert o Swal)?
- ¿Se manejan los casos de `response.errorMessages?.[0]` correctamente?
- ¿Hay estados de loading que eviten doble-submit?

### 6. Seguridad en frontend
- ¿Se almacena información sensible en localStorage sin necesidad? (recoveryId y maskedEmail son OK, contraseñas nunca)
- ¿Se usa `console.log` con datos de respuesta del servidor?
- ¿Hay valores hardcodeados que deberían venir de `import.meta.env`?
- ¿Hay uso de `Math.random()` para generación de valores de seguridad?

### 7. Duplicación de lógica
- ¿Existe lógica (como `maskEmail`) duplicada entre este archivo y otros componentes o el backend?
- ¿Hay constantes o configuraciones que deberían estar en `src/config/appConfig.js`?

### 8. Accesibilidad básica
- ¿Los campos de formulario tienen labels asociados o placeholders descriptivos?
- ¿Los botones tienen texto descriptivo (no solo iconos)?

## Formato de salida

```
FRONTEND REVIEW — $ARGUMENTS
Archivo: [ruta relativa]
Tipo detectado: [Container / Component / Service]
Líneas: [N]

ESTRUCTURA Y RESPONSABILIDAD:
  ✅/⚠️/❌  [hallazgo]

LLAMADAS A API:
  ✅/⚠️/❌  [hallazgo] → [archivo:línea si aplica]

VALIDACIÓN DE FORMULARIOS:
  ✅/⚠️/❌  [hallazgo]

MANEJO DE ERRORES:
  ✅/⚠️/❌  [hallazgo]

SEGURIDAD:
  [ALTO/MEDIO/BAJO] — [Confirmado/Sospechado/Hipótesis] — [hallazgo] → [línea]

DUPLICACIÓN:
  [hallazgo o "Sin duplicación detectada"]

RESUMEN:
  [N] hallazgos — [X] a resolver / [Y] advertencias / [Z] informativos

RECOMENDACIÓN:
  ✅ Listo para PR / ⚠️ Revisar advertencias / ❌ Resolver hallazgos primero
```
