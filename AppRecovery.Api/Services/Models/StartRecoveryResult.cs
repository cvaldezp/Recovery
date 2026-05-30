namespace AppRecovery.Services.Models
{
    public class StartRecoveryResult
    {
        public bool IsSuccessful { get; set; }
        public string RecoveryId { get; set; }
        public string OUPath { get; set; }
        public string Email { get; set; }
        public string ErrorMessage { get; set; }
    }
}
