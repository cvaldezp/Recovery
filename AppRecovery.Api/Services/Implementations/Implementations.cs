namespace AppRecovery.Services.Implementations
{
    public class AuthService
    {
        private readonly IConfiguration _config;
        private readonly ILogger<AuthService> _logger;
        private readonly HttpClient _http;

        public AuthService(IConfiguration config, ILogger<AuthService> logger, HttpClient http)
        {
            _config = config;
            _logger = logger;
            _http = http;
        }

        public async Task<string> GetTokenAsync()
        {
            var tokenUrl = _config["ApisAccount:TokenUrl"];
            var clientId = _config["ApisAccount:ClientId"];
            var clientSecret = _config["ApisAccount:ClientSecret"];
            var scope = _config["ApisAccount:Scope"];

            var body = new Dictionary<string, string>
            {
                { "grant_type", "client_credentials" },
                { "client_id", clientId },
                { "client_secret", clientSecret },
                { "scope", scope }
            };

            var request = new HttpRequestMessage(HttpMethod.Post, tokenUrl)
            {
                Content = new FormUrlEncodedContent(body)
            };

            var response = await _http.SendAsync(request);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Error obteniendo token OAuth2. Status: {Status}", response.StatusCode);
                return null;
            }

            var json = await response.Content.ReadFromJsonAsync<TokenResponse>();
            return json?.AccessToken;
        }
    }

    public class TokenResponse
    {
        public string AccessToken { get; set; }
        public int ExpiresIn { get; set; }
        public string TokenType { get; set; }
    }
}
