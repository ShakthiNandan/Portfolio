import { useMemo, useState } from 'react';
import HeroArt from './HeroArt';
import { profile } from '../data/profile';
import { experience } from '../data/experience';
import { projects, type Project } from '../data/projects';
import { skills, timeline, certifications, patents, awards, positions } from '../data/credentials';

export const Nav = () => (
  <header className="nav">
    <div className="wrap">
      <a className="brand" href="#top">{profile.brand}</a>
      <nav className="links" aria-label="Sections">
        <a href="#about">About</a>
        <a href="#experience">Experience</a>
        <a href="#projects">Projects</a>
        <a href="#skills">Skills</a>
        <a href="#showcase">3D and games</a>
        <a href="#contact">Contact</a>
      </nav>
    </div>
  </header>
);

export const Hero = () => (
  <section className="band hero" id="top">
    <div className="wrap">
      <div>
        <h1>{profile.name}</h1>
        <p className="role">
          {profile.role} at <b>{profile.company}</b>
        </p>
        <p className="intro">{profile.intro}</p>
        <p className="meta">
          <span>{profile.location}</span>
          <span>{profile.stack.slice(0, 5).join(' · ')}</span>
        </p>
        <div className="actions">
          <a className="btn primary" href="#projects">See my work</a>
          <a className="btn" href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a className="btn" href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
      <HeroArt />
    </div>
  </section>
);

export const About = () => (
  <section className="band" id="about">
    <div className="wrap about">
      <div>
        <h2>About</h2>
        <div className="text" style={{ marginTop: 20 }}>
          {profile.about.map((p) => <p key={p}>{p}</p>)}
        </div>
        <div className="actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
          <a className="btn" href={profile.resume} target="_blank" rel="noopener noreferrer">View resume</a>
        </div>
      </div>
      <div className="facts">
        <div>
          <h3>Working on now</h3>
          <ul className="now">{profile.now.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
        <div>
          <h3>Education</h3>
          <p>{profile.education.degree}</p>
          <p className="note">{profile.education.school}</p>
        </div>
        <div>
          <h3>Main stack</h3>
          <div className="chips">{profile.stack.map((s) => <span className="chip" key={s}>{s}</span>)}</div>
        </div>
      </div>
    </div>
  </section>
);

export const Experience = () => (
  <section className="band alt" id="experience">
    <div className="wrap">
      <div className="section-head"><h2>Experience</h2></div>
      <ol className="jobs" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {experience.map((j) => (
          <li className={`job${j.current ? ' current' : ''}`} key={j.company + j.period}>
            <span className="when">{j.period}</span>
            <div>
              <h3>
                {j.title || j.company}
                {j.title && <span className="at"> · {j.company}{j.place && `, ${j.place}`}</span>}
              </h3>
              {j.points.length > 0 && <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

const ProjectLinks = ({ p }: { p: Project }) =>
  p.repo || p.live ? (
    <div className="links-row">
      {p.live && <a href={p.live} target="_blank" rel="noopener noreferrer">Live site</a>}
      {p.repo && <a href={p.repo} target="_blank" rel="noopener noreferrer">Code</a>}
    </div>
  ) : null;

export const Projects = () => {
  const groups = ['Recent', 'Earlier'] as const;
  const [group, setGroup] = useState<(typeof groups)[number]>('Recent');
  const featured = projects.filter((p) => p.group === 'Featured');
  const list = useMemo(() => projects.filter((p) => p.group === group), [group]);
  return (
    <section className="band" id="projects">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2>Projects</h2>
            <p className="lede">Client work and the things I build on my own time. Most of the code lives on GitHub.</p>
          </div>
        </div>
        <div className="featured">
          {featured.map((p) => (
            <article className="feature" key={p.title}>
              {p.image && <img src={p.image} alt={`Screenshot of ${p.title}`} loading="lazy" />}
              <div className="body">
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
                <div className="chips">{p.tech.map((t) => <span className="chip" key={t}>{t}</span>)}</div>
                <ProjectLinks p={p} />
              </div>
            </article>
          ))}
        </div>
        <div className="filters" role="group" aria-label="Project period" style={{ margin: '32px 0 16px' }}>
          {groups.map((g) => (
            <button key={g} id={`filter-${g.toLowerCase()}`} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g === 'Recent' ? 'Recent' : 'College and earlier'}
            </button>
          ))}
        </div>
        <div className="grid">
          {list.map((p) => (
            <article className="card" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
              <div className="chips">{p.tech.map((t) => <span className="chip" key={t}>{t}</span>)}</div>
              <ProjectLinks p={p} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export const Skills = () => (
  <section className="band alt" id="skills">
    <div className="wrap">
      <div className="section-head"><h2>Skills</h2></div>
      <div className="skills">
        {skills.map((s) => (
          <div key={s.title}>
            <h3>{s.title}</h3>
            <div className="chips">{s.items.map((i) => <span className="chip" key={i}>{i}</span>)}</div>
          </div>
        ))}
      </div>
      <ol className="steps" aria-label="How I got here">
        {timeline.map((t) => (
          <li key={t.year}><span className="y">{t.year}</span>{t.title}</li>
        ))}
      </ol>
    </div>
  </section>
);

export const Credentials = () => (
  <section className="band" id="credentials">
    <div className="wrap">
      <div className="section-head"><h2>Patents, awards and more</h2></div>
      <div className="creds">
        <div>
          <h3 className="group">Patents</h3>
          <ul className="list">
            {patents.map((p) => (
              <li key={p.title}><span>{p.title}<small>{p.summary}</small></span><span>{p.date}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="group">Certifications</h3>
          <ul className="list">
            {certifications.map((c) => (
              <li key={c.title}>
                <span>{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.title}</a> : c.title}<small>{c.issuer}</small></span>
                <span>{c.date}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="group">Awards</h3>
          <ul className="list">
            {awards.map((a) => (
              <li key={a.title + a.year}><span>{a.title}<small>{a.org}</small></span><span>{a.year}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="group">At college</h3>
          <ul className="list">
            {positions.map((p) => (
              <li key={p.title}><span>{p.title}<small>{p.org}</small></span><span>{p.period}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </section>
);

export const Footer = () => (
  <footer className="band" style={{ paddingBlock: 28 }}>
    <div className="wrap">
      <span>© {new Date().getFullYear()} {profile.name}</span>
      <nav aria-label="Elsewhere">
        <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={`mailto:${profile.email}`}>Email</a>
      </nav>
    </div>
  </footer>
);
