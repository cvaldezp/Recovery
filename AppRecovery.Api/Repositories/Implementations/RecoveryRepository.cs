using System.Data;
using AppRecovery.Models.ViewModels;
using AppRecovery.Repositories.Interfaces;
using AppRecovery.Repositories.Models;
using AppRecovery.Services.Models;
using Microsoft.Data.SqlClient;

namespace AppRecovery.Repositories.Implementations
{
    public class RecoveryRepository : IRecoveryRepository
    {
        private readonly IConfiguration _config;

        public RecoveryRepository(IConfiguration config)
        {
            _config = config;
        }

        private SqlConnection GetConnection()
        {
            return new SqlConnection(_config.GetConnectionString("conexionRecovery"));
        }

        public async Task<string> CreateRecoveryRequestAsync(
            string codBanner,
            string sAMAccountName,
            string email,
            string code,
            string typeDomain,
            string ip,
            string userAgent)
        {
            Guid recoveryId = Guid.NewGuid();

            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_CreateRequest", conn);
            cmd.CommandType = CommandType.StoredProcedure;

            cmd.Parameters.AddWithValue("@RecoveryId", recoveryId);
            cmd.Parameters.AddWithValue("@CodBanner", codBanner);
            cmd.Parameters.AddWithValue("@sAMAccountName", sAMAccountName);
            cmd.Parameters.AddWithValue("@PersonalEmail", email);
            cmd.Parameters.AddWithValue("@VerificationCode", code);
            cmd.Parameters.AddWithValue("@TypeDomain", typeDomain);
            cmd.Parameters.AddWithValue("@ExpirationDate", DateTime.UtcNow.AddMinutes(10));
            cmd.Parameters.AddWithValue("@IpAddress", ip);
            cmd.Parameters.AddWithValue("@UserAgent", userAgent);

            await conn.OpenAsync();
            await cmd.ExecuteNonQueryAsync();

            return recoveryId.ToString();
        }

        public async Task<RecoveryRequest> GetRecoveryRequestAsync(string recoveryId)
        {
            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_GetRequest", conn);
            cmd.CommandType = CommandType.StoredProcedure;

            cmd.Parameters.AddWithValue("@RecoveryId", Guid.Parse(recoveryId));

            await conn.OpenAsync();

            using var reader = await cmd.ExecuteReaderAsync();
            if (!reader.Read())
                return null;

            return new RecoveryRequest
            {
                RecoveryId = reader["RecoveryId"].ToString(),
                CodBanner = reader["CodBanner"].ToString(),
                SAMAccountName = reader["sAMAccountName"].ToString(),
                PersonalEmail = reader["PersonalEmail"].ToString(),
                VerificationCode = reader["VerificationCode"].ToString(),
                TypeDomain = reader["TypeDomain"].ToString(),
                Status = reader["Status"].ToString(),
                Attempts = Convert.ToInt32(reader["Attempts"]),
                MaxAttempts = Convert.ToInt32(reader["MaxAttempts"]),
                ExpirationDate = Convert.ToDateTime(reader["ExpirationDate"]),
                IpAddress = reader["IpAddress"]?.ToString(),
                UserAgent = reader["UserAgent"]?.ToString(),
                CreatedAt = Convert.ToDateTime(reader["CreatedAt"]),
                UpdatedAt = reader["UpdatedAt"] == DBNull.Value ? null : (DateTime?)reader["UpdatedAt"],
                ExpiredAt = reader["ExpiredAt"] == DBNull.Value ? null : (DateTime?)reader["ExpiredAt"]
            };
        }

        public async Task MarkAsVerifiedAsync(string recoveryId)
        {
            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_MarkVerified", conn);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@RecoveryId", Guid.Parse(recoveryId));
            await conn.OpenAsync();
            await cmd.ExecuteNonQueryAsync();
        }

        public async Task MarkAsUsedAsync(string recoveryId)
        {
            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_MarkUsed", conn);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@RecoveryId", Guid.Parse(recoveryId));
            await conn.OpenAsync();
            await cmd.ExecuteNonQueryAsync();
        }

        public async Task MarkAsExpiredAsync(string recoveryId)
        {
            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_MarkExpired", conn);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@RecoveryId", Guid.Parse(recoveryId));
            await conn.OpenAsync();
            await cmd.ExecuteNonQueryAsync();
        }

        public async Task AddAttemptAsync(string recoveryId)
        {
            using var conn = GetConnection();
            using var cmd = new SqlCommand("spRecovery_AddAttempt", conn);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@RecoveryId", Guid.Parse(recoveryId));
            await conn.OpenAsync();
            await cmd.ExecuteNonQueryAsync();
        }
    }
}
