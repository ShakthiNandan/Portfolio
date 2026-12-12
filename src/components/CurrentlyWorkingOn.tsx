import React from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { RocketLaunch as RocketIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import { profile } from '../data/profile';

const CurrentlyWorkingOn: React.FC = () => (
  <Box component="section" id="currently-working-on" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Currently Working On</SectionTitle>
    <Paper elevation={3} sx={{ p: 3 }}>
      <Stack spacing={2}>
        {profile.now.map((item) => (
          <Stack key={item} direction="row" spacing={2} alignItems="center">
            <RocketIcon color="primary" />
            <Typography>{item}</Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  </Box>
);

export default CurrentlyWorkingOn;
