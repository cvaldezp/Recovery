Verifica que los cambios en staging son seguros para commitear en este proyecto React + Vite + ASP.NET Core.

> **Prerequisito:** Este skill requiere un repositorio git inicializado (`git init`).
> Si no existe, indicar al desarrollador que ejecute `git init` y cree un `.gitignore` antes de hacer `git add`.

## Pasos

**Paso 1 — Obtener cambios staged**
Ejecuta `git diff --staged` para obtener el diff completo. Si no hay archivos en staging, indicar: "No hay cambios en staging. Ejecuta `git add [archivos]` primero."

**Paso 2 — Aplicar los 8 filtros**

---

### 🔴 BLOQUEOS — No commitear si se detecta:

**Filtro 1 — Archivos .env en staging**
Busca en el diff archivos con nombres: `.env`, `.env.local`, `.env.development`, `.env.production`, `.env.*.local`.
Estos archivos contienen variables `VITE_*` que pueden incluir secretos reales (VITE_MAIL_CLIENT_SECRET, VITE_MAIL_CLIENT_ID, etc.).

Excluir solo si:
- Es un archivo `.env.example` o `.env.template` sin valores reales
- Todos los valores son placeholders obvios (`"REPLACE_ME"`, `""`, `"your-key"`)

**Filtro 2 — Secretos y credenciales hardcodeadas en C#**
Busca en el diff asignaciones literales a variables con nombres como: `password`, `secret`, `token`, `apikey`, `client_secret`, `clientsecret`, `connectionstring` (case insensitive) que contengan un valor concreto.

Excluir si el valor lee de configuración (`_config["..."]`, `Environment.GetEnvironmentVariable(...)`, `builder.Configuration[...]`) o es un placeholder obvio.

**Filtro 3 — Math.random() para generación de OTP**
Busca en el diff JS/JSX: `Math.random()` o `Math.floor.*Math.random` en contexto de generación de códigos de verificación o tokens.
Esto es deuda activa conocida — no introducir nuevas instancias. Si ya existe, reportar pero no bloquear si no es nuevo en el diff.

---

### 🟡 ADVERTENCIAS — Informar pero no bloquear:

**Filtro 4 — appsettings en staging**
Si algún archivo `appsettings.*.json` está en el diff staged, mostrar: "⚠️ Revisar que no contiene secretos reales (ClientSecret, SecretKey reCAPTCHA) antes de commitear."

**Filtro 5 — console.log/error/warn en código JS/JSX de producción**
Busca `console.log(`, `console.error(`, `console.warn(` en archivos `.jsx`, `.js`, `.ts`, `.tsx` del diff, fuera de comentarios.
Recordatorio: en producción, los console.log son visibles en DevTools del usuario y pueden filtrar información de la API o estructura de respuestas.

**Filtro 6 — Console.WriteLine en código C#**
Busca `Console.WriteLine` o `Console.Write(` en archivos `.cs` del diff. Recordatorio: usar `ILogger<T>`.

**Filtro 7 — HttpClient instanciado manualmente**
Busca `new HttpClient()` en archivos `.cs` del diff fuera de tests. Recordatorio: usar `IHttpClientFactory`.

**Filtro 8 — Archivos backup o copia**
Busca archivos siendo commiteados cuyos nombres contengan: ` - Copia`, `_backup`, `_old`, `- Copy`, `_copy`, `_bak`.

---

## Formato de salida

```
PRE-COMMIT CHECK — [fecha]
Archivos staged: [número y lista]

🔴 BLOQUEOS ([N]):
  ❌ [descripción del hallazgo]
     Archivo: [nombre:línea aproximada]
     Acción: [qué hacer]

🟡 ADVERTENCIAS ([N]):
  ⚠️  [descripción]
     Archivo: [nombre]

──────────────────────────────────────
VEREDICTO:
  🔴 NO COMMITEAR — Resolver bloqueos primero
  🟡 CONTINUAR CON PRECAUCIÓN — [N] advertencias a revisar antes del PR
  ✅ LISTO PARA COMMIT
```
