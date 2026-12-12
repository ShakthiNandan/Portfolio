import React from 'react';
import { Box, Typography, Paper, Link } from '@mui/material';
import { School as SchoolIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import CardGrid from './CardGrid';
import Reveal from './Reveal';
import { certifications } from '../data/credentials';

const Certifications: React.FC = () => (
  <Box component="section" id="certifications" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Certifications</SectionTitle>
    <CardGrid min={260}>
      {certifications.map((cert, index) => (
        <Reveal key={cert.title} delay={(index % 4) * 0.1}>
          <Paper
            elevation={3}
            sx={{
              p: 3,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              '&:hover': { transform: 'translateY(-5px)' },
            }}
          >
            <SchoolIcon sx={{ fontSize: 40, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" component="h3" fontWeight={600} gutterBottom>
              {cert.title}
            </Typography>
            <Typography color="text.secondary">{cert.issuer}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {cert.date}
            </Typography>
            {cert.url && (
              <Link href={cert.url} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ mt: 'auto' }}>
                View Certificate
              </Link>
            )}
          </Paper>
        </Reveal>
      ))}
    </CardGrid>
  </Box>
);

export default Certifications;
