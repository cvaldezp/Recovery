import axios from "axios";
import { clientCredentials } from "axios-oauth-client";

const getClientCredentials = clientCredentials(
  axios.create(),
  import.meta.env.VITE_API_TOKEN_BASE_URL, // OAuth 2.0 token endpoint
  import.meta.env.VITE_API_TOKEN_CLIENT_ID, //client_id
  import.meta.env.VITE_API_TOKEN_CLIENT_SECRET, //client_secret
);
export default getClientCredentials;
