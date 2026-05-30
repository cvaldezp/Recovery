export const appConfig = {
  documentTypes: {
    enableBanner: import.meta.env.VITE_ENABLE_BANNER !== 'false',
    enableCedula: import.meta.env.VITE_ENABLE_CEDULA !== 'false',
    enablePasaporte: import.meta.env.VITE_ENABLE_PASAPORTE !== 'false',
  },
  ui: {
    fullName: import.meta.env.VITE_UI_FULL_NAME || "Universidad San Francisco de Quito",
    shortName: import.meta.env.VITE_UI_SHORT_NAME || "USFQ",
    supportEmail: import.meta.env.VITE_UI_SUPPORT_EMAIL || "registro@usfq.edu.ec",
    styles: {
      primaryColor: import.meta.env.VITE_UI_PRIMARY_COLOR || "#932020",
      secondaryColor: import.meta.env.VITE_UI_SECONDARY_COLOR || "#f0f0f0",
    }
  }
};
