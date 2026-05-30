using Microsoft.AspNetCore.DataProtection.Repositories;
using Microsoft.Data.SqlClient;
using System.Collections.Generic;
using System.Xml.Linq;

namespace AppRecovery.Utils
{
    public class SqlXmlRepository : IXmlRepository
    {
        private readonly string _connectionString;
        private readonly string _applicationName;

        public SqlXmlRepository(string connectionString, string applicationName)
        {
            _connectionString = connectionString;
            _applicationName = applicationName;
        }

        public IReadOnlyCollection<XElement> GetAllElements()
        {
            var elements = new List<XElement>();

            using (var conn = new SqlConnection(_connectionString))
            {
                conn.Open();

                using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = "SELECT Xml FROM DataProtectionKeys WITH (NOLOCK) WHERE ApplicationName = @AppName";
                    cmd.Parameters.AddWithValue("@AppName", _applicationName);

                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            var xmlString = reader.GetString(0);
                            elements.Add(XElement.Parse(xmlString));
                        }
                    }
                }
            }

            return elements.AsReadOnly();
        }

        public void StoreElement(XElement element, string friendlyName)
        {
            using (var conn = new SqlConnection(_connectionString))
            {
                conn.Open();
                using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = @"
                        IF NOT EXISTS (SELECT 1 FROM DataProtectionKeys WHERE FriendlyName = @FriendlyName AND ApplicationName = @AppName)
                        BEGIN
                            INSERT INTO DataProtectionKeys (FriendlyName, Xml, ApplicationName)
                            VALUES (@FriendlyName, @Xml, @AppName)
                        END";
                    
                    cmd.Parameters.AddWithValue("@FriendlyName", friendlyName);
                    cmd.Parameters.AddWithValue("@Xml", element.ToString(SaveOptions.DisableFormatting));
                    cmd.Parameters.AddWithValue("@AppName", _applicationName);

                    cmd.ExecuteNonQuery();
                }
            }
        }
    }
}
