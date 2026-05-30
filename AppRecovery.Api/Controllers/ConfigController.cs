using Microsoft.AspNetCore.Mvc;

namespace AppRecovery.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ConfigController : ControllerBase
    {
        private readonly IConfiguration _configuration;

        public ConfigController(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        [HttpGet]
        public IActionResult GetConfig()
        {
            var documentSettings = _configuration.GetSection("DocumentTypeSettings").Get<DocumentTypeSettings>();
            var institutionSettings = _configuration.GetSection("InstitutionSettings").Get<InstitutionSettings>();

            return Ok(new
            {
                documentTypes = new
                {
                    enableBanner = documentSettings?.EnableBanner ?? true,
                    enableCedula = documentSettings?.EnableCedula ?? true,
                    enablePasaporte = documentSettings?.EnablePasaporte ?? true
                },
                ui = new
                {
                    fullName = institutionSettings?.FullName ?? "USFQ",
                    shortName = institutionSettings?.ShortName ?? "USFQ",
                    supportEmail = institutionSettings?.SupportEmail,
                    styles = institutionSettings?.Styles
                }
            });
        }
    }

    public class DocumentTypeSettings
    {
        public bool EnableBanner { get; set; }
        public bool EnableCedula { get; set; }
        public bool EnablePasaporte { get; set; }
    }

    public class InstitutionSettings
    {
        public string FullName { get; set; }
        public string ShortName { get; set; }
        public string SupportEmail { get; set; }
        public object Styles { get; set; }
    }
}
