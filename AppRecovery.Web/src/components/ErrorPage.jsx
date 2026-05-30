import { Button } from "@mui/material";
import React from "react";
import { IoHome } from "react-icons/io5";

export const ErrorPage = ({ error }) => {
  return (

    <div style={{ justifyContent: "center", textAlign:'center', paddingTop:'25%' }}>
      <div>

        <h1 className="text-center display-1 fw-bold">404</h1>
        <h5 className="text-center">Página no encontrada</h5>
        <p style={{padding:"10px"}}>Lo sentimos, no pudimos encontrar la página que estás buscando. ¿Quizás está mal la URL? Revisa su ortografía.</p>
        <p style={{padding:"10px"}}>Tu sesión pudo haber expirado, por favor intenta iniciar sesión nuevamente.</p>
        <br></br>

         <Button
                  variant="text"
                  fullWidth
                  sx={{ mt: 2, textTransform: "none" }}
                  href={"/"}
                >
                  Regresar
                </Button>
        {/* <ButtonIconStart name={"Regresar"} href={"/"} icon={<IoHome/>}/> */}
      </div>
    </div>
  );
};


