using AppRecovery.Clients.Models;

namespace AppRecovery.Clients.Proxies
{
    public interface IApisAccountClient
    {
        //Task<BannerAccountInfo> GetAccountByIdentityAsync(
        ////string tipoIdent,
        ////string numeroIdent,
        ////string fechaNac,
        //string codBanner);

        Task<ADAccounts?> GetAccountByIdentifierAsync(string identifier);


        Task<List<ADAccounts>> GetADAccountByCodBanner(string codBanner);

        Task<List<ADAccounts>> GetADAccountByCedulaIdentidad(string cedulaIdentidad);

        Task<List<ADAccounts>> GetADAccountByPasaporte(string pasaporte);
    }
}
