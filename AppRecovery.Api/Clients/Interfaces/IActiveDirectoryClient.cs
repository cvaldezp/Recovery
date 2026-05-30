namespace AppRecovery.Clients.Proxies
{
    public interface IActiveDirectoryClient
    {
        Task<(bool IsSuccess, string ErrorMessage)> ChangePasswordAsync(string codBanner, string sAMAccountName, string newPassword, string OUPathAux);
    }
}
