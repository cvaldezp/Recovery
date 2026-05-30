using System.ComponentModel.DataAnnotations;

namespace AppRecovery.Models.ViewModels
{
    public class ChangePasswordIdentifyViewModel
    {
        [Required(ErrorMessage = "Debes ingresar tu correo institucional.")]
        [EmailAddress(ErrorMessage = "Correo no válido.")]
        [Display(Name = "Correo institucional")]
        public string Correo { get; set; }

        public string CorreoRecuperacionMask { get; set; } = string.Empty;
    }
}
