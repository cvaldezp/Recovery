import React, { useState, useEffect } from 'react';
import { Form, Field } from 'react-final-form';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Alert,
  CircularProgress,
  Link
} from '@mui/material';
import { AccessTime, MarkEmailRead, Info } from '@mui/icons-material';
import { theme } from '../styles/theme';

const OTPVerificationForm = ({ maskedEmail, recoveryId, remainingTime, onVerify, onResend, onCancel, ui }) => {
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRef = React.useRef(null);

  // Temporizador para reenvío de OTP
  useEffect(() => {
    let timer;
    if (countdown > 0 && !canResend) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [countdown, canResend]);

  // Forzar enfoque al montar el componente
  useEffect(() => {
    const timer = setTimeout(() => {
      const el = document.getElementById('otp-hidden-input');
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 400); // Aumentado ligeramente para mayor seguridad
    return () => clearTimeout(timer);
  }, []);

  const handleResend = async () => {
    if (!canResend) return;
    setResending(true);
    try {
      await onResend(recoveryId);
      setCountdown(60);
      setCanResend(false);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("[OTPVerificationForm] Error al reenviar código:", err.message);
      }
    } finally {
      setResending(false);
    }
  };

  const validate = (values) => {
    const errors = {};
    if (!values.codigoOTP) {
      errors.codigoOTP = 'Ingresa el código de 6 dígitos';
    } else if (!/^\d{6}$/.test(values.codigoOTP)) {
      errors.codigoOTP = 'El código debe tener exactamente 6 números';
    }
    return errors;
  };

  return (
    <Box sx={{ animateFadeIn: true }}>
      <Box sx={{ color: 'primary.main', mb: 3 }}>
        <MarkEmailRead sx={{ fontSize: 80, filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.87))' }} />
      </Box>
      
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>Verifica tu Identidad</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Hemos enviado un código de seguridad al correo:<br />
        <strong style={{ color: '#1e293b' }}>{maskedEmail || 'tu correo personal'}</strong>
      </Typography>

      <Box sx={{ 
        mb: 4, 
        p: 1, 
        px: 2,
        bgcolor: 'rgba(0,0,0,0.03)', 
        borderRadius: '50px', 
        display: 'inline-flex', 
        alignItems: 'center', 
        gap: 1,
        border: '1px solid rgba(0,0,0,0.05)'
      }}>
        <AccessTime sx={{ fontSize: 16, color: 'text.secondary' }} />
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: 0.5 }}>
          El código expira en: <span style={{ color: theme.palette.primary.main, fontSize: '0.8rem' }}>{remainingTime}</span>
        </Typography>
      </Box>

      <Form
        onSubmit={onVerify}
        validate={validate}
        initialValues={{ codigoOTP: "" }}
        render={({ handleSubmit, submitting, submitError }) => (
          <form onSubmit={handleSubmit}>
            <Box sx={{ maxWidth: '320px', mx: 'auto', mb: 4, position: 'relative' }}>
              <Field name="codigoOTP">
                {({ input, meta }) => (
                  <Box 
                    sx={{ position: 'relative' }}
                  >
                    {/* Visual Slots - pointer-events: none para que el clic pase al input de abajo */}
                    <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', pointerEvents: 'none' }}>
                      {[0, 1, 2, 3, 4, 5].map((index) => {
                        const char = input.value?.[index] || '';
                        const isFocused = meta.active && (input.value?.length === index || (index === 5 && input.value?.length === 6));
                        const isFirstEmpty = !input.value && index === 0;
                        const showVisualCursor = isFocused || (isFirstEmpty && !meta.active); // Mostrar en la primera casilla si no hay foco aún
                        
                        return (
                          <Box
                            key={index}
                            sx={{
                              width: { xs: 40, sm: 46 },
                              height: { xs: 50, sm: 58 },
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.75rem',
                              fontWeight: 800,
                              borderRadius: 2,
                              border: '2px solid',
                              borderColor: showVisualCursor 
                                ? 'primary.main' 
                                : char 
                                  ? 'primary.main' 
                                  : meta.touched && meta.error 
                                    ? 'error.main' 
                                    : 'rgba(0,0,0,0.15)',
                              bgcolor: char ? 'rgba(185, 27, 27, 0.02)' : '#fff',
                              boxShadow: showVisualCursor ? '0 0 0 4px rgba(185, 27, 27, 0.1)' : 'none',
                              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                              color: 'primary.main',
                              position: 'relative',
                              '&::after': showVisualCursor && !char ? {
                                content: '""',
                                position: 'absolute',
                                width: '2.5px', // Un poco más grueso
                                height: '50%',
                                bgcolor: 'primary.main',
                                animation: 'blink 1.2s infinite ease-in-out' // Animación más suave
                              } : {}
                            }}
                          >
                            {char}
                          </Box>
                        );
                      })}
                    </Box>

                    {/* Hidden Native Input for focus and copy-paste */}
                    {/* Lo ponemos con un poco de opacidad durante desarrollo si fuera necesario, pero aquí lo dejamos funcional */}
                    <input
                      {...input}
                      id="otp-hidden-input"
                      autoFocus
                      disabled={submitting}
                      maxLength={6}
                      type="tel"
                      autoComplete="one-time-code"
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                        input.onChange(val);
                      }}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 1, // Cambiado a 1 para asegurar interactividad en todos los navegadores
                        fontSize: '32px', // Tamaño grande para facilitar el clic
                        cursor: 'text',
                        border: 'none',
                        outline: 'none',
                        zIndex: 20, // Elevado para estar por encima de todo
                        background: 'transparent',
                        color: 'transparent', // Ocultar texto
                        caretColor: 'transparent', // Ocultar cursor nativo
                        WebkitTextFillColor: 'transparent', // Para navegadores Webkit
                      }}
                    />
                    
                    {meta.touched && meta.error && (
                      <Typography 
                        variant="caption" 
                        color="error" 
                        sx={{ display: 'block', mt: 1.5, textAlign: 'center', fontWeight: 600 }}
                      >
                        {meta.error}
                      </Typography>
                    )}
                  </Box>
                )}
              </Field>

              <style>
                {`
                  @keyframes blink {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0; }
                  }
                `}
              </style>
            </Box>

            {submitError && (
              <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                {submitError}
              </Alert>
            )}


            <Button
              type="submit"
              variant="outlined"
              fullWidth
              disabled={submitting}
              sx={{ mb: 3 }}
            >
              {submitting ? <CircularProgress size={24} color="inherit" /> : 'Verificar Código'}
            </Button>


            <Box sx={{
              bgcolor: 'rgba(185, 27, 27, 0.04)',
              p: 2,
              borderRadius: 3,
              border: '1px solid rgba(185, 27, 27, 0.1)',
              textAlign: 'left',
              mb: 4,
              display: 'flex',
              gap: 2
            }}>
              <Info color="primary" />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
                  ¡Nota importante!
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5, fontSize: '0.85rem' }}>
                  Si ya no usas este correo o no lo reconoces, comunícate con <strong>Oficina de Registro</strong> para actualizarlo:
                  <a href={`mailto:${ui?.supportEmail || 'registro@usfq.edu.ec'}`} style={{ color: 'primary.main', fontWeight: 800, marginLeft: '6px', textDecoration: 'underline' }}>
                    {ui?.supportEmail || 'registro@usfq.edu.ec'}
                  </a>
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <AccessTime sx={{ fontSize: 18, color: countdown > 0 ? 'text.secondary' : 'primary.main' }} />
                {countdown > 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Podrás reenviar el código en <strong>{countdown}s</strong>
                  </Typography>
                ) : (
                  <Link 
                    component="button" 
                    type="button"
                    variant="body2" 
                    onClick={handleResend}
                    disabled={resending}
                    sx={{ fontWeight: 700, textDecoration: 'none' }}
                  >
                    {resending ? 'Enviando...' : 'Reenviar código ahora'}
                  </Link>
                )}
              </Box>

              <Link 
                component="button" 
                type="button"
                variant="body2" 
                onClick={onCancel}
                sx={{ color: 'text.secondary', textDecoration: 'none', mt: 1 }}
              >
                Cancelar / Usar otra cuenta
              </Link>
            </Box>
          </form>
        )}
      />
    </Box>
  );
};

export default OTPVerificationForm;
