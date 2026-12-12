export interface Project {
  title: string;
  summary: string;
  tech: string[];
  group: 'Recent' | 'Featured' | 'Earlier';
  repo?: string;
  live?: string;
  image?: string;
}

const gh = (name: string, owner = 'ShakthiNandan') => `https://github.com/${owner}/${name}`;

export const projects: Project[] = [
  {
    title: 'CallSpeaker',
    summary: 'Android utility that turns on the speakerphone as soon as you answer a call.',
    tech: ['Kotlin', 'Android'],
    group: 'Recent',
    repo: gh('CallSpeaker'),
  },
  {
    title: 'AppKiller',
    summary: 'Android utility for closing apps, one of my SSSProductions apps.',
    tech: ['Kotlin', 'Android'],
    group: 'Recent',
    repo: gh('AppKiller'),
  },
  {
    title: 'AI Agent for Mobiles',
    summary: 'Phone automation through Shizuku, driven by Groq, Gemini or a local Ollama model.',
    tech: ['Python', 'Shizuku', 'LLMs'],
    group: 'Recent',
    repo: gh('AI-Agent-for-Mobiles'),
  },
  {
    title: 'ScrumAI',
    summary: 'Dashboard for keeping track of teams, projects and production systems.',
    tech: ['Go'],
    group: 'Recent',
    repo: gh('ScrumAI'),
  },
  {
    title: 'ONVIF Lab',
    summary: 'Experiments with ONVIF cameras and their events, written in Elixir.',
    tech: ['Elixir', 'ONVIF'],
    group: 'Recent',
    repo: gh('ONVIF-LAB'),
  },
  {
    title: 'Playwright Actions',
    summary: 'A set of browser automation workflows built with Playwright.',
    tech: ['Python', 'Playwright'],
    group: 'Recent',
    repo: gh('Playwright-Actions'),
  },
  {
    title: 'Icon Embeded Controls',
    summary:
      'Responsive website for an industrial equipment maker, with product search, contact forms and SEO work.',
    tech: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    group: 'Featured',
    live: 'https://www.iconembededcontrols.com',
    image: '/images/icon_site_thumb.png',
  },
  {
    title: '360° VR College Tour',
    summary:
      'Web-based virtual reality tour of the college campus, built from 360° photography. Demoed at the IEEE Project Expo.',
    tech: ['Three.js', 'Flask', 'HTML5'],
    group: 'Featured',
    repo: gh('360-VR-College'),
    live: 'https://shakthi.pythonanywhere.com/',
    image: '/images/VR.png',
  },
  {
    title: 'USIM Clinical System',
    summary: 'Electronic health records with QR-based access to patient data, built for Universiti Sains Islam Malaysia.',
    tech: ['Flask', 'SQLite'],
    group: 'Earlier',
    repo: gh('Clinical-System-USIM'),
  },
  {
    title: 'MEDME',
    summary: 'Resuscitation room software for recording patient vitals and health records.',
    tech: ['TypeScript', 'Node.js', 'PostgreSQL'],
    group: 'Earlier',
    repo: gh('Medme-frontend'),
  },
  {
    title: 'Paddy Disease Classifier',
    summary: 'Deep learning model that tells apart ten paddy diseases from leaf images.',
    tech: ['Python', 'TensorFlow', 'CNN'],
    group: 'Earlier',
    repo: gh('CNN-Paddy-Disease-Classifier', 'B3-SOFTWARE'),
  },
  {
    title: 'Plant Disease Identification',
    summary: 'Image processing and machine learning model for spotting plant diseases.',
    tech: ['Python', 'OpenCV'],
    group: 'Earlier',
    repo: gh('Plant-Disease-Identification'),
  },
  {
    title: 'On-Device Malware Detection',
    summary: 'Samsung Prism project: an Android app that runs a TensorFlow Lite model to flag malicious files.',
    tech: ['Java', 'TensorFlow Lite', 'Android'],
    group: 'Earlier',
  },
  {
    title: 'Face Recognition Attendance',
    summary: 'Attendance tracking with face recognition, running DeepStack in Docker behind Flask.',
    tech: ['Flask', 'Docker', 'DeepStack'],
    group: 'Earlier',
    repo: gh('AttendanceMarker'),
  },
  {
    title: 'AES-RSA Secure File Transfer',
    summary: 'File transfer that encrypts with AES and exchanges keys with RSA.',
    tech: ['Python', 'Cryptography'],
    group: 'Earlier',
    repo: gh('AES-RSA-SECURE-FILE-TRANSFER'),
  },
  {
    title: 'Typing Test App',
    summary: 'Flask app that measures typing speed and accuracy.',
    tech: ['Flask', 'JavaScript'],
    group: 'Earlier',
  },
];
