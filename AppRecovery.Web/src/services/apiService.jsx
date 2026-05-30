import axios from 'axios';
import { appConfig } from '../config/appConfig';


export const apiService = {

  async getConfig() {
    // Retornamos la configuración local en lugar de llamar al backend
    return appConfig;
  },

  // --- Métodos granulares (Usando APIs existentes) ---
  async getByBanner(codBanner) {
    const response = await axios.get(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/GetADAccountByCodBanner`, {
      params: { codBanner }
    });
    return response.data;
  },

  async getByCedula(cedulaIdentidad) {
    const response = await axios.get(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/GetADAccountByCedulaIdentidad`, {
      params: { cedulaIdentidad }
    });
    return response.data;
  },

  async getByPasaporte(pasaporte) {
    // No utilizado por ahora, pero queda la estructura
    // const response = await axios.get(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/GetADAccountByPasaporte`, {
    //   params: { pasaporte }
    // });
    // return response.data;
    return { isSuccessful: false, result: [] };
  },

  async getByCorreo(correo) {
    const response = await axios.get(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/GetADAccountByCorreo`, {
      params: { correo }
    });
    return response.data;
  },

  async getRecoveryInfo(recoveryId) {
    const response = await axios.get(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/GetRecoveryInfo`, {
      params: { recoveryId }
    });
    return response.data;
  },

  async createRecoveryRequest(data) {
    const response = await axios.post(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/CreateRecoveryRequest`, data);
    return response.data;
  },

  async startRecovery(data) {
    const response = await axios.post(`${import.meta.env.VITE_API_GENERAL_ROOT}Recovery/start-recovery`, data);
    return response.data;
  },

  async verifyCode(data) {
    const response = await axios.post(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/VerifyRecoveryCode`, data);
    return response.data;
  },

  async setPassword(data) {
    // Ajustamos para enviar el objeto plano que espera tu API granular
    const response = await axios.post(`${import.meta.env.VITE_API_GENERAL_ROOT}ActiveDirectory/ChangePassword`, data);
    return response.data;
  }
};

axios.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${sessionStorage.getItem(
    "ACCESS_TOKEN",
  )}`;
  return config;
});


