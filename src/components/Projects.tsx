import React, { useState } from 'react';
import { Box, Typography, Paper, Link, Chip, Button, Pagination } from '@mui/material';
import { GitHub as GitHubIcon, Visibility as DemoIcon, Code as CodeIcon } from '@mui/icons-material';
import SectionTitle from './SectionTitle';
import CardGrid from './CardGrid';
import { projects } from '../data/projects';

const PER_PAGE = 6;
const groups = ['All', ...new Set(projects.map((p) => p.group))];
const linkSx = { display: 'flex', alignItems: 'center', gap: 1 };

const Projects: React.FC = () => {
  const [group, setGroup] = useState('All');
  const [page, setPage] = useState(1);
  const filtered = group === 'All' ? projects : projects.filter((p) => p.group === group);
  const pages = Math.ceil(filtered.length / PER_PAGE);

  return (
    <Box component="section" id="projects" sx={{ py: { xs: 4, md: 6 } }}>
      <SectionTitle>Projects</SectionTitle>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mb: 4 }}>
        {groups.map((name) => (
          <Button
            key={name}
            variant={group === name ? 'contained' : 'outlined'}
            aria-pressed={group === name}
            onClick={() => {
              setGroup(name);
              setPage(1);
            }}
            sx={{ minWidth: 100, ...(group === name && { background: 'linear-gradient(45deg, #1976d2, #9c27b0)' }) }}
          >
            {name}
          </Button>
        ))}
      </Box>

      <CardGrid min={420}>
        {filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((project) => (
          <Paper
            key={project.title}
            elevation={3}
            sx={{ p: 3, display: 'flex', flexDirection: 'column', '&:hover': { transform: 'translateY(-5px)' } }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <CodeIcon sx={{ fontSize: 40, color: 'primary.main' }} />
              <Typography variant="h5" component="h3" fontWeight={600}>
                {project.title}
              </Typography>
            </Box>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {project.summary}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {project.tech.map((tech) => (
                <Chip key={tech} label={tech} size="small" />
              ))}
            </Box>
            <Box sx={{ mt: 'auto', display: 'flex', gap: 3 }}>
              {project.repo && (
                <Link href={project.repo} target="_blank" rel="noopener noreferrer" underline="hover" sx={linkSx}>
                  <GitHubIcon /> View Code
                </Link>
              )}
              {project.live && (
                <Link href={project.live} target="_blank" rel="noopener noreferrer" underline="hover" sx={linkSx}>
                  <DemoIcon /> Live Site
                </Link>
              )}
            </Box>
          </Paper>
        ))}
      </CardGrid>

      {pages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination count={pages} page={page} onChange={(_, value) => setPage(value)} color="primary" />
        </Box>
      )}
    </Box>
  );
};

export default Projects;
