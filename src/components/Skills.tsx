import React from 'react';
import { Box, Typography, Paper, Chip } from '@mui/material';
import {
  Storage as DataIcon,
  Web as WebIcon,
  Memory as AIIcon,
  VideogameAsset as GameIcon,
  Terminal as BackendIcon,
  BugReport as TestIcon,
} from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import CardGrid from './CardGrid';
import Reveal from './Reveal';
import { skills } from '../data/credentials';

// Same order as the groups in data/credentials.ts
const icons = [BackendIcon, WebIcon, DataIcon, AIIcon, TestIcon, GameIcon];

const Skills: React.FC = () => (
  <Box component="section" id="skills" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Skills</SectionTitle>
    <CardGrid min={300}>
      {skills.map((group, index) => {
        const Icon = icons[index % icons.length];
        return (
          <Reveal key={group.title} delay={(index % 3) * 0.1}>
            <Paper
              elevation={2}
              sx={{ p: 3, height: '100%', textAlign: 'center', '&:hover': { transform: 'translateY(-5px)' } }}
            >
              <Box
                sx={{ display: 'inline-flex', p: 2, borderRadius: '50%', bgcolor: 'primary.main', color: '#fff', boxShadow: 4, mb: 2 }}
              >
                <Icon fontSize="large" />
              </Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                {group.title}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
                {group.items.map((skill) => (
                  <Chip key={skill} label={skill} size="small" variant="outlined" color="primary" sx={{ color: 'text.primary' }} />
                ))}
              </Box>
            </Paper>
          </Reveal>
        );
      })}
    </CardGrid>
  </Box>
);

export default Skills;
