using AppRecovery.Clients.Proxies;
using AppRecovery.Models.ViewModels;
using AppRecovery.Repositories.Interfaces;
using AppRecovery.Services.Interfaces;
using AppRecovery.Services.Models;
using System.IO;
using System.Net;
using System.Text;

namespace AppRecovery.Services.Implementations
{
    public class RecoveryService : IRecoveryService
    {
        private readonly ILogger<RecoveryService> _logger;
        private readonly IApisAccountClient _apisAccountClient;
        private readonly IActiveDirectoryClient _activeDirectoryClient;
        private readonly IEmailService _emailService;

        private readonly IRecoveryRepository _repository;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public RecoveryService(
            ILogger<RecoveryService> logger,
            IApisAccountClient apisAccountClient,
            IActiveDirectoryClient activeDirectoryClient,
            IRecoveryRepository repository, 
            IHttpContextAccessor httpContextAccessor,
            IEmailService emailService)
        {
            _logger = logger;
            _apisAccountClient = apisAccountClient;
            _activeDirectoryClient = activeDirectoryClient;
            _repository = repository;
            _httpContextAccessor = httpContextAccessor;
            _emailService = emailService;
        }

        // ---------------------------------------------------------
        // 1. RECORDAR CUENTA INSTITUCIONAL
        // ---------------------------------------------------------
        public async Task<RememberAccountResult> RememberAccountAsync(RememberAccountViewModel model)
        {
            try
            {
                // 1. Validar operación
                if (model.TipoOperacion == "recordar")
                {
                    List<AppRecovery.Clients.Models.ADAccounts> accounts = new List<AppRecovery.Clients.Models.ADAccounts>();
                    var identificacion = "";
                    if (model.TipoDocumento == "Banner")
                    {
                         accounts = await _apisAccountClient.GetADAccountByCodBanner(model.CodBanner);
                        identificacion = model.CodBanner;
                    }
                    else if (model.TipoDocumento == "Cedula")
                    {
                         accounts = await _apisAccountClient.GetADAccountByCedulaIdentidad(model.Cedula);
                        identificacion = model.Cedula;
                    }
                    else if (model.TipoDocumento == "Pasaporte")
                    {
                         accounts = await _apisAccountClient.GetADAccountByPasaporte(model.Pasaporte);
                        identificacion = model.Pasaporte;
                    }



                    if (accounts == null || !accounts.Any())
                    {
                        string tipoTexto = model.TipoDocumento switch
                        {
                            "Banner" => "al Banner ingresado",
                            "Cedula" => "a la cédula ingresada",
                            "Pasaporte" => "al pasaporte ingresado",
                            _ => "a la información ingresada"
                        };

                        return ErrorResult(
                            $"No encontramos información asociada {tipoTexto}.<br><br>" +
                            $"Verifica los datos e inténtalo nuevamente."
                        );
                    }

                    // Agrupar por correo personal para no enviar duplicados si tienen varias cuentas
                    var grupos = accounts
                        .GroupBy(a => a.CustomExternalEmailAddress?.Trim().ToLower())
                        .Where(g => !string.IsNullOrEmpty(g.Key));

                    var emailsEnviados = new List<string>();

                    foreach (var grupo in grupos)
                    {
                        var emailPersonal = grupo.First().CustomExternalEmailAddress;
                        emailsEnviados.Add(emailPersonal);

                        // Construir lista de cuentas para el correo
                        var listaCuentas = new StringBuilder();
                        listaCuentas.Append("<ul style='margin:0 0 0 20px; padding:0;'>");

                        foreach (var acc in grupo)
                        {
                            var email = WebUtility.HtmlEncode(acc.Email ?? string.Empty);
                            var usuario = WebUtility.HtmlEncode(acc.MailNickname ?? string.Empty);

                            listaCuentas.Append($@"
        <li style='margin-bottom:8px;'>
            {email} (Usuario: {usuario})
        </li>");
                        }

                        listaCuentas.Append("</ul>");

                        await SendEmailAsync(
                            emailPersonal,
                            "Recordatorio de Cuenta Institucional",
                            "RecordarCuenta.html",
                            new Dictionary<string, string>
                            {
        { "Cuentas", listaCuentas.ToString() }
                            }
                        );
                    }

                    return new RememberAccountResult { IsSuccessful = true, SentToEmails = emailsEnviados };
                }
                else if (model.TipoOperacion == "cambiar")
                {
                    var info = await _apisAccountClient.GetAccountByIdentifierAsync(model.Correo);
                    if (info == null) return ErrorResult("No se encontró una cuenta asociada a este correo: " + "\n " + model.Correo);

                    // NOTA: La URL se debe generar en el controlador o pasarla aquí. 
                    // Por simplicidad, devolveremos la cuenta para que el controlador genere la URL y envíe el correo, 
                    // O mejor, pasamos la URL como parámetro en el futuro. 
                    // Para cumplir con el plan de mover la lógica, necesitamos la URL aquí.
                    // Asumiremos que el controlador pasará la URL en el modelo o la generaremos aquí si tenemos IUrlHelper (no disponible en Service fácilmente).
                    // Estrategia: Devolver la cuenta y dejar que el controlador envíe el correo de "Cambio" por ahora, 
                    // O agregar un método específico SendChangePasswordEmail que reciba la URL.
                    
                    return new RememberAccountResult { IsSuccessful = true, Account = info };
                }

                return ErrorResult("Operación no válida.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en RememberAccountAsync");
                return ErrorResult("Ocurrió un error procesando tu solicitud.");
            }
        }

        public async Task<bool> SendPasswordChangeEmailAsync(string email, string personalEmail, string callbackUrl)
        {
             try
            {
                await SendEmailAsync(
                        personalEmail,
                        "Cambio de Contraseña USFQ",
                        "CambioPassword.html",
                        new Dictionary<string, string> 
                        { 
                            { "Cuenta", email },
                            { "UrlContinuar", callbackUrl }
                        }
                    );
                return true;
            }
            catch(Exception ex)
            {
                _logger.LogError(ex, "Error enviando correo de cambio de password");
                return false;
            }
        }

        private RememberAccountResult ErrorResult(string message)
        {
            return new RememberAccountResult { IsSuccessful = false, ErrorMessage = message };
        }

        private async Task SendEmailAsync(string to, string subject, string template, Dictionary<string, string> data)
        {
             var contenido = _emailService.RenderTemplate(template, data);
             var htmlFinal = _emailService.RenderTemplate("BaseTemplate.html",
                 new Dictionary<string, string>
                 {
                     { "Titulo", subject },
                     { "Contenido", contenido }
                 });

             var mail = new AppRecovery.Services.Models.Mail
             {
                 asunto = subject,
                 body = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(htmlFinal)),
                 sistema_solicitante = "account",
                 estado = "A"
             };
             mail.to.Add(to);
             
             _emailService.SendMail(mail);
             await Task.CompletedTask;
        }

