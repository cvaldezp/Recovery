using AppRecovery.Services.Interfaces;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text;
using Newtonsoft.Json;

namespace AppRecovery.Services.Implementations
{
    public class ExternalApiService : IExternalApiService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;
        private static string _accessToken;
        private static DateTime _expiresAt;

        public ExternalApiService(HttpClient httpClient, IConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;
        }

        private async Task<string> GetAccessTokenAsync()
        {
            if (!string.IsNullOrEmpty(_accessToken) && DateTime.UtcNow < _expiresAt)
                return _accessToken;

            var form = new Dictionary<string, string>
            {
                { "grant_type", "client_credentials" },
                { "client_id", _config["OAuthSettings:ClientId"] },
                { "client_secret", _config["OAuthSettings:ClientSecret"] },
                { "scope", _config["OAuthSettings:Scope"] }
            };

            var response = await _httpClient.PostAsync(
                _config["OAuthSettings:TokenUrl"],
                new FormUrlEncodedContent(form));

            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();
            using var doc = JsonDocument.Parse(json);

            _accessToken = doc.RootElement.GetProperty("access_token").GetString();
            var expiresIn = doc.RootElement.GetProperty("expires_in").GetInt32();
            _expiresAt = DateTime.UtcNow.AddSeconds(expiresIn - 60);

            return _accessToken;
        }

        public async Task<string> GetDataAsync(string endpoint, string customBaseUrl = null)
        {
            var token = await GetAccessTokenAsync();

            var baseUrl = string.IsNullOrEmpty(customBaseUrl)
                         ? _config["OAuthSettings:ApiBaseUrl"]   // 👈 default
                         : customBaseUrl;                       // 👈 override

            var url = $"{baseUrl}{endpoint}";
            var request = new HttpRequestMessage(HttpMethod.Get, url);

            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

            var response = await _httpClient.SendAsync(request);
            response.EnsureSuccessStatusCode();

            return await response.Content.ReadAsStringAsync();
        }

        public async Task<string> PostDataAsync<T>(string endpoint, T data, string customBaseUrl = null)
        {
            var token = await GetAccessTokenAsync();

            var baseUrl = string.IsNullOrEmpty(customBaseUrl)
                         ? _config["OAuthSettings:ApiBaseUrl"]   // 👈 default
                         : customBaseUrl;                        // 👈 override

            var url = $"{baseUrl}{endpoint}";

            // Serializar el cuerpo a JSON
            var jsonContent = JsonConvert.SerializeObject(data);
            var content = new StringContent(jsonContent, Encoding.UTF8, "application/json");

            var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Content = content;

            var response = await _httpClient.SendAsync(request);
            response.EnsureSuccessStatusCode();

            return await response.Content.ReadAsStringAsync();
        }

    }
}
