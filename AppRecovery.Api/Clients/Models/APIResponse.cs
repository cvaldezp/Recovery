using System.Net;

namespace AppRecovery.Clients.Models
{
    public class APIResponse<T>
    {
        public HttpStatusCode StatusCode { get; set; }
        public bool IsSuccessful { get; set; }
        public List<string> ErrorMessages { get; set; }
        public T Result { get; set; }
    }
}
