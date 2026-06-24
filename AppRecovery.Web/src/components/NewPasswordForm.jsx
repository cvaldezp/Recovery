import React, { useState } from 'react';
import { Form, Field } from 'react-final-form';
import {
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
  IconButton,
  InputAdornment
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  InfoOutlined,
  Visibility,
  VisibilityOff,
  VpnKey
} from '@mui/icons-material';

const NewPasswordForm = ({ onSubmit }) => {
  const [showPass, setShowPass] = useState(false);

  const validate = (values) => {
    const errors = {};
    if (!values.newPassword) {
      errors.newPassword = 'La contraseña es requerida';
    } else {
      if (values.newPassword.length < 16) errors.newPassword = 'Mínimo 16 caracteres';
      if (!/[A-Z]/.test(values.newPassword)) errors.newPassword = 'Falta mayúscula';
      if (!/[a-z]/.test(values.newPassword)) errors.newPassword = 'Falta minúscula';
      if (!/[0-9]/.test(values.newPassword)) errors.newPassword = 'Falta número';
    }

    if (values.confirmPassword !== values.newPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden';
    }
    return errors;
  };

  const getRequirements = (pass = '') => [
    { label: 'Mínimo 16 caracteres.', met: pass.length >= 16 },
    { label: 'Al menos una mayúscula.', met: /[A-Z]/.test(pass) },
    { label: 'Al menos una minúscula.', met: /[a-z]/.test(pass) },
    { label: 'Al menos un número.', met: /[0-9]/.test(pass) },
    { label: 'Al menos un carácter especial (! @ # $ % ^ & *).', met: /[!@#$%^&*(),.?":{}|<>]/.test(pass) },
  ];

  return (
    <Box sx={{ animateFadeIn: true }}>
      <Box sx={{ color: 'primary.main', mb: 2 }}>
        <VpnKey sx={{ fontSize: 48 }} />
      </Box>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>Nueva Contraseña</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Ingresa tu nueva contraseña cumpliendo con los requisitos de seguridad.
      </Typography>

      <Form
        onSubmit={onSubmit}
        validate={validate}
        render={({ handleSubmit, values, submitting, submitError }) => (
          <form onSubmit={handleSubmit}>
            <Box sx={{ textAlign: 'left', mb: 4 }}>
              <Field name="newPassword">
                {({ input, meta }) => (
                  <TextField
                    {...input}
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    label="Contraseña Nueva"
                    variant="outlined"
                    sx={{ mb: 3 }}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPass(!showPass)}>
                              {showPass ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        )
                      }
                    }}
                    error={meta.touched && !!meta.error}
                    helperText={meta.touched && meta.error}
                  />
                )}
              </Field>

              <Field name="confirmPassword">
                {({ input, meta }) => (
                  <TextField
                    {...input}
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    label="Confirmar Contraseña"
                    variant="outlined"
                    error={meta.touched && !!meta.error}
                    helperText={meta.touched && meta.error}
                  />
                )}
              </Field>

              <Box sx={{ mt: 3, p: 2.5, bgcolor: '#eff6ff', borderRadius: 3, border: '1px solid #dbeafe' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main', mb: 1.5 }}>
                  Requisitos de seguridad para tu contraseña:
                </Typography>
                <Stack spacing={1}>
                  {getRequirements(values.newPassword).map((req, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                      {req.met
                        ? <CheckCircle sx={{ fontSize: 18, color: 'success.main', mt: '2px', flexShrink: 0 }} />
                        : <Cancel sx={{ fontSize: 18, color: 'error.main', mt: '2px', flexShrink: 0 }} />}
                      <Typography
                        variant="body2"
                        sx={{
                          textAlign: 'left',
                          fontWeight: req.met ? 600 : 400,
                          color: req.met ? 'success.main' : 'text.secondary',
                        }}
                      >
                        {req.label}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                {/* Nota informativa: la política de nombre/apellido la valida Active Directory en el
                    backend. No es un requisito dinámico ni participa en validate(); solo informa. */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1,
                    mt: 1.5,
                    pt: 1.5,
                    borderTop: '1px dashed #bfdbfe',
                  }}
                >
                  <InfoOutlined sx={{ fontSize: 18, color: 'info.main', mt: '2px', flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ textAlign: 'left', color: 'text.secondary' }}>
                    La contraseña no debe contener información personal como tu nombre o apellido. Esta validación será verificada al momento de cambiar la contraseña.
                  </Typography>
                </Box>
              </Box>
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
            >
              Cambiar Contraseña
            </Button>
          </form>
        )}
      />
    </Box>
  );
};

export default NewPasswordForm;
