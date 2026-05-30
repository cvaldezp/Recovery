namespace AppRecovery.Clients.Models
{
    public class ADAccounts
    {
        public int Id { get; set; }
        public string UserName { get; set; }
        public string Email { get; set; }
        public string MailNickname { get; set; }
        public DateTime? CreatedDate { get; set; }
        public DateTime? ModifiedDate { get; set; }
        public bool IsUsed { get; set; }
        public bool? IsPermanentlyBlocked { get; set; }
        public string AccountType { get; set; }
        public string CustomBannerID { get; set; } // opcional, si es necesario
        public string DisplayName { get; set; } // opcional, si es necesario
        public string GivenName { get; set; }
        public string Surname { get; set; }

        public string CustomExternalEmailAddress { get; set; } // opcional, si es necesario
        public string OuPath { get; set; }
    }
}
