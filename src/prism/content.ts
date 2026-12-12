// Everything the seven rays say. Each colour is one path through the portfolio.
import { profile } from '../data/profile';
import { certifications, patents, awards, positions, skills } from '../data/credentials';

export interface Link {
  label: string;
  href: string;
}

export interface Action {
  kind: 'model' | 'game';
  label: string;
  src: string;
  title: string;
  /** a still image shown before a game starts */
  poster?: string;
}

export interface Pane {
  title: string;
  text: string;
  tags?: string[];
  links?: Link[];
  image?: string;
  action?: Action;
}

export interface ListEntry {
  title: string;
  note?: string;
  href?: string;
}

/** A plain stop on the beam: the light bounces off a mirror above it. */
export interface TextItem {
  kind: 'text';
  title: string;
  meta: string;
  text: string;
  list?: ListEntry[];
  tagGroups?: { title: string; items: string[] }[];
  links?: Link[];
  action?: Action;
}

/** Two things at once: a half-silvered mirror splits the beam into two parallel streams. */
export interface SplitItem {
  kind: 'split';
  title: string;
  meta: string;
  text: string;
  split: { title: string; meta: string; text: string }[];
}

/** A category: a smaller prism splits the beam into one glass pane per entry. */
export interface PrismItem {
  kind: 'prism';
  title: string;
  text: string;
  panes: Pane[];
}

export type Item = TextItem | SplitItem | PrismItem;

export interface Ray {
  id: string;
  name: string;
  color: string;
  title: string;
  intro: string;
  items: Item[];
}

const gh = (name: string, owner = 'ShakthiNandan') => `https://github.com/${owner}/${name}`;
const code = (name: string, owner?: string): Link => ({ label: 'Code', href: gh(name, owner) });
const live = (href: string): Link => ({ label: 'Visit', href });

const about: Ray = {
  id: 'about',
  name: 'About',
  color: '#a06bff',
  title: 'About me',
  intro: 'Who I am, what I work on, and what I build when nobody is asking.',
  items: [
    {
      kind: 'text',
      title: profile.name,
      meta: `${profile.role} · ${profile.location}`,
      text:
        'I write backend and full-stack software, mostly in Elixir and Go, and reach for Python whenever machine learning is involved. ' +
        'I graduated in 2026 with a B.Tech in Artificial Intelligence and Data Science from Coimbatore Institute of Technology.',
    },
    {
      kind: 'text',
      title: 'What I work on',
      meta: 'Intelitor and TekMedia Software',
      text:
        'I build physical security software at Intelitor, and work as a software development engineer at TekMedia Software. ' +
        'I like automating things away, staying close to the terminal, and software that has to work with real hardware.',
    },
    {
      kind: 'text',
      title: 'Outside work',
      meta: 'Android, Blender and Godot',
      text:
        'I publish small Android utilities as SSSProductions, have been modelling in Blender since 2017, and make little games in Godot. ' +
        'Lately I have been rebuilding real objects in 3D from ordinary phone photos.',
    },
    {
      kind: 'text',
      title: 'Tools I reach for',
      meta: 'Languages, frameworks and the rest',
      text: 'The stack I use most, grouped by where it fits.',
      tagGroups: skills,
    },
    {
      kind: 'text',
      title: 'Get in touch',
      meta: 'Email, GitHub and LinkedIn',
      text: 'The quickest way to reach me is email. My code lives on GitHub, and my full work history is on LinkedIn.',
      links: [
        { label: 'Email me', href: `mailto:${profile.email}` },
        { label: 'GitHub', href: profile.github },
        { label: 'LinkedIn', href: profile.linkedin },
      ],
    },
  ],
};

