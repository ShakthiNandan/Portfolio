import { Nav, Hero, About, Experience, Projects, Skills, Credentials, Footer } from './components/Sections';
import Showcase from './components/Showcase';
import Contact from './components/Contact';

const App = () => (
  <>
    <Nav />
    <main>
      <Hero />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Credentials />
      <Showcase />
      <Contact />
    </main>
    <Footer />
  </>
);

export default App;
