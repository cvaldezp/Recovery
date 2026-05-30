using AppRecovery.Services.Models;

namespace AppRecovery.Services.Interfaces
{
    public interface IEmailService
    {
        void SendMail(Mail mail);
        string RenderTemplate(string templateName, Dictionary<string, string> data);
    }
}