const work: Ray = {
  id: 'work',
  name: 'Work',
  color: '#5b5cf6',
  title: 'Work',
  intro: 'From freelance 3D work to software engineering, every role I have held, in order.',
  items: [
    {
      kind: 'text',
      title: 'Freelance 3D Artist',
      meta: 'Freelancer.com · Remote · 01/2022 to 06/2025',
      text: 'Three and a half years of 3D modelling and animation in Blender for clients on Freelancer.com, alongside my studies.',
    },
    {
      kind: 'text',
      title: 'Web Development Intern',
      meta: 'Aalam Cloud · Coimbatore · 05/2023 to 11/2023',
      text: 'Six months building cloud-based web applications as part of a development team.',
    },
    {
      kind: 'text',
      title: 'Android Development Intern',
      meta: 'Prodigy Infotech · Coimbatore · 01/2024',
      text: 'A month-long internship building Android apps.',
    },
    {
      kind: 'text',
      title: 'Java Developer, Samsung Prism',
      meta: 'Samsung R&D Institute India, Bangalore · Remote · 04/2024 to 04/2025',
      text:
        'A year-long Samsung Prism project on on-device malware detection: Java code that parses files on the phone, ' +
        'and a TensorFlow Lite model that flags the malicious ones without anything leaving the device.',
    },
    {
      kind: 'text',
      title: 'Web Developer',
      meta: 'Universiti Sains Islam Malaysia · 07/2024',
      text: 'Built the USIM Clinical System, an electronic health record in Flask and SQLite with QR-based access to patient data.',
    },
    {
      kind: 'text',
      title: 'Software Developer',
      meta: 'Lofty Agrotech · Coimbatore · 12/2024',
      text: 'Trained a MobileNetV2 model and built an OpenCV pipeline to classify plant images.',
    },
    {
      kind: 'text',
      title: 'Software Tester (intern)',
      meta: 'Akamai Technologies · Bengaluru · 06/2025 to 08/2025',
      text: 'UI testing and test automation with Python, Playwright and pytest, running in Jenkins pipelines.',
    },
    {
      kind: 'text',
      title: 'Full Stack Developer',
      meta: 'Icon Embeded Controls · Coimbatore · 11/2025 to 12/2025',
      text: "Built the company's website in Next.js and React, and took it from the first commit all the way to hosting.",
    },
    {
      kind: 'split',
      title: 'Software Development Engineer',
      meta: 'Two roles at the same time · 2026 to now',
      text: 'Since January 2026 I have worked two roles side by side.',
      split: [
        {
          title: 'Intelitor',
          meta: '01/2026 to now',
          text: 'Software development for physical security products.',
        },
        {
          title: 'TekMedia Software',
          meta: '07/2026 to now',
          text:
            'Joined as an intern in January 2026, where much of the work was with cameras, and became a software development engineer in July 2026.',
        },
      ],
    },
  ],
};

