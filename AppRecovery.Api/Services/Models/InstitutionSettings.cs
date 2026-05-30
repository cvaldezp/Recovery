namespace AppRecovery.Services.Models
{
    public class InstitutionSettings
    {
        public string FullName { get; set; }
        public string ShortName { get; set; }
        public string SupportEmail { get; set; }
        public string PortalUrl { get; set; }
        public UIStyles Styles { get; set; }
    }

    public class UIStyles
    {
        public string PrimaryColor { get; set; }
        public string SecondaryColor { get; set; }
        public string ButtonPrimaryGradientStart { get; set; }
        public string ButtonPrimaryGradientEnd { get; set; }
        public string NavbarBorderColor { get; set; }
        public string FocusShadowColor { get; set; }
    }
}
