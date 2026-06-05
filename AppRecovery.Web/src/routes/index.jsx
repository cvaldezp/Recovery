import {
  Route,
  Routes,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Home } from "../containers";
import { ErrorPage } from "../components/ErrorPage";

export const RoutesApp = () => {
  const location = useLocation();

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
