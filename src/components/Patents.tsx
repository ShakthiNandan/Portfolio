import React from 'react';
import { Box, Typography, Paper, Stack } from '@mui/material';
import { Psychology, TouchApp } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import Reveal from './Reveal';
import { patents } from '../data/credentials';

const icons = [TouchApp, Psychology];

const Patents: React.FC = () => (
  <Box component="section" id="patents" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Patents</SectionTitle>
    <Stack spacing={3}>
      {patents.map((patent, index) => {
        const Icon = icons[index % icons.length];
        return (
          <Reveal key={patent.title}>
            <Paper
              elevation={3}
              sx={{
                p: { xs: 3, md: 4 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 3,
                alignItems: 'center',
                '&:hover': { transform: 'translateY(-8px)' },
              }}
            >
              <Box
                sx={{
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 60,
                  height: 60,
                  borderRadius: '50%',
                  background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
                  color: '#fff',
                }}
              >
                <Icon fontSize="large" />
              </Box>
              <Box>
                <Typography variant="h5" color="primary" fontWeight={600} gutterBottom>
                  {patent.title}
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 1 }}>
                  {patent.summary}
                </Typography>
                <Typography variant="subtitle2" color="secondary">
                  Patent Published Date: {patent.date}
                </Typography>
              </Box>
            </Paper>
          </Reveal>
        );
      })}
    </Stack>
  </Box>
);

export default Patents;
