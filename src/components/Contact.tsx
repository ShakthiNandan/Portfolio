import { useState, type FormEvent } from 'react';
import { profile } from '../data/profile';

// Opens the visitor's own mail app with the message filled in; nothing is sent from the site.
const Contact = () => {
  const [error, setError] = useState('');

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '').trim();
    const [name, email, subject, message] = ['name', 'email', 'subject', 'message'].map(get);
    if (!name || !email || !message) return setError('Please fill in your name, email and message.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('That email address does not look right.');
    setError('');
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject || `Hello from ${name}`)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section className="band" id="contact">
      <div className="wrap contact">
        <div>
          <h2>Get in touch</h2>
          <p className="lede">For work, freelance projects or just to talk shop.</p>
          <p style={{ marginTop: 20 }}><a href={`mailto:${profile.email}`}>{profile.email}</a></p>
        </div>
        <form onSubmit={submit} noValidate>
          <label htmlFor="c-name">Name<input id="c-name" name="name" autoComplete="name" /></label>
          <label htmlFor="c-email">Email<input id="c-email" name="email" type="email" autoComplete="email" /></label>
          <label htmlFor="c-subject">Subject<input id="c-subject" name="subject" /></label>
          <label htmlFor="c-message">Message<textarea id="c-message" name="message" /></label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <button className="btn primary" id="c-send" type="submit">Open in my mail app</button>
            <span className={`note${error ? ' err' : ''}`} role="status">{error || 'Your mail app opens with the message ready to send.'}</span>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Contact;
