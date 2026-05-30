
import { useEffect } from "react";

import Swal from "sweetalert2";

import { createRoot } from "react-dom/client";

import { Typography } from "@mui/material";



const PopUpAlert = ({

    show,

    title,

    onConfirm,

    onCancel,

    cancelBtnText = "Cancelar",

    confirmBtnText = "Aceptar",

    message,

    type = "info",

    required = false,

    componetMessage,

    ...otherProps

}) => {

    useEffect(() => {

        if (!show) return;



        const color =

            type === "info"

                ? "rgb(60, 141, 188)"

                : type === "input"

                    ? "#6c757d"

                    : type === "success"

                        ? "#409c0b"

                        : type === "error"

                            ? "#ea3c3c"

                            : type === "warning"

                                ? "#F19545"

                                : "#0d6efd";



        const iconMap = {

            info: "info",

            success: "success",

            error: "error",

            warning: "warning",

            input: "question",

            default: "question",

        };



        const newTitle =

            title ||

            (type === "info"

                ? "Información"

                : type === "input"

                    ? "Confirmación"

                    : type === "success"

                        ? "Transacción exitosa"

                        : type === "error"

                            ? "Error"

                            : type === "warning"

                                ? "Advertencia"

                                : "Confirmación");



        let reactRoot = null;



        const fireAlert = async () => {

            const result = await Swal.fire({

                title: newTitle,

                icon: iconMap[type] || "question",

                html: componetMessage ? message : undefined,

                text: !componetMessage ? message : undefined,

                showCancelButton: type === "input" || type === "default",

                confirmButtonText: confirmBtnText,

                cancelButtonText: cancelBtnText,

                allowOutsideClick: false,

                allowEscapeKey: false,

                reverseButtons: true,

                confirmButtonColor: color,

                didOpen: () => {

                    if (componetMessage) {

                        const container = document.getElementById("swal-react-container");

                        if (container) {

                            reactRoot = createRoot(container);

                            reactRoot.render(

                                <Typography variant="body1" sx={{ m: 1 }}>

                                    {message}

                                </Typography>

                            );

                        }

                    }

                },

                willClose: () => {

                    if (reactRoot) {

                        reactRoot.unmount();

                    }

                },

                ...otherProps,

            });



            if (result.isConfirmed) {

                onConfirm && onConfirm(result.value);

            } else {

                onCancel && onCancel();

            }

        };



        fireAlert();



    }, [show]);



    return null;

};



export default PopUpAlert;

