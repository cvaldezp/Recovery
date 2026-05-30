namespace AppRecovery.Services.Interfaces
{
    public interface IExternalApiService
    {
        Task<string> GetDataAsync(string endpoint, string customBaseUrl = null);
        Task<string> PostDataAsync<T>(string endpoint, T data, string customBaseUrl = null);

    }
}