const projects: Ray = {
  id: 'projects',
  name: 'Projects',
  color: '#2f86ff',
  title: 'Projects',
  intro: 'Software I have designed and built, grouped by the kind of problem each one solves.',
  items: [
    {
      kind: 'prism',
      title: 'AI and machine learning',
      text: 'Models that see, classify and act.',
      panes: [
        {
          title: 'AI Agent for Mobiles',
          text: 'Automates an Android phone through Shizuku, with the decisions made by Groq, Gemini or a local Ollama model.',
          tags: ['Python', 'Shizuku', 'LLMs'],
          links: [code('AI-Agent-for-Mobiles')],
        },
        {
          title: 'On-Device Malware Detection',
          text: 'My Samsung Prism project: an Android app that runs a TensorFlow Lite model to flag malicious files on the phone itself.',
          tags: ['Java', 'TensorFlow Lite', 'Android'],
        },
        {
          title: 'Paddy Disease Classifier',
          text: 'A convolutional neural network that tells apart ten paddy diseases from photos of the leaves.',
          tags: ['Python', 'TensorFlow', 'CNN'],
          links: [code('CNN-Paddy-Disease-Classifier', 'B3-SOFTWARE')],
        },
        {
          title: 'Plant Disease Identification',
          text: 'Image processing and machine learning that spots signs of disease in photos of plants.',
          tags: ['Python', 'OpenCV'],
          links: [code('Plant-Disease-Identification')],
        },
        {
          title: 'Face Recognition Attendance',
          text: 'Marks attendance by recognising faces, with DeepStack running in Docker behind a Flask app.',
          tags: ['Flask', 'Docker', 'DeepStack'],
          links: [code('AttendanceMarker')],
        },
      ],
    },
    {
      kind: 'prism',
      title: 'Web and full stack',
      text: 'Sites, dashboards and record systems.',
      panes: [
        {
          title: 'Icon Embeded Controls',
          text: 'A responsive website for an industrial equipment maker, with product search, contact forms and SEO work.',
          tags: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
          links: [live('https://www.iconembededcontrols.com')],
          image: '/images/icon_site_thumb.png',
        },
        {
          title: 'ScrumAI',
          text: 'A dashboard for keeping track of teams, projects and the production systems they run.',
          tags: ['Go'],
          links: [code('ScrumAI')],
        },
        {
          title: 'USIM Clinical System',
          text: 'Electronic health records for Universiti Sains Islam Malaysia, with QR codes that open a patient’s data.',
          tags: ['Flask', 'SQLite'],
          links: [code('Clinical-System-USIM')],
        },
        {
          title: 'MEDME',
          text: 'Software for the resuscitation room that records patient vitals and keeps their health records together.',
          tags: ['TypeScript', 'Node.js', 'PostgreSQL'],
          links: [code('Medme-frontend')],
        },
        {
          title: 'Typing Test App',
          text: 'A Flask app that measures how fast and how accurately you type.',
          tags: ['Flask', 'JavaScript'],
        },
      ],
    },
    {
      kind: 'prism',
      title: 'Tools and automation',
      text: 'Things that do the boring part for me.',
      panes: [
        {
          title: 'ONVIF Lab',
          text: 'Experiments with ONVIF network cameras and the events they send, written in Elixir.',
          tags: ['Elixir', 'ONVIF'],
          links: [code('ONVIF-LAB')],
        },
        {
          title: 'Playwright Actions',
          text: 'A set of browser automation workflows built with Playwright.',
          tags: ['Python', 'Playwright'],
          links: [code('Playwright-Actions')],
        },
        {
          title: 'AES-RSA Secure File Transfer',
          text: 'Sends files encrypted with AES, and exchanges the keys safely with RSA.',
          tags: ['Python', 'Cryptography'],
          links: [code('AES-RSA-SECURE-FILE-TRANSFER')],
        },
      ],
    },
    {
      kind: 'prism',
      title: '3D and VR',
      text: 'Real places and objects, rebuilt to explore.',
      panes: [
        {
          title: '360° VR College Tour',
          text: 'A virtual reality tour of the college campus built from 360° photos, recognised at the IEEE Project Expo 2024.',
          tags: ['Three.js', 'Flask', 'HTML5'],
          links: [code('360-VR-College'), live('https://shakthi.pythonanywhere.com/')],
          image: '/images/VR.jpg',
        },
        {
          title: 'Cars Showcase',
          text: 'Hot Wheels cars rebuilt in 3D from photos, and shown in an interactive 3D viewer.',
          tags: ['React', 'Three.js', 'Firebase'],
        },
      ],
    },
  ],
};

const apps: Ray = {
  id: 'apps',
  name: 'Android apps',
  color: '#23d16a',
  title: 'Android apps',
  intro: 'Small, focused Android apps that I publish as Shakthi Nandan for SSSProductions.',
  items: [
    {
      kind: 'prism',
      title: 'Ready for Google Play',
      text: 'Finished, and on their way to the store.',
      panes: [
        {
          title: 'CallSpeaker',
          text: 'Turns on the speakerphone the moment you answer a call, so you never have to reach for the button.',
          tags: ['Kotlin', 'Android'],
          links: [code('CallSpeaker')],
        },
        {
          title: 'AppKiller',
          text: 'An Android utility for closing apps from one place.',
          tags: ['Kotlin', 'Android'],
          links: [code('AppKiller')],
        },
        {
          title: 'SplatCapture',
          text: 'A panorama camera app for Android.',
          tags: ['Android'],
        },
        {
          title: 'MotoGuide',
          text: 'A finished Android app, now being prepared for release on Google Play.',
          tags: ['Android'],
        },
        {
          title: 'Ace',
          text: 'A game where you play against an AI opponent. The gameplay and the AI are still being tuned before release.',
          tags: ['Android', 'Game'],
        },
      ],
    },
    {
      kind: 'prism',
      title: 'In the works',
      text: 'Being built or planned next.',
      panes: [
        {
          title: 'Web sharer',
          text: 'Currently being built.',
          tags: ['Android'],
        },
        {
          title: 'Controller',
          text: 'An Android controller for Lightning AI Studio, still in planning.',
          tags: ['Android'],
        },
      ],
    },
  ],
};

