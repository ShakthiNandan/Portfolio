import React from 'react';
import { Box } from '@mui/material';
import { Code as CodeIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import AlternatingTimeline from './AlternatingTimeline';
import { timeline } from '../data/credentials';

const Timeline: React.FC = () => (
  <Box component="section" id="timeline" sx={{ py: { xs: 4, md: 6 } }}>
    <SectionTitle>Skill Development</SectionTitle>
    <AlternatingTimeline
      items={timeline.map((e) => ({ date: e.year, title: e.title, icon: <CodeIcon fontSize="small" /> }))}
    />
  </Box>
);

export default Timeline;
