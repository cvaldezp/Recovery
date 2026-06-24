import { Backdrop, Box, Typography } from '@mui/material';

// Loader corporativo reutilizable: overlay fullscreen que bloquea la interacción
// mientras `open` sea true. Muestra la imagen corporativa centrada (con animación
// de pulse + glow rojo + leve escala) y un texto opcional debajo.
const GlobalLoader = ({ open, text }) => (
  <Backdrop
    open={open}
    sx={{
      zIndex: (theme) => theme.zIndex.modal + 1,
      color: '#fff',
      display: 'flex',
      flexDirection: 'column',
      gap: 2.5,
      bgcolor: 'rgba(15, 23, 42, 0.6)',
      backdropFilter: 'blur(2px)',
      // Animación: pulso suave + glow rojo + leve escala.
      '@keyframes dragonPulse': {
        '0%, 100%': {
          transform: 'scale(1)',
          filter: 'drop-shadow(0 0 6px rgba(185, 28, 28, 0.45))',
          opacity: 0.92,
        },
        '50%': {
          transform: 'scale(1.08)',
          filter: 'drop-shadow(0 0 22px rgba(220, 38, 38, 0.85))',
          opacity: 1,
        },
      },
    }}
  >
    <Box
      component="img"
      src="/images/DragonSinFondo.png"
      alt="Cargando"
      sx={{
        width: 350,
        height: 'auto',
        animation: 'dragonPulse 1.6s ease-in-out infinite',
      }}
    />
    {text && (
      <Typography variant="body1" sx={{ fontWeight: 600, textAlign: 'center', px: 2 }}>
        {text}
      </Typography>
    )}
  </Backdrop>
);

export default GlobalLoader;
