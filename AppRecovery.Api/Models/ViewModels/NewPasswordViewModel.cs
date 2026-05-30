using System.ComponentModel.DataAnnotations;

namespace AppRecovery.Models.ViewModels
{
    public class NewPasswordViewModel
    {
        [Required]
        public string RecoveryId { get; set; }

        [Required(ErrorMessage = "Debes ingresar una nueva contraseña.")]
        [StringLength(20, MinimumLength = 8,
            ErrorMessage = "La contraseña debe tener entre 8 y 20 caracteres.")]
        [DataType(DataType.Password)]
        [Display(Name = "Nueva contraseña")]
        public string NewPassword { get; set; }

        [Required(ErrorMessage = "Debes confirmar la contraseña.")]
        [DataType(DataType.Password)]
        [Compare("NewPassword", ErrorMessage = "Las contraseñas no coinciden.")]
        [Display(Name = "Confirmar contraseña")]
        public string ConfirmPassword { get; set; }

        public string? PrimerNombre { get; set; }
        public string? PrimerApellido { get; set; }
    }
}
