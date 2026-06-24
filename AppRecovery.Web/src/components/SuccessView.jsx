import React from 'react';
import { Box, Typography, Button, List, ListItem, ListItemIcon, ListItemText, Divider, Paper } from '@mui/material';
import { Email, MarkEmailRead } from '@mui/icons-material';
import SupportContactNote from './SupportContactNote';

const SuccessView = ({ maskedEmails, accounts = [], onBack, ui }) => {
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
                  slotProps={{ primary: { fontWeight: 600, fontSize: '0.95rem' } }}
                />
              </ListItem>
              {index < maskedEmails.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>
      </Paper>

      <SupportContactNote accounts={accounts} />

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
