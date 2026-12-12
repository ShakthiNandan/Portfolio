import React from 'react';
import { Typography } from '@mui/material';

export const titleGradient = (mode: 'light' | 'dark') =>
  mode === 'dark' ? 'linear-gradient(45deg, #fff 30%, #888 90%)' : 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)';

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography
    variant="h2"
    align="center"
    sx={{
      mb: { xs: 3, md: 4 },
      fontSize: { xs: '1.75rem', sm: '2.25rem', md: '2.75rem' },
      fontWeight: 700,
      background: (theme) => titleGradient(theme.palette.mode),
      backgroundClip: 'text',
      WebkitBackgroundClip: 'text',
      color: 'transparent',
      textShadow: (theme) =>
        theme.palette.mode === 'dark' ? '0 0 20px rgba(255,255,255,0.3)' : '0 0 20px rgba(33,150,243,0.3)',
    }}
  >
    {children}
  </Typography>
);

export default SectionTitle;
