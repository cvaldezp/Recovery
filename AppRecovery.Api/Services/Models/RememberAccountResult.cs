namespace AppRecovery.Services.Models
{
    public class RememberAccountResult
    {
        public bool IsSuccessful { get; set; }
        public AppRecovery.Clients.Models.ADAccounts Account { get; set; }
        public string ErrorMessage { get; set; }
        public List<string> SentToEmails { get; set; } = new List<string>();
    }
}
