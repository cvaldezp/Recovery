# ADR-001 — Usar las APIs corporativas USFQ como fuente de verdad

- **Estado:** Aceptado
- **Fecha:** 2026-05-30
- **Relacionados:** [ADR-002](ADR-002-eliminar-apprecovery-api.md), [ADR-003](ADR-003-frontend-only.md), [`docs/arquitectura-actual.md`](../arquitectura-actual.md) (DEC-001)

---

## Contexto

AppRecovery_Modern es la reescritura del sistema de recuperación de cuentas institucionales de la **Universidad San Francisco de Quito (USFQ)**. El flujo de negocio (recordar cuenta, generar OTP, verificar OTP, cambiar contraseña en Active Directory) ya está implementado y operativo en tres servicios corporativos de USFQ:

- **ActiveDirectory / Account API** — `https://api-account-devl.usfq.edu.ec/api/` (dev) / `https://api-account.usfq.edu.ec/api/` (prod)
- **OAuth Identity Server** — `https://wsidentity.usfq.edu.ec/ApiAuthentication/connect/token`
- **Mail Service** — `https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail`

Estos endpoints ya contienen toda la lógica necesaria: generación segura de OTP, almacenamiento, expiración, verificación y cambio de contraseña en AD. Existía la alternativa de construir y mantener una capa propia que replicara esa lógica (ver [ADR-002](ADR-002-eliminar-apprecovery-api.md)).

---

## Decisión

**AppRecovery.Web consume directamente las APIs corporativas USFQ como única fuente de verdad del flujo de recuperación.** No se reimplementa ni se duplica la lógica de negocio (OTP, verificación, cambio en AD) en ninguna capa propia del proyecto.

Las llamadas se centralizan en `src/services/apiService.jsx`, `src/services/auth.jsx` y `src/services/mailService.js`. El frontend no contiene lógica de negocio de recovery: solo orquesta llamadas a los servicios corporativos.

---

## Consecuencias positivas

- **Cero duplicación de lógica de negocio:** la generación de OTP, expiración, verificación y cambio en AD viven en un solo lugar (la API corporativa).
- **Menor superficie de mantenimiento:** no hay que sincronizar manualmente dos implementaciones del mismo flujo.
- **Consistencia garantizada:** cualquier mejora o corrección en la API corporativa beneficia automáticamente a AppRecovery.Web.
- **Onboarding más simple:** un único contrato de API que entender.

## Consecuencias negativas

- **Acoplamiento al contrato externo:** cambios no anunciados en la API corporativa (rutas, DTOs, campos) pueden romper el frontend. Mitigación parcial: agente `api-contract-inspector` y skill `/api-review`.
- **Dependencia de disponibilidad:** la app depende del uptime de tres servicios corporativos sobre los que el proyecto no tiene control operativo.
- **Autenticación desde el cliente:** obtener el Bearer token requiere un `client_secret` OAuth en el frontend (ver Riesgos).

---

## Riesgos aceptados temporalmente

Mientras el proyecto permanezca en entorno de desarrollo (DEVL), se aceptan como deuda técnica conocida y documentada:

- `VITE_API_TOKEN_CLIENT_SECRET` y `VITE_MAIL_CLIENT_SECRET` se incrustan en el bundle JavaScript para autenticar contra el Identity Server y el Mail Service. Visibles en DevTools.
- Dependencia directa frontend → APIs corporativas sin proxy intermediario que oculte credenciales.

Estos riesgos están registrados en [`docs/arquitectura-actual.md`](../arquitectura-actual.md) y no se corrigen en el alcance actual (ver [ADR-003](ADR-003-frontend-only.md)).

---

## Condiciones para reevaluar la decisión

Reevaluar esta decisión si ocurre alguna de las siguientes:

1. Se planifica una **publicación productiva** del sistema (dispara la fase de endurecimiento de seguridad).
2. La API corporativa deja de cubrir un caso de uso requerido y obligaría a implementar lógica de negocio propia.
3. Se requiere ocultar los `client_secret` del cliente → introducir un backend/proxy (ver [ADR-003](ADR-003-frontend-only.md)).
4. Cambios frecuentes y disruptivos en el contrato de la API corporativa elevan el costo de acoplamiento por encima del de una capa de anticorrupción propia.
