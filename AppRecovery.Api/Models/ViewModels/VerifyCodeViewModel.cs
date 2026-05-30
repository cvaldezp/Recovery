using System.ComponentModel.DataAnnotations;

namespace AppRecovery.Models.ViewModels
{
    public class VerifyCodeViewModel
    {
        [Required]
        public string RecoveryId { get; set; }

        [Required(ErrorMessage = "Debes ingresar el código enviado a tu correo.")]
        [RegularExpression(@"^\d{6}$", ErrorMessage = "El código debe tener 6 dígitos.")]
        [Display(Name = "Código de verificación (OTP)")]
        public string CodigoOTP { get; set; }
    }
}
