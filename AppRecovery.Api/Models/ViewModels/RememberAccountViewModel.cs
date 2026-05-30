using System.ComponentModel.DataAnnotations;

namespace AppRecovery.Models.ViewModels
{
    public class RememberAccountViewModel
    {
        public string? TipoOperacion { get; set; } // cambiar / recordar

        public string? Correo { get; set; }

        public string? CodBanner { get; set; }
        
        public string? TipoDocumento { get; set; } // Banner, Cedula, Pasaporte

        public string? Cedula { get; set; }

        public string? Pasaporte { get; set; }

        public string? RecaptchaToken { get; set; }
    }
}
