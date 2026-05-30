using System.IO;
using System.Reflection;
using AppRecovery.Clients.Models;
using AppRecovery.Clients.Proxies;
using AppRecovery.Services.Interfaces;
using Newtonsoft.Json;

namespace AppRecovery.Clients.Implementations
{
    public class ActiveDirectoryClient : IActiveDirectoryClient
    {
        private readonly HttpClient _httpClient;
        private readonly ILogger<ActiveDirectoryClient> _logger;
        private readonly IConfiguration _config;
        private readonly IExternalApiService _externalApiService;

        public ActiveDirectoryClient(HttpClient httpClient,
                                     ILogger<ActiveDirectoryClient> logger,
                                     IConfiguration config, IExternalApiService externalApiService)
        {
            _httpClient = httpClient;
            _logger = logger;
            _config = config;
            _externalApiService = externalApiService;
        }

        public async Task<(bool IsSuccess, string ErrorMessage)> ChangePasswordAsync(string codBanner, string sAMAccountName, string newPassword, string oUPathAux)
        {
            try
            {
                var payload = new
                {
                    OUPath = oUPathAux,
                    CodBanner = codBanner,
                    UserName = sAMAccountName,                // O el sAMAccountName si tu API lo usa
                    NewPassword = newPassword,
                    UsuarioRealiza = "AppRecovery",
                    Observaciones = "Cambio de contraseña desde portal"
                };

                // Consumir API externa
                string json = await _externalApiService
                    .PostDataAsync("ActiveDirectory/ChangePassword", payload);

                var apiResponse = JsonConvert.DeserializeObject<APIResponse<string>>(json);

                // Si viene vacío o null
                if (apiResponse == null)
                {
                    _logger.LogWarning("❌ Respuesta nula del API de cambio de contraseña.");
                    return (false, "No se recibió respuesta del servidor de identidades.");
                }

                // Si el API respondió error lógico
                if (!apiResponse.IsSuccessful)
                {
                    var msg = apiResponse.ErrorMessages?.FirstOrDefault() ?? "Error desconocido al cambiar la contraseña.";
                    _logger.LogWarning($"⚠️ Error desde API ChangePassword: {msg}");
                    return (false, msg);
                }

                // Todo salió bien
                return (true, string.Empty);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "❌ Error en ChangePasswordAsync");
                return (false, "Ocurrió un error interno al intentar cambiar la contraseña.");
            }
        }


    }
}
