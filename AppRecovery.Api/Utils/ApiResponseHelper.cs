using System.Collections;
using AppRecovery.Clients.Models;
using Newtonsoft.Json;

namespace AppRecovery.Utils
{
    public static class ApiResponseHelper
    {
        /// <summary>
        /// Deserializa una respuesta JSON en un objeto APIResponse<T>
        /// </summary>
        public static APIResponse<T> Deserialize<T>(string json)
        {
            if (string.IsNullOrWhiteSpace(json))
                return null;

            try
            {
                return JsonConvert.DeserializeObject<APIResponse<T>>(json);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ Error al deserializar APIResponse: {ex.Message}");
                return null;
            }
        }

        /// <summary>
        /// Verifica si la respuesta es válida y contiene datos
        /// </summary>
        public static bool IsValid<T>(APIResponse<T> response)
        {
            if (response == null)
                return false;

            if (!response.IsSuccessful)
                return false;

            if (response.Result == null)
                return false;

            // Si el tipo es lista, validar que tenga elementos
            if (response.Result is ICollection collection && collection.Count == 0)
                return false;

            return true;
        }
    }
}