const recognition: Ray = {
  id: 'recognition',
  name: 'Recognition',
  color: '#ffd23d',
  title: 'Recognition',
  intro: 'Patents, awards, certifications, and the roles I took on in college.',
  items: [
    {
      kind: 'text',
      title: 'Patents',
      meta: 'Inventions',
      text: 'Two inventions: a wearable that controls devices, and a chatbot built for the COVID-19 pandemic.',
      list: patents.map((p) => ({ title: p.title, note: `${p.date} · ${p.summary}` })),
    },
    {
      kind: 'text',
      title: 'Awards',
      meta: 'Competitions and expos',
      text: 'My 360° VR college tour was recognised at the IEEE Project Expo in 2024.',
      list: awards.map((a) => ({ title: a.title, note: `${a.org} · ${a.year}` })),
    },
    {
      kind: 'text',
      title: 'Certifications',
      meta: `${certifications.length} courses`,
      text: 'From Python and SQL basics to building MCP servers and working with Claude Code.',
      list: certifications.map((c) => ({ title: c.title, note: `${c.issuer} · ${c.date}`, href: c.url || undefined })),
    },
    {
      kind: 'text',
      title: 'Roles in college',
      meta: 'Coimbatore Institute of Technology',
      text: 'Organising events, editing the department magazine and taking part in student chapters.',
      list: positions.map((p) => ({ title: p.title, note: `${p.org} · ${p.period}` })),
    },
  ],
};

const games: Ray = {
  id: 'games',
  name: 'Games',
  color: '#ff8a2b',
  title: 'Games',
  intro: 'Small games I made in Godot and for Android. The Godot games are playable right here.',
  items: [
    {
      kind: 'text',
      title: 'Ace',
      meta: 'Android · in development',
      text: 'A game against an AI opponent. It is still being tuned before release.',
    },
    {
      kind: 'text',
      title: 'Pizza',
      meta: 'Godot · playable in the browser',
      text: 'Make pizzas and serve them to your customers, in a small game built in Godot.',
      action: { kind: 'game', label: 'Play Pizza', src: '/data/HTML/pizza-wrapper.html', title: 'Pizza', poster: '/data/Pizza/Pizza.png' },
    },
    {
      kind: 'text',
      title: 'Akka Birthday',
      meta: 'Godot · playable in the browser',
      text: 'A small birthday game made in Godot.',
      action: { kind: 'game', label: 'Play Akka Birthday', src: '/data/HTML/game-wrapper.html', title: 'Akka Birthday', poster: '/data/HTML/akka%20Birthday.png' },
    },
  ],
};

const model = (title: string, path: string): Action => ({ kind: 'model', label: 'View in 3D', src: path, title });

const art: Ray = {
  id: 'art',
  name: '3D art',
  color: '#ff3b3b',
  title: '3D art',
  intro: 'Models I made in Blender, from characters and props to full buildings. Drag any model to turn it.',
  items: [
    {
      kind: 'text',
      title: 'Dragon head',
      meta: 'Blender · character',
      text: 'A dragon head inspired by the boss in Magic Rampage.',
      action: model('Dragon head', '/data/models/Dragon.glb'),
    },
    {
      kind: 'text',
      title: 'Stealth visor',
      meta: 'Blender · prop',
      text: 'The helmet of a Shadow Fight 3 boss, rebuilt in 3D.',
      action: model('Stealth visor', '/data/models/Stealth Visor.glb'),
    },
    {
      kind: 'text',
      title: 'Assault rifle',
      meta: 'Blender · hard surface',
      text: 'A detailed, true-to-scale model of an assault rifle.',
      action: model('Assault rifle', '/data/models/Assault.glb'),
    },
    {
      kind: 'text',
      title: 'Chess board',
      meta: 'Blender · textured set',
      text: 'A full chess board with every piece modelled and textured.',
      action: model('Chess board', '/data/models/Chess.glb'),
    },
    {
      kind: 'text',
      title: 'Temple exterior',
      meta: 'Blender · architecture',
      text: 'An architectural visualisation of a temple exterior.',
      action: model('Temple exterior', '/data/models/exterior.glb'),
    },
    {
      kind: 'text',
      title: 'School building',
      meta: 'Blender · architecture',
      text: 'My old school, rebuilt in 3D.',
      action: model('School building', '/data/models/Smbm render.glb'),
    },
    {
      kind: 'text',
      title: 'Clash of Clans base',
      meta: 'Blender · game style',
      text: 'A Clash of Clans base recreated in the game’s own style.',
      action: model('Clash of Clans base', '/data/models/coc.glb'),
    },
  ],
};

export const RAYS: Ray[] = [about, work, projects, apps, recognition, games, art];
