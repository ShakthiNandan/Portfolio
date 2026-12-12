import React from 'react';
import { Box } from '@mui/material';
import { Work as WorkIcon, Code as CodeIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import AlternatingTimeline from './AlternatingTimeline';
import { experience } from '../data/experience';

const ProfessionalExperience: React.FC = () => (
  <Box component="section" id="experience" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Professional Experience</SectionTitle>
    <AlternatingTimeline
      items={experience.map((job) => ({
        date: job.period,
        title: job.title,
        subtitle: `${job.company} | ${job.place}`,
        points: job.points,
        icon: job.current ? <WorkIcon fontSize="small" /> : <CodeIcon fontSize="small" />,
      }))}
    />
  </Box>
);

export default ProfessionalExperience;
