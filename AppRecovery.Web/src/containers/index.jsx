import React, { useState, useEffect, useMemo } from "react";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  Box,
  Paper,
  Typography,
  CircularProgress,
  AppBar,
  Toolbar,
  Button,
} from "@mui/material";
import { FORM_ERROR } from "final-form";
import Swal from "sweetalert2";
import { apiService } from "../services/apiService";
import { mailService } from "../services/mailService";

// Componentes
import IdentifyForm from "../components/IdentifyForm";
import SuccessView from "../components/SuccessView";
import OTPVerificationForm from "../components/OTPVerificationForm";
import NewPasswordForm from "../components/NewPasswordForm";
import "../App.css";
import PopUpAlert from "../components/PopUpAlert";

export const Home = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState("identify");

  // Estados para el flujo de recuperación
  const [maskedEmails, setMaskedEmails] = useState([]);
  const [recoveryId, setRecoveryId] = useState(null);
  const [recoveryMaskedEmail, setRecoveryMaskedEmail] = useState("");
  const [currentAccount, setCurrentAccount] = useState(null);
  const [ouPath, setOuPath] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const [popupAlert, setPopupAlert] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [popupType, setPopupType] = useState("error");
  const [popupTitle, setPopupTitle] = useState(null);

  const showAlert = (message, type = "error", title = null) => {
    setPopupMessage(message);
    setPopupType(type);
    setPopupTitle(title);
    setPopupAlert(true);
  };

  // 1. Restaurar sesión al cargar (URL o localStorage)
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const rid = queryParams.get("rid");

    if (rid) {
      if (import.meta.env.DEV) {
        console.log("[Recovery] Restaurando sesión desde enlace de correo.");
      }
      apiService.getRecoveryInfo(rid)
        .then(response => {
          if (import.meta.env.DEV) {
            console.log("[Recovery] GetRecoveryInfo respondió. isSuccessful:", response.isSuccessful);
          }
          if (response.isSuccessful) {
            const data = response.result;
            setRecoveryId(rid);

            // Mapeo flexible para evitar problemas de mayúsculas/minúsculas
            const email = data.email || data.Email;
            const minutes = data.minutesRemaining || data.MinutesRemaining;

            setRecoveryMaskedEmail(maskEmail(email));
            setOtpTimer(Math.floor(minutes * 60));
            setOuPath(data.ouPath || data.OuPath || "");

            setCurrentAccount({
              customBannerID: data.codBanner || data.CodBanner,
              mailNickname: data.userName || data.UserName,
              customExternalEmailAddress: email,
              accountType: data.accountType || data.AccountType,
              ouPath: data.ouPath || data.OuPath
            });

            setStep("recovery-otp");
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        })
        .catch(err => {
          console.error("[Recovery] No se pudo restaurar la sesión desde el enlace.");
          if (import.meta.env.DEV) {
            console.error("[Recovery] Detalle:", err.message);
          }
        });
    } else {
      // Fallback: Si no hay URL, intentamos con localStorage
      const savedSession = localStorage.getItem("recovery_session");
      if (savedSession) {
        const session = JSON.parse(savedSession);
        const now = Date.now();

        if (session.expiryTimestamp > now) {
          setRecoveryId(session.recoveryId);
          setRecoveryMaskedEmail(session.maskedEmail);
          setCurrentAccount(session.currentAccount);
          setOuPath(session.ouPath);
          setOtpTimer(Math.floor((session.expiryTimestamp - now) / 1000));
          setStep("recovery-otp");
        } else {
          localStorage.removeItem("recovery_session");
        }
      }
    }
  }, []);

  // 2. Persistir sesión cuando cambia
  useEffect(() => {
    if (step === "recovery-otp" && recoveryId) {
      const expiryTimestamp = Date.now() + (otpTimer * 1000);
      localStorage.setItem("recovery_session", JSON.stringify({
        recoveryId,
        maskedEmail: recoveryMaskedEmail,
        currentAccount,
        ouPath,
        expiryTimestamp
      }));
    } else if (step === "final-success" || step === "identify") {
      localStorage.removeItem("recovery_session");
    }
  }, [step, recoveryId, otpTimer]);

  // Efecto para el temporizador de expiración del OTP
  useEffect(() => {
    let interval = null;
    if (step === "recovery-otp" && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    } else if (otpTimer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [step, otpTimer]);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          primary: {
            main: config?.ui?.styles?.primaryColor || "#b91b1b",
          },
          success: {
            main: "#10b981",
          },
          background: {
            default: "#f8fafc",
          },
        },
        shape: {
          borderRadius: 12,
        },
        typography: {
          fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
          h1: { fontWeight: 700 },
          h2: { fontWeight: 700 },
          h4: { fontWeight: 700 },
        },
        components: {
          MuiButton: {
            defaultProps: {
              variant: "outlined",
              color: "primary",
              size: "medium",
            },
            styleOverrides: {
              root: {
                borderRadius: 12,
                textTransform: "none",
                fontWeight: 700,
                padding: "10px 24px",
                transition: "all 0.2s ease-in-out",
                borderWidth: '2px',
                '&:hover': {
                  borderWidth: '2px',
                  transform: "translateY(-1px)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                },
              },
              outlinedPrimary: {
                borderWidth: '2px',
                '&:hover': {
                  borderWidth: '2px',
                  backgroundColor: "rgba(185, 27, 27, 0.04)",
                },
              },
              containedPrimary: {
                background: "linear-gradient(135deg, #b91b1b 0%, #ed1c24 100%)",
                boxShadow: "0 4px 14px 0 rgba(185, 27, 27, 0.39)",
                '&:hover': {
                  background: "linear-gradient(135deg, #ed1c24 0%, #b91b1b 100%)",
                  boxShadow: "0 6px 20px rgba(185, 27, 27, 0.23)",
                },
              },
            },
          },
        },
      }),
    [config],
  );

  useEffect(() => {
    async function loadConfig() {
      try {
        const data = await apiService.getConfig();
        setConfig(data);
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error("[Config] Error al cargar configuración:", err.message);
        }
        Swal.fire({
          icon: "error",
          title: "Error de conexión",
          text: "No se pudo cargar la configuración del sistema.",
          confirmButtonColor: config?.ui?.styles?.primaryColor || "#b91b1b",
        });
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const maskEmail = (email) => {
    if (!email) return "";
    try {
      const [user, domain] = email.split("@");
      if (user.length <= 3) return `${user[0]}***@${domain}`;
      return `${user.substring(0, 2)}***${user.slice(-1)}@${domain}`;
    } catch (e) {
      return email;
    }
  };

  const handleIdentifySubmit = async (values) => {
    try {
      if (values.tipoOperacion === "recordar") {
        let response = null;
        if (values.tipoDocumento === "Banner") {
          response = await apiService.getByBanner(values.codBanner);
        } else if (values.tipoDocumento === "Cedula") {
          response = await apiService.getByCedula(values.cedula);
        } else if (values.tipoDocumento === "Pasaporte") {
          response = await apiService.getByPasaporte(values.pasaporte);
        }

        const accounts = response?.result || [];

        if (!accounts || accounts.length === 0) {
          const tipoTexto =
            values.tipoDocumento === "Banner"
              ? "al Banner"
              : values.tipoDocumento === "Cedula"
                ? "a la cédula"
                : "al pasaporte";
          showAlert(`No encontramos información asociada ${tipoTexto} ingresado.<br><br>Verifica los datos e inténtalo nuevamente.`, "warning", "Información no encontrada");
          return;
        }




        // Agrupar por correo personal
        const groups = accounts.reduce((acc, curr) => {
          const email = curr.customExternalEmailAddress?.trim().toLowerCase();
          if (email) {
            if (!acc[email]) acc[email] = [];
            acc[email].push(`${curr.email} (Usuario: ${curr.mailNickname})`);
          }
          return acc;
        }, {});

        const emailsEnviados = Object.keys(groups);
        if (emailsEnviados.length === 0) {
          showAlert("No hay correos personales registrados asociados a estas cuentas. Por favor contacta a soporte.", "warning");
          return;
        }

        // Enviar correos de recordatorio usando el nuevo mailService
        for (const email of emailsEnviados) {
          const listaCuentasHtml = `<ul style="margin:0 0 0 20px; padding:0;">${groups[
            email
          ]
            .map((acc) => `<li style="margin-bottom:8px;">${acc}</li>`)
            .join("")}</ul>`;

          await mailService.sendMail(
            email,
            "Recordatorio de Cuenta Institucional",
            "recordarCuenta",
            { Cuentas: listaCuentasHtml },
          );
        }

        setMaskedEmails(emailsEnviados.map((e) => maskEmail(e)));
        setStep("success");
      } else {
        // Operación: cambiar
        const response = await apiService.getByCorreo(values.correo);
        // Manejar tanto si viene un objeto único como si viene una lista
        const account = Array.isArray(response?.result) ? response.result[0] : response?.result;

        if (!account) {
          showAlert("No se encontró una cuenta asociada a este correo.", "warning", "Cuenta no encontrada");
          return;
        }

        // 1. Generar OTP Seguro en el Front
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

        // 2. Registrar solicitud en el nuevo API de ActiveDirectory
        const expirationMinutes = parseInt(import.meta.env.VITE_OTP_EXPIRATION_MINUTES) || 15;
        const regResponse = await apiService.createRecoveryRequest({
          CodBanner: account.customBannerID || "",
          UserName: account.mailNickname || account.userName || "",
          Email: account.customExternalEmailAddress || account.email || "",
          Code: otpCode,
          AccountType: account.accountType || "",
          ExpirationMinutes: expirationMinutes,
          OuPath: account.ouPath || "",
          Ip: "127.0.0.1",
          UserAgent: navigator.userAgent
        });

        if (!regResponse.isSuccessful) {
          showAlert(regResponse.errorMessages?.[0] || "No se pudo registrar la solicitud de recuperación.", "error");
          return;
        }

        const recoveryId = regResponse.result;

        // Generar enlace de recuperación directo usando la ruta actual (ej. /home)
        const recoveryLink = `${window.location.origin}${window.location.pathname}?rid=${recoveryId}`;

        // Inicializar temporizador (Minutos * 60)
        const expirationSeconds = (parseInt(import.meta.env.VITE_OTP_EXPIRATION_MINUTES) || 15) * 60;
        setOtpTimer(expirationSeconds);

        // 3. Enviar correo desde el Front
        await mailService.sendMail(
          account.customExternalEmailAddress || account.email,
          "Código de Verificación - USFQ",
          "recoveryCode",
          {
            Codigo: otpCode,
            Enlace: recoveryLink
          }
        );

        setRecoveryId(recoveryId);
        setRecoveryMaskedEmail(maskEmail(account.customExternalEmailAddress));
        setCurrentAccount(account);
        setOuPath(account.ouPath);
        setStep("recovery-otp");
      }
    } catch (err) {
      const serverError = err.response?.data?.errorMessages?.[0] || err.response?.data?.message;
      showAlert(serverError || err.message || "Ocurrió un error.", "error");
      return;
    }
  };

  const handleVerifyOTP = async (values) => {
    try {
      const response = await apiService.verifyCode({
        RecoveryId: recoveryId,
        CodigoOTP: values.codigoOTP,
      });

      if (!response.isSuccessful) {
        showAlert(response.errorMessages?.[0] || "Código incorrecto.", "error");
        return;
      }

      setStep("recovery-newpass");
    } catch (err) {
      const serverError = err.response?.data?.errorMessages?.[0] || err.response?.data?.message;
      showAlert(serverError || err.message || "Ocurrió un error.", "error");
      return;
    }
  };

  const handleResendOTP = async () => {
    try {
      if (!currentAccount) return;

      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expirationMinutes = parseInt(import.meta.env.VITE_OTP_EXPIRATION_MINUTES) || 15;

      const regResponse = await apiService.createRecoveryRequest({
        CodBanner: currentAccount.customBannerID || "",
        UserName: currentAccount.mailNickname || currentAccount.userName || "",
        Email: currentAccount.customExternalEmailAddress || currentAccount.email || "",
        Code: otpCode,
        AccountType: currentAccount.accountType || "",
        ExpirationMinutes: expirationMinutes,
        OuPath: currentAccount.ouPath || "",
        Ip: "127.0.0.1",
        UserAgent: navigator.userAgent,
      });

      if (!regResponse.isSuccessful) {
        showAlert("No se pudo generar un nuevo código.", "error");
        return;
      }

      const recoveryId = regResponse.result;
      setRecoveryId(recoveryId);

      // Generar enlace de recuperación directo para el reenvío
      const recoveryLink = `${window.location.origin}${window.location.pathname}?rid=${recoveryId}`;

      // Reiniciar temporizador
      const expirationSeconds = (parseInt(import.meta.env.VITE_OTP_EXPIRATION_MINUTES) || 15) * 60;
      setOtpTimer(expirationSeconds);

      await mailService.sendMail(
        currentAccount.customExternalEmailAddress || currentAccount.email,
        "Nuevo Código de Verificación - USFQ",
        "recoveryCode",
        {
          Codigo: otpCode,
          Enlace: recoveryLink
        },
      );

      showAlert(`Se ha enviado un nuevo código al correo ${maskEmail(currentAccount.customExternalEmailAddress)}`, "success", "Código reenviado");
    } catch (err) {
      const serverError = err.response?.data?.errorMessages?.[0] || err.response?.data?.message;
      showAlert(serverError || err.message, "error");
    }
  };

  const handleSetPassword = async (values) => {
    try {
      const response = await apiService.setPassword({
        RecoveryId: recoveryId,
        CodBanner: currentAccount?.customBannerID || "",
        UserName: currentAccount?.mailNickname || currentAccount?.userName || "",
        NewPassword: values.newPassword,

        UsuarioRealiza: currentAccount?.mailNickname?.trim()
          ? `${currentAccount.mailNickname} - AppRecovery`
          : "AppRecovery",

        Observaciones: "Recuperación de contraseña mediante Portal Recovery - OTP",
        OUPath: ouPath,
      });

      if (!response.isSuccessful) {
        showAlert(response.errorMessages?.[0] || "No se pudo cambiar la contraseña.", "error");
        return;
      }

      setStep("final-success");
    } catch (err) {
      const serverError = err.response?.data?.errorMessages?.[0] || err.response?.data?.message;
      showAlert(serverError || err.message || "Ocurrió un error.", "error");
      return;
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleCancelRecovery = () => {
    localStorage.removeItem("recovery_session");
    setStep("identify");
    setRecoveryId(null);
    setOtpTimer(0);
    setCurrentAccount(null);
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          bgcolor: "#fff",
        }}
      >
        <CircularProgress color="error" />
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
      >
        <AppBar
          position="static"
          color="inherit"
          elevation={0}
          sx={{
            borderBottom: "1px solid #e2e8f0",
            bgcolor: "#fff",
            backgroundImage: "url(/images/comunicacion-header-002.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            position: "relative"
          }}
        >
          <Toolbar>
            <Container
              maxWidth="lg"
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Box sx={{ py: 0.5, display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  component="img"
                  src="/images/getsitelogo.png"
                  alt="USFQ Logo"
                  sx={{ height: 32, width: "auto", opacity: 0.9 }}
                />
                <Box sx={{ borderLeft: "1px solid rgba(255,255,255,0.3)", pl: 1.5 }}>
                  <Typography
                    variant="h6"
                    component="div"
                    sx={{
                      color: "#fff",
                      fontWeight: 800,
                      lineHeight: 1,
                      fontSize: "1rem",
                      letterSpacing: -0.5,
                      textShadow: "0 1px 2px rgba(0,0,0,0.3)"
                    }}
                  >
                    USFQ Recovery
                  </Typography>
                </Box>
              </Box>
            </Container>
          </Toolbar>
        </AppBar>

        <Container
          maxWidth="sm"
          sx={{ flex: 1, display: "flex", alignItems: "center", py: 6 }}
        >
          <Paper
            elevation={0}
            sx={{
              width: "100%",
              textAlign: "center",
              borderRadius: 4,
              border: "1px solid rgba(0,0,0,0.05)",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.12)",
              bgcolor: "#fff",
              overflow: "hidden"
            }}
          >
            {/* Cabecera Roja de la Tarjeta con Degradado - Versión Compacta */}
            <Box sx={{
              background: "linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)",
              boxShadow: "0 8px 24px rgba(185, 28, 28, 0.25)",
              pt: 1,
              pb: 1,
              px: 3,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.5,
              borderBottom: "1px solid rgba(255,255,255,0.1)"
            }}>
              <Box
                component="img"
                src="/images/Logo-Blanco-USFQ.png"
                alt="USFQ Logo Blanco"
                sx={{ height: 90, width: "auto" }}
              />
              <Typography
                variant="h5"
                sx={{
                  color: "#fff",
                  fontWeight: 800,
                  letterSpacing: -0.5,
                  fontSize: { xs: "1.4rem", sm: "1.8rem" },
                  textAlign: "center",
                  textShadow: "0 2px 4px rgba(0,0,0,0.15)"
                }}
              >
                Autoservicio de Cuentas
              </Typography>
            </Box>

            {/* Contenido de la Tarjeta */}
            <Box sx={{ p: { xs: 4, md: 5 } }}>
              {step === "identify" && (
                <Box>
                  <IdentifyForm config={config} onSubmit={handleIdentifySubmit} />
                </Box>
              )}

              {step === "success" && (
                <SuccessView
                  maskedEmails={maskedEmails}
                  ui={config?.ui}
                  onBack={() => setStep("identify")}
                />
              )}

              {step === "recovery-otp" && (
                <OTPVerificationForm
                  recoveryId={recoveryId}
                  maskedEmail={recoveryMaskedEmail}
                  remainingTime={formatTime(otpTimer)}
                  onVerify={handleVerifyOTP}
                  onResend={handleResendOTP}
                  onCancel={handleCancelRecovery}
                  ui={config?.ui}
                />
              )}

              {step === "recovery-newpass" && (
                <NewPasswordForm onSubmit={handleSetPassword} />
              )}

              {step === "final-success" && (
                <Box sx={{ animateFadeIn: true }}>
                  <Box sx={{ color: "success.main", fontSize: 64, mb: 2 }}>✓</Box>
                  <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>
                    ¡Contraseña Actualizada!
                  </Typography>
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ mb: 4 }}
                  >
                    Tu contraseña ha sido cambiada con éxito. Ya puedes iniciar
                    sesión en los servicios de la universidad.
                  </Typography>
                  <Button
                    variant="outlined"
                    fullWidth
                    href={config?.ui?.portalUrl || "https://estudusfqedu.sharepoint.com/sites/DragonSpace"}
                  >
                    Ir al Portal Académico
                  </Button>
                  <Button
                    variant="outlined"
                    fullWidth
                    sx={{ mt: 2 }}
                    onClick={() => setStep("identify")}
                  >
                    Regresar al inicio
                  </Button>
                </Box>
              )}
            </Box>
          </Paper>
        </Container>


        <Box
          component="footer"
          sx={{
            py: 1,
            textAlign: "center",
            background: "linear-gradient(to bottom, #999999 0%, #333333 100%)",
            color: "#fff",
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            zIndex: 1000,
            boxShadow: "0 -2px 10px rgba(0,0,0,0.1)"
          }}
        >
          <Typography
            variant="body2"
            sx={{ fontWeight: 500 }}
          >
            &copy; {new Date().getFullYear()} - {"Universidad San Francisco de Quito"}
          </Typography>
          <Box
            component="img"
            src="/images/__footerlogo__usfq-dragon-logo-negro%201.png"
            alt="Dragon USFQ"
            sx={{ height: 36 }}
          />
        </Box>
      </Box>

      {/* Popup de Alertas */}
      <PopUpAlert
        show={popupAlert}
        title={popupTitle || (popupType === "error" ? "Error" : popupType === "warning" ? "Advertencia" : "Éxito")}
        type={popupType}
        message={popupMessage}
        componetMessage={true}
        onCancel={() => setPopupAlert(false)}
        onConfirm={() => setPopupAlert(false)}
      />
    </>
  );
};
