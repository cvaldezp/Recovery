using AppRecovery.Clients.Proxies;
using AppRecovery.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Net;
using System.Text;

namespace AppRecovery.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ActiveDirectoryController : ControllerBase
    {
        private readonly IApisAccountClient _apisAccountClient;
        private readonly IEmailService _emailService;
        private readonly ILogger<ActiveDirectoryController> _logger;

        public ActiveDirectoryController(
            IApisAccountClient apisAccountClient, 
            IEmailService emailService,
            ILogger<ActiveDirectoryController> logger)
        {
            _apisAccountClient = apisAccountClient;
            _emailService = emailService;
            _logger = logger;
        }

        [HttpGet("GetByBanner/{codBanner}")]
        public async Task<IActionResult> GetByBanner(string codBanner)
        {
            var accounts = await _apisAccountClient.GetADAccountByCodBanner(codBanner);
            return Ok(accounts);
        }

        [HttpGet("GetByCedula/{cedula}")]
        public async Task<IActionResult> GetByCedula(string cedula)
        {
            var accounts = await _apisAccountClient.GetADAccountByCedulaIdentidad(cedula);
            return Ok(accounts);
        }

        [HttpGet("GetByPasaporte/{pasaporte}")]
        public async Task<IActionResult> GetByPasaporte(string pasaporte)
        {
            var accounts = await _apisAccountClient.GetADAccountByPasaporte(pasaporte);
            return Ok(accounts);
        }

        [HttpGet("GetByCorreo/{correo}")]
        public async Task<IActionResult> GetByCorreo(string correo)
        {
            var accounts = await _apisAccountClient.GetAccountByIdentifierAsync(correo);
            return Ok(accounts);
        }

        [HttpPost("SendReminderEmail")]
        public async Task<IActionResult> SendReminderEmail([FromBody] SendReminderEmailRequest request)
        {
            try
            {
                if (string.IsNullOrEmpty(request.Email) || request.Accounts == null || !request.Accounts.Any())
                    return BadRequest(new { message = "Datos insuficientes para enviar el correo." });

                // Construir lista de cuentas en HTML
                var listaCuentas = new StringBuilder();
                listaCuentas.Append("<ul style='margin:0 0 0 20px; padding:0;'>");

                foreach (var acc in request.Accounts)
                {
                    listaCuentas.Append($@"
                        <li style='margin-bottom:8px;'>
                            {WebUtility.HtmlEncode(acc)}
                        </li>");
                }

                listaCuentas.Append("</ul>");

                // Renderizar plantillas
                var contenido = _emailService.RenderTemplate("RecordarCuenta.html", new Dictionary<string, string>
                {
                    { "Cuentas", listaCuentas.ToString() }
                });

                var htmlFinal = _emailService.RenderTemplate("BaseTemplate.html", new Dictionary<string, string>
                {
                    { "Titulo", "Recordatorio de Cuenta Institucional" },
                    { "Contenido", contenido }
                });

                var mail = new AppRecovery.Services.Models.Mail
                {
                    asunto = "Recordatorio de Cuenta Institucional",
                    body = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(htmlFinal)),
                    sistema_solicitante = "account",
                    estado = "A"
                };
                mail.to.Add(request.Email);
                
                _emailService.SendMail(mail);

                return Ok(new { success = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enviando recordatorio de cuenta");
                return StatusCode(500, new { message = "Error interno al enviar el correo." });
            }
        }
    }

    public class SendReminderEmailRequest
    {
        public string Email { get; set; }
        public List<string> Accounts { get; set; } // Formato: ["correo (Usuario: nick)"]
    }
}
