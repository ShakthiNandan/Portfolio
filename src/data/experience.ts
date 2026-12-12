export interface Job {
  title: string;
  company: string;
  place: string;
  period: string;
  points: string[];
  current?: boolean;
}

export const experience: Job[] = [
  {
    title: 'Backend and Full-Stack Engineer',
    company: 'Intelitor',
    place: 'Coimbatore',
    period: 'Now',
    current: true,
    points: [
      'Physical security as a service: edge gateway in Go, video management system in Elixir, Phoenix and Ash, and AI analytics at the edge',
    ],
  },
  {
    title: 'Freelance Developer',
    company: 'Independent',
    place: 'Remote',
    period: 'Ongoing',
    points: ['Field service management app for a client, built with Flutter and Supabase'],
  },
  {
    title: 'Full Stack Developer',
    company: 'Icon Embeded Controls',
    place: 'Coimbatore',
    period: '11/2025 to 12/2025',
    points: ['Company website in Next.js and React, from build to hosting'],
  },
  {
    title: 'Software Tester',
    company: 'Akamai Technologies',
    place: 'Bangalore',
    period: '06/2025',
    points: ['UI testing and automation with Python Playwright and Jenkins'],
  },
  {
    title: 'Software Developer',
    company: 'Lofty Agrotech',
    place: 'Coimbatore',
    period: '12/2024',
    points: ['Plant image classification with MobileNetV2 and OpenCV'],
  },
  {
    title: 'Web Developer',
    company: 'Universiti Sains Islam Malaysia',
    place: 'Malaysia',
    period: '07/2024',
    points: ['USIM Clinical System, an electronic health record in Flask and SQLite'],
  },
  {
    title: 'Java Developer',
    company: 'Samsung Prism',
    place: 'Coimbatore',
    period: '05/2024',
    points: ['On-device malware detection pipeline with TensorFlow Lite and Java file parsing'],
  },
  {
    title: 'Android Development Intern',
    company: 'Prodigy Infotech',
    place: 'Coimbatore',
    period: '01/2024',
    points: ['Mobile app development in Android'],
  },
  {
    title: 'Web Development Intern',
    company: 'Aalam Cloud',
    place: 'Coimbatore',
    period: '05/2023 to 11/2023',
    points: ['Cloud-based web development'],
  },
];
