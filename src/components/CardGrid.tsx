import React from 'react';
import { Box } from '@mui/material';

const CardGrid: React.FC<{ min: number; children: React.ReactNode }> = ({ min, children }) => (
  <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))` }}>
    {children}
  </Box>
);

export default CardGrid;
