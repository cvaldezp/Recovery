using System.Reflection;
using System.Text;
using AppRecovery.Clients.Models;
using AppRecovery.Clients.Proxies;
using AppRecovery.Services.Implementations;
using AppRecovery.Services.Interfaces;
using AppRecovery.Services.Models;
using AppRecovery.Utils;

namespace AppRecovery.Clients.Implementations
{
    public class ApisAccountClient : IApisAccountClient
    {
        private readonly IExternalApiService _externalApiService;
        private readonly HttpClient _httpClient;
        private readonly ILogger<ApisAccountClient> _logger;
        private readonly IConfiguration _config;
        public ApisAccountClient(HttpClient httpClient,
                                 ILogger<ApisAccountClient> logger,
                                 IConfiguration config,
                                 IExternalApiService externalApiService
            )
        {
            _httpClient = httpClient;
            _logger = logger;
            _config = config;
            _externalApiService = externalApiService;
        }

        public async Task<List<ADAccounts>> GetADAccountByCodBanner(string codBanner)
        {
            try
            {
                // 2️⃣ Validar cuenta en AD
                var responseJsonCuentaAD = await _externalApiService
                    .GetDataAsync($"ActiveDirectory/GetADAccountByCodBanner?codBanner={codBanner}");

                var apiResponseCtaAD = ApiResponseHelper.Deserialize<List<ADAccounts>>(responseJsonCuentaAD);

                if (ApiResponseHelper.IsValid(apiResponseCtaAD))
                {
                    return apiResponseCtaAD.Result ?? new List<ADAccounts>();
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en GetADAccountByCodBanner");
                return new List<ADAccounts>();
            }

            return new List<ADAccounts>();
        }

        public async Task<List<ADAccounts>> GetADAccountByCedulaIdentidad(string cedulaIdentidad)
        {
            try
            {
                var responseJson = await _externalApiService
                    .GetDataAsync($"ActiveDirectory/GetADAccountByCedulaIdentidad?cedulaIdentidad={cedulaIdentidad}");

                var apiResponse = ApiResponseHelper.Deserialize<List<ADAccounts>>(responseJson);

                if (ApiResponseHelper.IsValid(apiResponse))
                {
                    return apiResponse.Result ?? new List<ADAccounts>();
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en GetADAccountByCedulaIdentidad");
                return new List<ADAccounts>();
            }

            return new List<ADAccounts>();
        }

        public async Task<List<ADAccounts>> GetADAccountByPasaporte(string pasaporte)
        {
            try
            {
                var responseJson = await _externalApiService
                    .GetDataAsync($"ActiveDirectory/GetADAccountByPasaporte?pasaporte={pasaporte}");

                var apiResponse = ApiResponseHelper.Deserialize<List<ADAccounts>>(responseJson);

                if (ApiResponseHelper.IsValid(apiResponse))
                {
                    return apiResponse.Result ?? new List<ADAccounts>();
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en GetADAccountByPasaporte");
                return new List<ADAccounts>();
            }

            return new List<ADAccounts>();
        }

        public async Task<ADAccounts?> GetAccountByIdentifierAsync(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return null;

            try
            {
                // Llamar a la API por correo
                var json = await _externalApiService
                    .GetDataAsync($"ActiveDirectory/GetADAccountByCorreo?correo={identifier}");

                var apiResponse = ApiResponseHelper.Deserialize<List<ADAccounts>>(json);

                // Validar respuesta: IsSuccessful + Result no nulo ni vacío
                if (!ApiResponseHelper.IsValid(apiResponse) || apiResponse.Result.Count == 0)
                {
                    _logger.LogWarning("No se encontró cuenta para el identificador {Identifier}", identifier);
                    return null;
                }

                // Devolver solo la primera cuenta
                return apiResponse.Result.First();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error en GetAccountByIdentifierAsync para {Identifier}", identifier);
                return null;
            }
        }




    }
}
