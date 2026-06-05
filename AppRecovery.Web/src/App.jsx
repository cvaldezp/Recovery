import React, { useEffect } from "react";
import { ThemeProvider, CssBaseline, createTheme } from "@mui/material";
import "./App.css";
import { RoutesApp } from "./routes";
import { BrowserRouter } from "react-router-dom";
import getClientCredentials from "./services/auth";
import { theme } from "./styles/theme";

const App = () => {
  useEffect(() => {
    async function fetchUserSession() {
      try {
        const auth = await getClientCredentials().catch(() => {});
        sessionStorage.setItem("ACCESS_TOKEN", auth?.access_token);
      } catch (err) {
        console.error("[App] No se pudo inicializar la sesión.");
        if (import.meta.env.DEV) {
          console.error("[App] Detalle:", err.message);
        }
      }
    }
    fetchUserSession();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <BrowserRouter>
        <CssBaseline />
        <RoutesApp />
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
