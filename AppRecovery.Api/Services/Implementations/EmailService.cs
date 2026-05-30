using AppRecovery.Services.Interfaces;
using Newtonsoft.Json;
using System.Net.Http.Headers;
using System.Net;
using System.Text;
using System.Data;
using AppRecovery.Services.Models;
using System.Runtime;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.WebUtilities;

namespace AppRecovery.Services.Implementations
{
    public class EmailService : IEmailService
    {
        private readonly OAuthSettings _settings;
        private readonly IWebHostEnvironment _env;

        public EmailService(IOptions<OAuthSettings> settings , IWebHostEnvironment env)
        {
            _settings = settings.Value;
            _env = env;
            Console.WriteLine($"🔍 EmailService inicializado. TokenUrl: '{_settings.TokenUrl}'");
        }

        //public void SendMail(Mail mail)
        //{
        //    string accessToken = DevuelveAPIAccessToken();

        //    string jsonMessage = JsonConvert.SerializeObject(
        //        mail,
        //        new JsonSerializerSettings { NullValueHandling = NullValueHandling.Ignore }
        //    );

        //    var request = new HttpRequestMessage
        //    {
        //        Method = HttpMethod.Post,
        //        RequestUri = new Uri("https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail"),
        //        Content = new StringContent(jsonMessage, Encoding.UTF8, "application/json"),
        //    };

        //    ServicePointManager.Expect100Continue = true;
        //    ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;

        //    var handler = new HttpClientHandler { Proxy = WebRequest.GetSystemWebProxy() };
        //    var httpClient = new HttpClient(handler);

        //    httpClient.DefaultRequestHeaders.Authorization =
        //        new AuthenticationHeaderValue("Bearer", accessToken);

        //    try
        //    {
        //        var response = httpClient.SendAsync(request).Result;
        //        string jsonResponse = response.Content.ReadAsStringAsync().Result;

        //        // Tu WebService devuelve DataTable en el response
        //        DataTable dtJson = (DataTable)JsonConvert.DeserializeObject("[" + jsonResponse + "]", typeof(DataTable));
        //    }
        //    catch (Exception ex)
        //    {
        //        Console.WriteLine($"❌ Error enviando correo: {ex.Message}");
        //    }
        //}

        #region SendMail
        public void SendMail(Mail mail)
        {
            var errorResponse = "";
            string accessToken = DevuelveAPIAccessToken();
            string url = "https://wsmail.usfq.edu.ec/MailServices/Mail/SendMail";
            var parameters = new Dictionary<string, string>()
            {
                //{ "token",accessToken}
            };
            string messaje_json = JsonConvert.SerializeObject(mail);

            var request = new HttpRequestMessage
            {
                Method = HttpMethod.Post,
                RequestUri = new Uri(QueryHelpers.AddQueryString(url, parameters)),
                //RequestUri = new Uri(url),
                Content = new StringContent(messaje_json, Encoding.UTF8, "application/json"),
            };

            ServicePointManager.Expect100Continue = true;
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            var httpClientHandler = new HttpClientHandler { Proxy = WebRequest.GetSystemWebProxy() };
            var httpClient = new HttpClient(httpClientHandler);

            httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
            var datAud = "";

            try
            {
                var result = httpClient.SendAsync(request).Result;
                string json_response = result.Content.ReadAsStringAsync().Result;
                
                if (!result.IsSuccessStatusCode)
                {
                    Console.WriteLine($"❌ Error API Correo ({result.StatusCode}): {json_response}");
                }
                else {
                    Console.WriteLine("✅ Correo enviado exitosamente a la API de correos.");
                }

                DataTable dtJson = (DataTable)JsonConvert.DeserializeObject("[" + json_response + "]", typeof(DataTable));
            }
            catch (Exception e)
            {
                Console.WriteLine($"❌ Excepción enviando correo: {e.Message}");
                errorResponse = e.Message;
            }


        }
        #endregion

        // Cargar y armar plantillas
        public string RenderTemplate(string templateName, Dictionary<string, string> data)
        {
            string path = Path.Combine(_env.ContentRootPath, "EmailTemplates", templateName);
            string html = File.ReadAllText(path);

            foreach (var kv in data)
            {
                html = html.Replace($"{{{{{kv.Key}}}}}", kv.Value);
            }

            return html;
        }

        private string DevuelveAPIAccessToken()
        {
            string token = "";

            try
            {
                var oauth2 = new List<KeyValuePair<string, string>>
            {
                new KeyValuePair<string, string>("client_id", _settings.ClientId),
                new KeyValuePair<string, string>("client_secret", _settings.ClientSecret),
                new KeyValuePair<string, string>("grant_type", _settings.GrantType),
                new KeyValuePair<string, string>("scope", _settings.Scope)
            };

                using (var client = new HttpClient())
                {
                    var request = new HttpRequestMessage
                    {
                        Method = HttpMethod.Post,
                        RequestUri = new Uri(_settings.TokenUrl),
                        Content = new FormUrlEncodedContent(oauth2)
                    };

                    request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

                    var response = client.SendAsync(request).Result;

                    if (response.IsSuccessStatusCode)
                    {
                        string json = response.Content.ReadAsStringAsync().Result;
                        var tokenObj = JsonConvert.DeserializeObject<AccessToken1>(json);
                        token = tokenObj.access_token;
                    }
                    else
                    {
                        string err = response.Content.ReadAsStringAsync().Result;
                        Console.WriteLine($"❌ Error obteniendo Token de Correo: {response.StatusCode} - {err}");
                        return $"ERROR: {response.StatusCode} - {err}";
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ Excepción obteniendo Token de Correo: {ex.Message}");
                return $"Error: {ex.Message}";
            }

            return token;
        }


    }

}
