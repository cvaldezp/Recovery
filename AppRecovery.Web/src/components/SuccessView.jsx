import React from 'react';
import { Box, Typography, Button, List, ListItem, ListItemIcon, ListItemText, Divider, Paper } from '@mui/material';
import { Email, Info, MarkEmailRead } from '@mui/icons-material';

const SuccessView = ({ maskedEmails, onBack, ui }) => {
  return (
    <Box sx={{ animateFadeIn: true }}>
      <Box sx={{ color: 'primary.main', mb: 3 }}>
        <MarkEmailRead sx={{ fontSize: 80, filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.87))' }} />
      </Box>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>¡Correo enviado!</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Te enviamos tu cuenta institucional al correo personal registrado:
      </Typography>

      <Paper variant="outlined" sx={{ mb: 4, borderRadius: 3, overflow: 'hidden', textAlign: 'left' }}>
        <List sx={{ py: 0 }}>
          {maskedEmails?.map((email, index) => (
            <React.Fragment key={index}>
              <ListItem>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Email color="primary" fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={email}
                  primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }}
                />
              </ListItem>
              {index < maskedEmails.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>
      </Paper>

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

      <Button
        variant="outlined"
        fullWidth
        onClick={onBack}
      >
        Regresar al inicio
      </Button>
    </Box>
  );
};

export default SuccessView;
