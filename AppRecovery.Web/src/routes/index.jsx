import React from "react";
import {
  Route,
  Routes,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Home } from "../containers";
import { ErrorPage } from "../components/ErrorPage";

export const RoutesApp = () => {
  // useEffect para consumir el token de sesision y almacenar el sessionStorage como ACCESS_TOKEN
  const navigate = useNavigate();
  const location = useLocation();
  const token = sessionStorage.getItem("ACCESS_TOKEN");

  // Si está autenticado y está en "/", lo mandamos a home
  if (location.pathname === "/") {
    return <Navigate to={`/home${location.search}`} replace />;
  }

  return (
    <>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </>
  );
};
