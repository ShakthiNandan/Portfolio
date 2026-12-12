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
    title: 'Software Development Engineer',
    company: 'Intelitor',
    place: 'Coimbatore',
    period: '01/2026 to now',
    current: true,
    points: [
      'Physical security as a service: edge gateway in Go, video management system in Elixir, Phoenix and Ash, and AI analytics at the edge',
    ],
  },
  {
    title: 'Software Development Engineer',
    company: 'TekMedia Software',
    place: 'Coimbatore',
    period: '07/2026 to now',
    current: true,
    points: ['Joined as a software development engineer intern in 01/2026, with much of the internship spent on cameras'],
  },
  {
    title: 'Full Stack Developer',
    company: 'Icon Embeded Controls',
    place: 'Coimbatore',
    period: '11/2025 to 12/2025',
    points: ['Company website in Next.js and React, from build to hosting'],
  },
  {
    title: 'Software Tester (intern)',
    company: 'Akamai Technologies',
    place: 'Bengaluru',
    period: '06/2025 to 08/2025',
    points: ['UI testing and automation with Python Playwright, pytest and Jenkins'],
  },
  {
    title: 'Freelance 3D Artist',
    company: 'Freelancer.com',
    place: 'Remote',
    period: '01/2022 to 06/2025',
    points: ['3D modelling and animation in Blender'],
  },
  {
    title: 'Java Developer (Samsung Prism intern)',
    company: 'Samsung R&D Institute India, Bangalore',
    place: 'Remote',
    period: '04/2024 to 04/2025',
    points: ['On-device malware detection pipeline with TensorFlow Lite and Java file parsing'],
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
