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
      if (error.response) {
        // El servidor respondió con un error (400, 401, etc)
        console.error('Error de respuesta del servidor de identidad:', error.response.data);
        console.error('Status:', error.response.status);
      } else if (error.request) {
        // La petición se hizo pero no hubo respuesta (posible CORS)
        console.error('No se recibió respuesta (posible error de CORS):', error.request);
      } else {
        console.error('Error configurando la petición:', error.message);
      }
      throw new Error('No se pudo autenticar con el servicio de correos. Revisa la consola para más detalles.');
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
      console.error('Error enviando correo:', error);
      throw error;
    }
  }
};
