# Decisión: Eliminación de AppRecovery.Api

**Fecha:** 2026-05-30  
**Checkpoint git:** `1e14343` — tag `baseline-pre-react-migration`  
**Estado al momento de la decisión:** AppRecovery.Api implementado y probado localmente, nunca desplegado en producción.

---

## Contexto

AppRecovery_Modern nació como una reescritura moderna del proyecto `AppRecovery` original (ASP.NET Core MVC, en `C:\RepositorioVSCore\AppRecovery`). La reescritura tiene dos proyectos:

- **AppRecovery.Web** — frontend React + Vite, publicado en `https://app-recovery-devl.usfq.edu.ec/`
- **AppRecovery.Api** — backend ASP.NET Core 10 Web API, solo ejecutado localmente en `https://localhost:7109`

El frontend (Flujo A) opera llamando directamente a las APIs externas de USFQ desde el browser. `AppRecovery.Api` fue construido en paralelo como un backend local alternativo que implementaba el mismo flujo de forma más segura (Flujo B), pero nunca fue conectado al frontend ni desplegado.

---

## Por qué existía AppRecovery.Api

Se creó para resolver dos problemas de seguridad del Flujo A:

1. **OTP generado en el browser** con `Math.random()` (no criptográfico) — el Flujo B lo genera en el servidor con `RandomNumberGenerator`.
2. **`client_secret` OAuth expuesto en el bundle JavaScript** — el Flujo B lo usa solo server-side.

También aportaba:
- IP real del usuario registrada en la tabla de recovery (el Flujo A hardcodea `"127.0.0.1"`)
- Cooldown de reenvío OTP funcional (vía cookie de sesión, mismo origen)
- Límite de intentos de OTP (con `spRecovery_AddAttempt`, aunque nunca se llamaba desde el código)

---

## Qué endpoints duplicaba

Todos los endpoints de `RecoveryController.cs` duplicaban lógica que la **USFQ Account API externa** ya implementa:

| Endpoint AppRecovery.Api | Endpoint externo equivalente | Verificado |
|---|---|---|
| `POST /api/Recovery/start-recovery` | `POST ActiveDirectory/CreateRecoveryRequest` | ✅ |
| `POST /api/Recovery/verify-code` | `POST ActiveDirectory/VerifyRecoveryCode` | ✅ |
| `POST /api/Recovery/set-password` | `POST ActiveDirectory/ChangePassword` | ✅ |
| `GET /api/Recovery/recovery-info` | `GET ActiveDirectory/GetRecoveryInfo` | ✅ |
| `POST /api/Recovery/remember-account` | `GET ActiveDirectory/GetADAccountBy*` + mail | Confirmado |
| `POST /api/Recovery/resend-code` | `POST ActiveDirectory/CreateRecoveryRequest` | Confirmado |

La USFQ Account API ya implementa: generación segura de OTP, almacenamiento, expiración, verificación y cambio de contraseña en AD. AppRecovery.Api replicaba esta lógica usando su propia tabla SQL local (`spRecovery_*`).

---

## Qué endpoints externos reemplazan esa lógica

Todos bajo `VITE_API_GENERAL_ROOT` = `https://api-account-devl.usfq.edu.ec/api/` (dev) o `https://api-account.usfq.edu.ec/api/` (prod):

| Operación | Endpoint externo | DTO de entrada |
|---|---|---|
| Buscar cuenta por Banner | `GET ActiveDirectory/GetADAccountByCodBanner?codBanner=` | query param |
| Buscar cuenta por Cédula | `GET ActiveDirectory/GetADAccountByCedulaIdentidad?cedulaIdentidad=` | query param |
| Buscar cuenta por correo | `GET ActiveDirectory/GetADAccountByCorreo?correo=` | query param |
| Crear solicitud OTP | `POST ActiveDirectory/CreateRecoveryRequest` | `{ CodBanner, UserName, Email, Code, AccountType, ExpirationMinutes, OuPath, Ip, UserAgent }` |
| Obtener info de sesión | `GET ActiveDirectory/GetRecoveryInfo?recoveryId=` | query param |
| Verificar OTP | `POST ActiveDirectory/VerifyRecoveryCode` | `{ RecoveryId, CodigoOTP }` |
| Cambiar contraseña | `POST ActiveDirectory/ChangePassword` | `{ RecoveryId, CodBanner, UserName, NewPassword, UsuarioRealiza, Observaciones, OUPath }` |

