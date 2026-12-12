import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { Group as GroupIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import CardGrid from './CardGrid';
import Reveal from './Reveal';
import { positions } from '../data/credentials';

const PositionsOfResponsibility: React.FC = () => (
  <Box component="section" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Positions of Responsibility</SectionTitle>
    <CardGrid min={420}>
      {positions.map((position, index) => (
        <Reveal key={position.title} delay={(index % 2) * 0.1}>
          <Paper
            elevation={3}
            sx={{ p: 3, height: '100%', display: 'flex', gap: 2, alignItems: 'center', '&:hover': { transform: 'translateY(-5px)' } }}
          >
            <GroupIcon color="primary" fontSize="large" />
            <Box>
              <Typography variant="h6" color="primary">
                {position.title}
              </Typography>
              <Typography color="text.secondary">{position.org}</Typography>
              <Typography variant="body2" color="text.secondary">
                {position.period}
              </Typography>
            </Box>
          </Paper>
        </Reveal>
      ))}
    </CardGrid>
  </Box>
);

export default PositionsOfResponsibility;