        // ---------------------------------------------------------
        // 2. INICIAR RECUPERACIÓN (Enviar código OTP)
        // ---------------------------------------------------------
        public async Task<StartRecoveryResult> StartPasswordRecoveryAsync(ChangePasswordIdentifyViewModel model)
        {
            string ip = _httpContextAccessor.HttpContext?.Connection?.RemoteIpAddress?.ToString() ?? "0.0.0.0";
            string userAgent = _httpContextAccessor.HttpContext?.Request?.Headers["User-Agent"].ToString() ?? "Unknown";

            try
            {
                var info = await _apisAccountClient.GetAccountByIdentifierAsync(model.Correo);

                if (info == null)
                {
                    return new StartRecoveryResult
                    {
                        IsSuccessful = false,
                        ErrorMessage = "No se encontró la información del usuario."
                    };
                }

                // Generar OTP Seguro
                string code = System.Security.Cryptography.RandomNumberGenerator.GetInt32(100000, 999999).ToString();

                // Guardar en BD
                string recoveryId = await _repository.CreateRecoveryRequestAsync(
                    info.CustomBannerID,
                    info.MailNickname,
                    info.CustomExternalEmailAddress,
                    code,
                    info.AccountType,
                    ip,
                    userAgent
                );

                // Enviar correo
                await SendEmailAsync(
                    info.CustomExternalEmailAddress,
                    "Código de Verificación - USFQ",
                    "RecoveryCode.html",
                    new Dictionary<string, string> { { "Codigo", code } }
                );

                // ⭐ Retorno cuando TODO fue bien
                return new StartRecoveryResult
                {
                    IsSuccessful = true,
                    RecoveryId = recoveryId,
                    Email = info.CustomExternalEmailAddress,
                    OUPath = info.OuPath
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en StartPasswordRecoveryAsync");

                return new StartRecoveryResult
                {
                    IsSuccessful = false,
                    ErrorMessage = "No se pudo iniciar el proceso de recuperación."
                };
            }
        }


        // ---------------------------------------------------------
        // 3. VALIDAR CÓDIGO OTP
        // ---------------------------------------------------------
        public async Task<VerifyCodeResult> VerifyCodeAsync(VerifyCodeViewModel model)
        {
            try
            {
                var request = await _repository.GetRecoveryRequestAsync(model.RecoveryId);

                if (request == null || request.Status != "Pending")
                    return new VerifyCodeResult { IsSuccessful = false, ErrorMessage = "Solicitud inválida." };

                if (request.VerificationCode != model.CodigoOTP)
                    return new VerifyCodeResult { IsSuccessful = false, ErrorMessage = "Código incorrecto." };

                if (DateTime.UtcNow > request.ExpirationDate)
                    return new VerifyCodeResult { IsSuccessful = false, ErrorMessage = "El código ha expirado." };

                // Marcar como validado
                await _repository.MarkAsVerifiedAsync(model.RecoveryId);

                return new VerifyCodeResult { IsSuccessful = true };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en VerifyCodeAsync");
                return new VerifyCodeResult
                {
                    IsSuccessful = false,
                    ErrorMessage = "Ocurrió un error verificando el código."
                };
            }
        }

        // ---------------------------------------------------------
        // 4. ESTABLECER NUEVA CONTRASEÑA
        // ---------------------------------------------------------
        public async Task<SetNewPasswordResult> SetNewPasswordAsync(NewPasswordViewModel model, string oUPathAux)
        {
            try
            {
                var request = await _repository.GetRecoveryRequestAsync(model.RecoveryId);

                if (request == null || request.Status != "Verified")
                    return new SetNewPasswordResult
                    {
                        IsSuccessful = false,
                        ErrorMessage = "El proceso ya no es válido."
                    };

                // 1. Expirado
                if (DateTime.UtcNow > request.ExpirationDate)
                {
                    await _repository.MarkAsExpiredAsync(model.RecoveryId);
                    return new SetNewPasswordResult { IsSuccessful = false, ErrorMessage = "El código expiró." };
                }


                // 2. Cambiar en AD
                var (success, errorMsg) = await _activeDirectoryClient
    .ChangePasswordAsync(request.CodBanner, request.SAMAccountName, model.NewPassword, oUPathAux);

                if (!success)
                {
                    return new SetNewPasswordResult
                    {
                        IsSuccessful = false,
                        ErrorMessage = errorMsg // Usar el mensaje específico del cliente
                    };
                }

                // 3. Marcar como usada
                await _repository.MarkAsUsedAsync(model.RecoveryId);

                return new SetNewPasswordResult { IsSuccessful = true };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en SetNewPasswordAsync");
                return new SetNewPasswordResult
                {
                    IsSuccessful = false,
                    ErrorMessage = "Error interno procesando la contraseña."
                };
            }
        }

        public async Task<AppRecovery.Clients.Models.ADAccounts?> GetAccountInfoByRecoveryIdAsync(string recoveryId)
        {
            try
            {
                var request = await _repository.GetRecoveryRequestAsync(recoveryId);
                if (request == null) return null;

                var accounts = await _apisAccountClient.GetADAccountByCodBanner(request.CodBanner);
                return accounts?.FirstOrDefault();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting account info by recovery id");
                return null;
            }
        }

        public async Task<AppRecovery.Repositories.Models.RecoveryRequest?> GetRecoveryRequestAsync(string recoveryId)
        {
            return await _repository.GetRecoveryRequestAsync(recoveryId);
        }

        public async Task<StartRecoveryResult> ResendCodeAsync(string recoveryId)
        {
            try
            {
                var request = await _repository.GetRecoveryRequestAsync(recoveryId);
                if (request == null)
                    return new StartRecoveryResult { IsSuccessful = false, ErrorMessage = "Solicitud no encontrada." };

                // Reutilizar lógica de StartPasswordRecoveryAsync pero con datos ya conocidos
                // O simplemente generar nuevo código y actualizar/crear nuevo request
                
                // Opción: Crear NUEVO request para mantener historial limpio
                string ip = _httpContextAccessor.HttpContext?.Connection?.RemoteIpAddress?.ToString() ?? "0.0.0.0";
                string userAgent = _httpContextAccessor.HttpContext?.Request?.Headers["User-Agent"].ToString() ?? "Unknown";

                // Obtener info de cuenta (para asegurar que sigue existiendo y tener email actualizado si cambió)
                // Nota: Asumimos la primera/principal si devuelve varias, ya que la recuperación es por banner específico
                var accounts = await _apisAccountClient.GetADAccountByCodBanner(request.CodBanner);
                var info = accounts?.FirstOrDefault();
                
                if (info == null)
                    return new StartRecoveryResult { IsSuccessful = false, ErrorMessage = "Cuenta no encontrada." };

                // Generar OTP
                string code = System.Security.Cryptography.RandomNumberGenerator.GetInt32(100000, 999999).ToString();

                // Crear nuevo request
                string newRecoveryId = await _repository.CreateRecoveryRequestAsync(
                    info.CustomBannerID,
                    info.MailNickname,
                    info.CustomExternalEmailAddress,
                    code,
                    info.AccountType,
                    ip,
                    userAgent
                );

                // Marcar anterior como expirado (opcional, pero buena práctica para no tener múltiples activos)
                await _repository.MarkAsExpiredAsync(recoveryId);

                // Enviar correo
                await SendEmailAsync(
                    info.CustomExternalEmailAddress,
                    "Código de Verificación - USFQ",
                    "RecoveryCode.html",
                    new Dictionary<string, string> { { "Codigo", code } }
                );

                return new StartRecoveryResult
                {
                    IsSuccessful = true,
                    RecoveryId = newRecoveryId,
                    Email = info.CustomExternalEmailAddress
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en ResendCodeAsync");
                return new StartRecoveryResult { IsSuccessful = false, ErrorMessage = "Error al reenviar el código." };
            }
        }
    }
}
