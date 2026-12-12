import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { motion } from 'framer-motion';

export interface TimelineItem {
  date: string;
  title: string;
  subtitle?: string;
  points?: string[];
  icon: React.ReactNode;
}

const AlternatingTimeline: React.FC<{ items: TimelineItem[] }> = ({ items }) => (
  <Box sx={{ position: 'relative', py: 1 }}>
    <Box
      sx={{
        position: 'absolute',
        left: { xs: 20, sm: '50%' },
        top: 0,
        bottom: 0,
        width: '2px',
        bgcolor: 'primary.main',
        opacity: 0.3,
        transform: 'translateX(-50%)',
      }}
    />
    {items.map((item, index) => {
      const isLeft = index % 2 === 0;
      return (
        <Box
          key={`${item.date}-${item.title}`}
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexDirection: { xs: 'row', sm: isLeft ? 'row' : 'row-reverse' },
            position: 'relative',
            mb: 3,
          }}
        >
          <Box
            sx={{
              width: { xs: 'auto', sm: '50%' },
              flexGrow: { xs: 1, sm: 0 },
              ml: { xs: '56px', sm: 0 },
              pr: { sm: isLeft ? 5 : 0 },
              pl: { sm: isLeft ? 0 : 5 },
              textAlign: { sm: isLeft ? 'right' : 'left' },
            }}
          >
            <motion.div
              initial={{ opacity: 0, x: isLeft ? -40 : 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
            >
              <Paper
                elevation={2}
                sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2, '&:hover': { transform: 'translateY(-4px)' } }}
              >
                <Typography color="primary" fontWeight={600} variant="body2" sx={{ display: { sm: 'none' } }}>
                  {item.date}
                </Typography>
                <Typography variant="h6">{item.title}</Typography>
                {item.subtitle && <Typography color="text.secondary">{item.subtitle}</Typography>}
                {item.points?.map((point) => (
                  <Typography key={point} variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {point}
                  </Typography>
                ))}
              </Paper>
            </motion.div>
          </Box>
          <Box
            sx={{
              position: 'absolute',
              left: { xs: 20, sm: '50%' },
              transform: 'translateX(-50%)',
              width: 40,
              height: 40,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 3,
            }}
          >
            {item.icon}
          </Box>
          <Typography
            color="primary"
            fontWeight={600}
            variant="h6"
            sx={{ display: { xs: 'none', sm: 'block' }, width: '50%', px: 5, textAlign: isLeft ? 'left' : 'right' }}
          >
            {item.date}
          </Typography>
        </Box>
      );
    })}
  </Box>
);

export default AlternatingTimeline;
