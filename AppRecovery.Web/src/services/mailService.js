import axios from 'axios';
import { renderTemplate } from '../config/emailTemplates';

const mailAxios = axios.create();

export const mailService = {

  async getAccessToken() {
    const params = new URLSearchParams();
    params.append('client_id', import.meta.env.VITE_MAIL_CLIENT_ID);
    params.append('client_secret', import.meta.env.VITE_MAIL_CLIENT_SECRET);
    params.append('grant_type', import.meta.env.VITE_MAIL_GRANT_TYPE);
    params.append('scope', import.meta.env.VITE_MAIL_SCOPE);

    try {
      const response = await mailAxios.post(import.meta.env.VITE_API_TOKEN_BASE_URL, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json'
        }
      });
      return response.data.access_token;
    } catch (error) {
      if (import.meta.env.DEV) {
        if (error.response) {
          console.error('[mailService] Error de autenticación — Status:', error.response.status);
        } else if (error.request) {
          console.error('[mailService] Sin respuesta del servidor de correos.');
        } else {
          console.error('[mailService] Error al configurar la petición:', error.message);
        }
      }
      throw new Error('No se pudo autenticar con el servicio de correos.');
    }
  },

  async sendMail(to, subject, templateName, data) {
    try {
      const token = await this.getAccessToken();

      const content = renderTemplate(templateName, data);
      const htmlFinal = renderTemplate('base', {
        Titulo: subject,
        Contenido: content
      });

      const mailBody = {
        to: [to],
        cc: [],
        cco: [],
        asunto: subject,
        body: btoa(unescape(encodeURIComponent(htmlFinal))), // Base64 encoding compatible con UTF-8
        sistema_solicitante: import.meta.env.VITE_MAIL_SISTEMA_SOLICITANTE || "account",
        estado: "A"
      };

      const response = await mailAxios.post(import.meta.env.VITE_MAIL_SEND_URL, mailBody, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('[mailService] Error al enviar correo:', error.message);
      }
      throw error;
    }
  }
};
