import React from 'react';
import { Box, Typography } from '@mui/material';
import { Info } from '@mui/icons-material';
import { getSupportContactMessage } from '../utils/supportContact';

const LINK_STYLE = { color: '#b91c1c', fontWeight: 800, textDecoration: 'underline' };

const SupportContactNote = ({ accounts = [] }) => {
  const { isMixed, contacts } = getSupportContactMessage(accounts);

  return (
    <Box sx={{
      bgcolor: 'rgba(185, 27, 27, 0.04)',
      p: 2,
      borderRadius: 3,
      border: '1px solid rgba(185, 27, 27, 0.1)',
      textAlign: 'left',
      mb: 4,
      display: 'flex',
      gap: 2,
    }}>
      <Info color="primary" />
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
          ¡Nota importante!
        </Typography>

        {isMixed ? (
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5, fontSize: '0.85rem' }}>
            Si ya no usas alguno de estos correos o no los reconoces:
            <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
              <li style={{ marginBottom: 4 }}>
                Para cuentas estudiantiles, comunícate con la <strong>Oficina de Registro</strong>:{' '}
                <a href="mailto:registro@usfq.edu.ec" style={LINK_STYLE}>
                  registro@usfq.edu.ec
                </a>
              </li>
              <li>
                Para cuentas administrativas o no estudiantiles, comunícate con <strong>RRHH</strong>:{' '}
                <a href="mailto:archivorh@usfq.edu.ec" style={LINK_STYLE}>
                  archivorh@usfq.edu.ec
                </a>
              </li>
            </ul>
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5, fontSize: '0.85rem' }}>
            Si ya no usas este correo o no lo reconoces, comunícate con{' '}
            <strong>{contacts[0].label}</strong> para actualizarlo:{' '}
            <a href={`mailto:${contacts[0].email}`} style={LINK_STYLE}>
              {contacts[0].email}
            </a>
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default SupportContactNote;
