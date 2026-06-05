import React, { useState } from 'react';
import { Form, Field } from 'react-final-form';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  InputAdornment
} from '@mui/material';
import { 
  CheckCircle, 
  RadioButtonUnchecked, 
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
    { label: 'Al menos 16 caracteres', met: pass.length >= 16 },
    { label: 'Una letra mayúscula', met: /[A-Z]/.test(pass) },
    { label: 'Una letra minúscula', met: /[a-z]/.test(pass) },
    { label: 'Un número', met: /[0-9]/.test(pass) },
    { label: 'Un carácter especial (!@#$%^&*)', met: /[!@#$%^&*(),.?":{}|<>]/.test(pass) },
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

              <Box sx={{ mt: 3, p: 2, bgcolor: '#f8fafc', borderRadius: 3 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
                  REQUISITOS DE SEGURIDAD:
                </Typography>
                <List dense>
                  {getRequirements(values.newPassword).map((req, i) => (
                    <ListItem key={i} sx={{ px: 0, py: 0.2 }}>
                      <ListItemIcon sx={{ minWidth: 28 }}>
                        {req.met ? <CheckCircle sx={{ fontSize: 16, color: 'success.main' }} /> : <RadioButtonUnchecked sx={{ fontSize: 16, color: 'text.disabled' }} />}
                      </ListItemIcon>
                      <ListItemText 
                        primary={req.label}
                        slotProps={{
                          primary: {
                            variant: 'caption',
                            fontWeight: req.met ? 600 : 400,
                            color: req.met ? 'success.main' : 'text.secondary'
                          }
                        }}
                      />
                    </ListItem>
                  ))}
                </List>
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
