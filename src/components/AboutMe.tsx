import React from 'react';
import { Box, Typography, Paper, Stack, IconButton, Chip, Tooltip } from '@mui/material';
import {
  Email as EmailIcon,
  GitHub as GitHubIcon,
  LinkedIn as LinkedInIcon,
  School as SchoolIcon,
  LocationOn as LocationIcon,
  Work as WorkIcon,
} from '@mui/icons-material';
import Reveal from './Reveal';
import { titleGradient } from './SectionTitle';
import { profile } from '../data/profile';

const InfoItem: React.FC<{ icon: React.ReactNode; text: string }> = ({ icon, text }) => (
  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
    {icon}
    <Typography sx={{ overflowWrap: 'anywhere' }}>{text}</Typography>
  </Stack>
);

const links = [
  { label: 'LinkedIn', href: profile.linkedin, icon: <LinkedInIcon fontSize="large" /> },
  { label: 'GitHub', href: profile.github, icon: <GitHubIcon fontSize="large" /> },
];

const AboutMe: React.FC = () => (
  <Box component="section" id="about-me" sx={{ py: { xs: 3, md: 4 } }}>
    <Reveal>
      <Paper
        elevation={3}
        sx={{
          p: { xs: 3, md: 5 },
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'linear-gradient(90deg, #1976d2, #9c27b0)',
          },
        }}
      >
        <Typography
          variant="h3"
          component="h2"
          align="center"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '2.25rem', sm: '3.5rem' },
            letterSpacing: 2,
            background: (theme) => titleGradient(theme.palette.mode),
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
          }}
        >
          NANDAN&apos;S PRISM
        </Typography>
        <Typography variant="h5" align="center" color="primary" sx={{ mt: 1 }}>
          {profile.name}
        </Typography>
        <Typography align="center" color="text.secondary" sx={{ mb: 4 }}>
          {profile.role} at {profile.company}
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '3fr 2fr' }, gap: 4 }}>
          <Stack spacing={2}>
            {[profile.intro, ...profile.about].map((text) => (
              <Typography key={text} sx={{ lineHeight: 1.7 }}>
                {text}
              </Typography>
            ))}
            <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
              {profile.stack.map((tech) => (
                <Chip key={tech} label={tech} />
              ))}
            </Stack>
          </Stack>

          <Stack spacing={2}>
            <InfoItem icon={<WorkIcon color="primary" />} text={`${profile.role}, ${profile.company}`} />
            <InfoItem icon={<SchoolIcon color="primary" />} text={`${profile.education.degree}, ${profile.education.school}`} />
            <InfoItem icon={<LocationIcon color="primary" />} text={profile.location} />
            <InfoItem icon={<EmailIcon color="primary" />} text={profile.email} />
            <Stack direction="row" spacing={1}>
              {links.map((link) => (
                <Tooltip key={link.label} title={link.label}>
                  <IconButton color="primary" href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
                    {link.icon}
                  </IconButton>
                </Tooltip>
              ))}
            </Stack>
          </Stack>
        </Box>
      </Paper>
    </Reveal>
  </Box>
);

export default AboutMe;
