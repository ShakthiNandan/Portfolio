import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { EmojiEvents as AwardIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import CardGrid from './CardGrid';
import Reveal from './Reveal';
import { awards } from '../data/credentials';

const Awards: React.FC = () => (
  <Box component="section" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Awards &amp; Achievements</SectionTitle>
    <CardGrid min={280}>
      {awards.map((award, index) => (
        <Reveal key={`${award.title}-${award.year}`} delay={index * 0.1}>
          <Paper elevation={3} sx={{ p: 3, height: '100%', textAlign: 'center', '&:hover': { transform: 'translateY(-8px)' } }}>
            <AwardIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h5" color="primary" fontWeight={600} gutterBottom>
              {award.title}
            </Typography>
            <Typography color="text.secondary">{award.org}</Typography>
            <Typography variant="body2" color="text.secondary">
              {award.year}
            </Typography>
          </Paper>
        </Reveal>
      ))}
    </CardGrid>
  </Box>
);

export default Awards;