---

## Riesgo de mantener AppRecovery.Api

- **Deuda operativa:** requiere publicar y mantener un servicio IIS adicional, configurar variables de entorno, monitorear, actualizar el runtime .NET 10.
- **Duplicación de lógica:** dos implementaciones del mismo flujo divergen con el tiempo. Cambios en la API externa deben replicarse manualmente.
- **Tabla SQL local sin uso activo:** `spRecovery_*` almacena registros de recovery que no se consultan desde producción.
- **Deuda de código no resuelta:** `EmailService` usa `new HttpClient()` + `.Result` (bloqueo), `AddAttemptAsync` nunca se llama, `ExpirationDate` hardcodeada en 10 min.
- **Confusión arquitectónica:** dos posibles backends para el mismo sistema dificulta onboarding y debugging.

---

## Riesgo de eliminarlo

- **Se pierden mejoras de seguridad implementadas** (OTP con `RandomNumberGenerator`, IP real, cooldown). Estas mejoras quedan documentadas aquí para implementación futura directamente en la capa de integración del frontend.
- **Respaldo disponible:** el código fuente completo está preservado en el ZIP y en el commit `1e14343` (tag `baseline-pre-react-migration`). Se puede restaurar.
- **Riesgos de seguridad del Flujo A persisten:** `VITE_MAIL_CLIENT_SECRET` y `VITE_API_TOKEN_CLIENT_SECRET` siguen expuestos en el bundle JS. Estos deben resolverse en la capa de infraestructura USFQ (rotación de credenciales, restricción de scope) aunque AppRecovery.Api no esté presente.

---

## Decisión final

**Se elimina AppRecovery.Api del working tree.**

Razones:
1. La USFQ Account API externa ya implementa los mismos endpoints con la misma lógica — confirmado en sesión de análisis el 2026-05-30.
2. Publicar un backend duplicado introduce más complejidad operativa que valor real.
3. El código está preservado en dos lugares (ZIP externo + historial git) y puede recuperarse en cualquier momento.
4. Los problemas de seguridad pendientes (`client_secret` expuesto) se resolverán a nivel de credenciales OAuth, no requieren AppRecovery.Api.

---

## Cómo restaurar AppRecovery.Api si se necesita

### Opción 1 — Desde el ZIP (más rápido)

```powershell
# El ZIP está en:
C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip

# Descomprimir en el proyecto:
Expand-Archive `
  -Path "C:\Respaldos\AppRecovery_Modern\AppRecovery.Api-backup-2026-05-30.zip" `
  -DestinationPath "C:\RepositorioReact\AppRecovery_Modern" `
  -Force
```

### Opción 2 — Desde git (restaura el estado exacto del checkpoint)

```bash
# Restaurar todos los archivos de AppRecovery.Api del commit baseline
git checkout baseline-pre-react-migration -- AppRecovery.Api/
git checkout baseline-pre-react-migration -- AppRecovery.sln
```

### Después de restaurar

1. Configurar los valores reales en variables de entorno de IIS (ver `appsettings.example.json`)
2. Verificar que los stored procedures `spRecovery_*` existen en `USFQ_CUENTAS_INSTITUCIONALES`
3. Ejecutar `dotnet restore` y `dotnet build`
4. Ajustar `VITE_API_LOCAL_ROOT` en `.env` para apuntar al endpoint local

---

## Archivos preservados en el ZIP

```
AppRecovery.Api\
├── Controllers\
│   ├── RecoveryController.cs      ← flujo OTP completo
│   ├── ActiveDirectoryController.cs
│   └── ConfigController.cs
├── Services\Implementations\
│   ├── RecoveryService.cs         ← lógica con RandomNumberGenerator
│   ├── EmailService.cs
│   └── ExternalApiService.cs
├── Repositories\Implementations\
│   └── RecoveryRepository.cs      ← 6 stored procedures
├── Clients\Implementations\
│   ├── ApisAccountClient.cs
│   └── ActiveDirectoryClient.cs
├── Program.cs                     ← DI, CORS, Session, ForwardedHeaders
├── appsettings.json               ← sanitizado (sin secretos reales)
├── appsettings.example.json       ← guía de configuración
└── EmailTemplates\                ← plantillas HTML de correos
```
