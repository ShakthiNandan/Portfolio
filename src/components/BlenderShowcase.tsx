// src/components/BlenderShowcase.tsx
import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, IconButton, Stack } from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import LazyModelViewer from './LazyModelViewer';
import { models } from '../data/credentials';

const blenderModels = models.map((m) => ({ title: m.title, description: m.note, modelPath: m.path }));

const BlenderShowcase: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [userInteracted, setUserInteracted] = useState(false);

  useEffect(() => {
    if (userInteracted) return; // Don't set up timer if user has interacted

    const timer = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prevIndex) => (prevIndex + 1) % blenderModels.length);
    }, 30000);

    return () => clearInterval(timer);
  }, [userInteracted]);

  const handlePrevious = () => {
    setUserInteracted(true);
    setDirection(-1);
    setCurrentIndex((prevIndex) => (prevIndex - 1 + blenderModels.length) % blenderModels.length);
  };

  const handleNext = () => {
    setUserInteracted(true);
    setDirection(1);
    setCurrentIndex((prevIndex) => (prevIndex + 1) % blenderModels.length);
  };

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  return (
    <Box>
        
        <Box onPointerDown={() => setUserInteracted(true)} sx={{ position: 'relative', height: { xs: 560, sm: 600 }, overflow: 'hidden' }}>
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={currentIndex}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
              }}
              style={{ position: 'absolute', width: '100%' }}
            >
              <Paper
                elevation={3}
                sx={{
                  p: 3,
                  px: { xs: 3, md: 9 },
                  height: '100%',
                  backgroundColor: 'background.paper',
                  transition: 'all 0.3s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: (theme) => `0 8px 24px ${
                      theme.palette.mode === 'dark' 
                        ? 'rgba(255,255,255,0.1)' 
                        : 'rgba(0,0,0,0.1)'
                    }`,
                  },
                }}
              >
                <Typography
                  variant="h5"
                  gutterBottom
                  sx={{
                    color: 'primary.main',
                    fontWeight: 600,
                    mb: 2,
                  }}
                >
                  {blenderModels[currentIndex].title}
                </Typography>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  paragraph
                  sx={{ mb: 3 }}
                >
                  {blenderModels[currentIndex].description}
                </Typography>
                <Box
                  sx={{ 
                    height: 400, 
                    mb: 2,
                    borderRadius: 2,
                    overflow: 'hidden',
                    backgroundColor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(255,255,255,0.05)'
                        : 'rgba(0,0,0,0.02)',
                  }}
                >
                  <LazyModelViewer
                    modelUrl={blenderModels[currentIndex].modelPath}
                  />
                </Box>
              </Paper>
            </motion.div>
          </AnimatePresence>

          <IconButton
            aria-label="previous"
            onClick={handlePrevious}
            sx={{
              position: 'absolute',
              left: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              color: 'white',
              zIndex: 2,
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
              },
            }}
          >
            <ChevronLeft />
          </IconButton>

          <IconButton
            aria-label="next"
            onClick={handleNext}
            sx={{
              position: 'absolute',
              right: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              color: 'white',
              zIndex: 2,
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
              },
            }}
          >
            <ChevronRight />
          </IconButton>

          <Stack
            direction="row"
            spacing={1}
            sx={{
              position: 'absolute',
              bottom: 16,
              left: '50%',
              transform: 'translateX(-50%)',
            }}
          >
            {blenderModels.map((_, index) => (
              <Box
                key={index}
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: index === currentIndex ? 'primary.main' : 'action.disabled',
                  cursor: 'pointer',
                  transition: 'background-color 0.3s',
                  '&:hover': {
                    backgroundColor: index === currentIndex ? 'primary.main' : 'action.active',
                  },
                }}
                onClick={() => {
                  setUserInteracted(true);
                  setDirection(index > currentIndex ? 1 : -1);
                  setCurrentIndex(index);
                }}
              />
            ))}
          </Stack>
        </Box>
    </Box>
  );
};

export default BlenderShowcase;
