import React from "react";
import { Form, Field } from "react-final-form";
import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  FormHelperText,
} from "@mui/material";
import LoginIcon from "@mui/icons-material/Login";

const IdentifyForm = ({ onSubmit, config }) => {
  const validate = (values) => {
    const errors = {};
    if (!values.tipoOperacion) {
      errors.tipoOperacion = "Selecciona una opción";
    }

    if (values.tipoOperacion === "cambiar") {
      if (!values.correo) {
        errors.correo = "Ingresa tu correo institucional";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.correo)) {
        errors.correo = "Formato de correo inválido";
      }
    } else if (values.tipoOperacion === "recordar") {
      if (!values.tipoDocumento) {
        errors.tipoDocumento = "Selecciona el tipo de documento";
      } else {
        if (values.tipoDocumento === "Banner" && !/^\d{8}$/.test(values.codBanner)) {
          errors.codBanner = "El Código Banner debe tener exactamente 8 dígitos numéricos";
        }
        if (values.tipoDocumento === "Cedula" && !/^\d{10}$/.test(values.cedula)) {
          errors.cedula = "La Cédula de Identidad debe tener exactamente 10 dígitos numéricos";
        }
        if (values.tipoDocumento === "Pasaporte" && (!values.pasaporte || values.pasaporte.length < 5)) {
          errors.pasaporte = "Ingresa un pasaporte válido";
        }
      }
    }
    return errors;
  };

  const handleInputChange = (e, name, change) => {
    let value = e.target.value;
    if (name === "codBanner") {
      value = value.replace(/\D/g, "").slice(0, 8);
    } else if (name === "cedula") {
      value = value.replace(/\D/g, "").slice(0, 10);
    } else if (name === "pasaporte") {
      value = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(); // Alfanumérico y Mayúsculas
    }
    change(name, value);
  };

  return (
    <Form
      onSubmit={onSubmit}
      validate={validate}
      initialValues={{ tipoOperacion: "" }}
      render={({ handleSubmit, values, form, submitting }) => (
        <form onSubmit={handleSubmit}>
          <Box sx={{ textAlign: 'left' }}>
            {/* Selección de operación */}
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
              ¿Qué deseas realizar?
            </Typography>
            <FormControl fullWidth sx={{ mb: 3 }} size="small">
              <Field name="tipoOperacion">
                {({ input, meta }) => (
                  <>
                    <Select
                      {...input}
                      displayEmpty
                      onChange={(e) => {
                        input.onChange(e);
                        // Limpiar campos al cambiar de operación
                        form.change("correo", "");
                        form.change("tipoDocumento", "");
                        form.change("codBanner", "");
                        form.change("cedula", "");
                        form.change("pasaporte", "");
                      }}
                      error={meta.touched && !!meta.error}
                    >
                      <MenuItem value="" disabled>Selecciona una opción</MenuItem>
                      <MenuItem value="cambiar">Cambiar mi contraseña</MenuItem>
                      <MenuItem value="recordar">No recuerdo mi cuenta institucional</MenuItem>
                    </Select>
                    {meta.touched && meta.error && (
                      <FormHelperText error>{meta.error}</FormHelperText>
                    )}
                  </>
                )}
              </Field>
            </FormControl>

            {/* Correo (Cambiar Contraseña) */}
            {values.tipoOperacion === "cambiar" && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                  Correo Institucional
                </Typography>
                <Field name="correo">
                  {({ input, meta }) => (
                    <TextField
                      {...input}
                      fullWidth
                      placeholder="Ej: nombre@usfq.edu.ec"
                      variant="outlined"
                      error={meta.touched && !!meta.error}
                      helperText={meta.touched && meta.error}
                    />
                  )}
                </Field>
              </Box>
            )}

            {/* Recordar Cuenta */}
            {values.tipoOperacion === "recordar" && (
              <>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                  Buscar cuenta por:
                </Typography>
                <FormControl fullWidth sx={{ mb: 3 }} size="small">
                  <Field name="tipoDocumento">
                    {({ input, meta }) => (
                      <>
                        <Select
                          {...input}
                          displayEmpty
                          onChange={(e) => {
                            input.onChange(e);
                            form.change("codBanner", "");
                            form.change("cedula", "");
                            form.change("pasaporte", "");
                          }}
                          error={meta.touched && !!meta.error}
                        >
                          <MenuItem value="" disabled>Tipo de documento</MenuItem>
                          {(config?.documentTypeSettings?.enableBanner ?? true) && <MenuItem value="Banner">Código Banner</MenuItem>}
                          {(config?.documentTypeSettings?.enableCedula ?? true) && <MenuItem value="Cedula">Cédula de Identidad</MenuItem>}
                          {(config?.documentTypeSettings?.enablePasaporte ?? false) && <MenuItem value="Pasaporte">Pasaporte</MenuItem>}
                        </Select>
                        {meta.touched && meta.error && (
                          <FormHelperText error>{meta.error}</FormHelperText>
                        )}
                      </>
                    )}
                  </Field>
                </FormControl>

                {/* Código Banner */}
                {values.tipoDocumento === "Banner" && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                      Código Banner
                    </Typography>
                    <Field name="codBanner">
                      {({ input, meta }) => (
                        <TextField
                          {...input}
                          fullWidth
                          placeholder="Ej. 00xxxxxx"
                          slotProps={{ htmlInput: { maxLength: 8 } }}
                          onChange={(e) => handleInputChange(e, "codBanner", form.change)}
                          error={meta.touched && !!meta.error}
                          helperText={meta.touched && meta.error}
                          size="small"
                        />
                      )}
                    </Field>
                  </Box>
                )}

                {/* Cédula */}
                {values.tipoDocumento === "Cedula" && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                      Cédula de Identidad
                    </Typography>
                    <Field name="cedula">
                      {({ input, meta }) => (
                        <TextField
                          {...input}
                          fullWidth
                          placeholder="Ej. 17xxxxxxx6"
                          slotProps={{ htmlInput: { maxLength: 10 } }}
                          onChange={(e) => handleInputChange(e, "cedula", form.change)}
                          error={meta.touched && !!meta.error}
                          helperText={meta.touched && meta.error}
                          size="small"
                        />
                      )}
                    </Field>
                  </Box>
                )}

                {/* Pasaporte */}
                {values.tipoDocumento === "Pasaporte" && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                      Pasaporte
                    </Typography>
                    <Field name="pasaporte">
                      {({ input, meta }) => (
                        <TextField
                          {...input}
                          fullWidth
                          placeholder="Ej. A18xxx35N"
                          onChange={(e) => handleInputChange(e, "pasaporte", form.change)}
                          error={meta.touched && !!meta.error}
                          helperText={meta.touched && meta.error}
                        />
                      )}
                    </Field>
                  </Box>
                )}
              </>
            )}

            <Button
              type="submit"
              variant="outlined"
              fullWidth
              disabled={submitting}
              startIcon={<LoginIcon />}
              sx={{ mt: 2 }}
            >
              Siguiente
            </Button>
          </Box>
        </form>
      )}
    />
  );
};

export default IdentifyForm;
