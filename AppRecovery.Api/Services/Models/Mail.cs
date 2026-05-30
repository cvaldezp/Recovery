using System.Collections;

namespace AppRecovery.Services.Models
{
    public class Mail
    {
        public Mail()
        {
            to = new ArrayList();
            cc = new ArrayList();
            cco = new ArrayList();
        }

        public ArrayList to { get; set; }
        public ArrayList cc { get; set; }
        public ArrayList cco { get; set; }
        public string asunto { get; set; }
        public string body { get; set; }
        public string sistema_solicitante { get; set; }
        public string estado { get; set; }
    }
}
