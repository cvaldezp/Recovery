namespace AppRecovery.Repositories.Models
{
    public class RecoveryRequest
    {
        public string RecoveryId { get; set; }
        public string CodBanner { get; set; }
        public string SAMAccountName { get; set; }
        public string PersonalEmail { get; set; }
        public string VerificationCode { get; set; }
        public string TypeDomain { get; set; }

        public string Status { get; set; }  // Pending, Verified, Used, Expired, Blocked

        public int Attempts { get; set; }
        public int MaxAttempts { get; set; }

        public DateTime ExpirationDate { get; set; }

        public string IpAddress { get; set; }
        public string UserAgent { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? ExpiredAt { get; set; }
    }
}
