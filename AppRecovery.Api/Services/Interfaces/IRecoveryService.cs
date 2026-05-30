using AppRecovery.Models.ViewModels;
using AppRecovery.Services.Models;

namespace AppRecovery.Services.Interfaces
{
    public interface IRecoveryService
    {
        // Recordar cuenta institucional
        Task<RememberAccountResult> RememberAccountAsync(RememberAccountViewModel model);

        // Paso 1 - Identificar usuario
        Task<StartRecoveryResult> StartPasswordRecoveryAsync(ChangePasswordIdentifyViewModel model);

        // Paso 2 - Validar código OTP
        Task<VerifyCodeResult> VerifyCodeAsync(VerifyCodeViewModel model);

        // Paso 3 - Guardar nueva contraseña
        Task<SetNewPasswordResult> SetNewPasswordAsync(NewPasswordViewModel model, string oUPathAux);

        Task<bool> SendPasswordChangeEmailAsync(string email, string personalEmail, string callbackUrl);

        Task<AppRecovery.Clients.Models.ADAccounts?> GetAccountInfoByRecoveryIdAsync(string recoveryId);

        Task<AppRecovery.Repositories.Models.RecoveryRequest?> GetRecoveryRequestAsync(string recoveryId);

        Task<StartRecoveryResult> ResendCodeAsync(string recoveryId);
    }
}
