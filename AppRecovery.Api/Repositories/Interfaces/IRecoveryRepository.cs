using AppRecovery.Repositories.Models;

namespace AppRecovery.Repositories.Interfaces
{
    public interface IRecoveryRepository
    {
        Task<string> CreateRecoveryRequestAsync(
            string codBanner,
            string sAMAccountName,
            string email,
            string code,
            string typeDomain,
            string ip,
            string userAgent
        );

        Task<RecoveryRequest> GetRecoveryRequestAsync(string recoveryId);

        Task MarkAsVerifiedAsync(string recoveryId);
        Task MarkAsUsedAsync(string recoveryId);
        Task MarkAsExpiredAsync(string recoveryId);

        Task AddAttemptAsync(string recoveryId);
    }
}
