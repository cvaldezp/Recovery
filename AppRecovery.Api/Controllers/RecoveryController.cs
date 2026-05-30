using AppRecovery.Models.ViewModels;
using AppRecovery.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace AppRecovery.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RecoveryController : ControllerBase
    {
        private readonly IRecoveryService _recoveryService;
        private readonly ILogger<RecoveryController> _logger;

        public RecoveryController(IRecoveryService recoveryService, ILogger<RecoveryController> logger)
        {
            _recoveryService = recoveryService;
            _logger = logger;
        }

        [HttpPost("remember-account")]
        public async Task<IActionResult> RememberAccount([FromBody] RememberAccountViewModel model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _recoveryService.RememberAccountAsync(model);

            if (!result.IsSuccessful)
                return BadRequest(new { message = result.ErrorMessage });

            if (model.TipoOperacion == "recordar")
            {
                var maskedEmails = result.SentToEmails?.Select(e => MaskEmail(e)).ToList();
                return Ok(new { 
                    success = true, 
                    message = "Se envió un correo con tu cuenta institucional.",
                    maskedEmails = maskedEmails
                });
            }
            else if (model.TipoOperacion == "cambiar")
            {
                // En este flujo de API, devolvemos los datos necesarios para que el frontend sepa que debe ir al siguiente paso
                var callbackUrl = $"{Request.Scheme}://{Request.Host}/change-password?email={result.Account.Email}&emailPersonal={result.Account.CustomExternalEmailAddress}";
                
                await _recoveryService.SendPasswordChangeEmailAsync(
                    result.Account.Email, 
                    result.Account.CustomExternalEmailAddress, 
                    callbackUrl
                );

                return Ok(new { 
                    success = true, 
                    message = "Se enviaron las instrucciones al correo registrado.",
                    email = result.Account.Email,
                    emailPersonal = result.Account.CustomExternalEmailAddress
                });
            }

            return BadRequest(new { message = "Operación no reconocida." });
        }

        [HttpPost("start-recovery")]
        public async Task<IActionResult> StartRecovery([FromBody] ChangePasswordIdentifyViewModel model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _recoveryService.StartPasswordRecoveryAsync(model);

            if (!result.IsSuccessful)
                return BadRequest(new { message = result.ErrorMessage });

            // Guardar en sesión para el cooldown (opcional en API si se maneja por cliente, pero mantenemos compatibilidad)
            HttpContext.Session.SetString($"LastResend_{result.RecoveryId}", DateTime.Now.ToString());

            return Ok(new { 
                success = true, 
                recoveryId = result.RecoveryId,
                maskedEmail = MaskEmail(result.Email),
                ouPath = result.OUPath
            });
        }

        [HttpPost("verify-code")]
        public async Task<IActionResult> VerifyCode([FromBody] VerifyCodeViewModel model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _recoveryService.VerifyCodeAsync(model);

            if (!result.IsSuccessful)
                return BadRequest(new { message = result.ErrorMessage });

            return Ok(new { success = true, recoveryId = model.RecoveryId });
        }

        [HttpPost("resend-code")]
        public async Task<IActionResult> ResendCode([FromBody] string recoveryId)
        {
            if (string.IsNullOrEmpty(recoveryId))
                return BadRequest(new { message = "RecoveryId es requerido." });

            // Lógica de cooldown
            var lastResend = HttpContext.Session.GetString($"LastResend_{recoveryId}");
            if (DateTime.TryParse(lastResend, out DateTime lastTime))
            {
                var diff = (DateTime.Now - lastTime).TotalSeconds;
                if (diff < 60)
                {
                    return BadRequest(new { message = $"Espera {60 - (int)diff} segundos para reenviar." });
                }
            }

            var result = await _recoveryService.ResendCodeAsync(recoveryId);

            if (!result.IsSuccessful)
                return BadRequest(new { message = result.ErrorMessage });

            HttpContext.Session.SetString($"LastResend_{result.RecoveryId}", DateTime.Now.ToString());

            return Ok(new { 
                success = true, 
                message = "Código reenviado con éxito.",
                maskedEmail = MaskEmail(result.Email)
            });
        }

        [HttpPost("set-password")]
        public async Task<IActionResult> SetPassword([FromBody] SetPasswordRequest request)
        {
            var result = await _recoveryService.SetNewPasswordAsync(request.Model, request.OUPath);

            if (!result.IsSuccessful)
                return BadRequest(new { message = result.ErrorMessage });

            return Ok(new { success = true, message = "Contraseña actualizada correctamente." });
        }

        private string MaskEmail(string email)
        {
            if (string.IsNullOrEmpty(email)) return "tu correo personal";
            try
            {
                var parts = email.Split('@');
                if (parts.Length != 2) return email;
                var name = parts[0];
                var domain = parts[1];
                if (name.Length <= 3) return $"{name}***@{domain}";
                var first3 = name.Substring(0, 3);
                var last1 = name.Substring(name.Length - 1, 1);
                return $"{first3}...{last1}@{domain}";
            }
            catch { return email; }
        }
    }

    public class SetPasswordRequest
    {
        public NewPasswordViewModel Model { get; set; }
        public string OUPath { get; set; }
    }
}
