import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { ThreatMap } from './components/ThreatMap';
import { usePageTitle } from './hooks/usePageTitle';
import { About } from './sections/About/About';
import { Chrome } from './sections/Chrome/Chrome';
import { Contact } from './sections/Contact/Contact';
import { Education } from './sections/Education/Education';
import { Hero } from './sections/Hero/Hero';
import { Projects } from './sections/Projects/Projects';
import { Skills } from './sections/Skills/Skills';

const routeTitles: Record<string, string> = {
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  contact: 'Contact',
};

export default function Site() {
  const { pathname, hash } = useLocation();
  const route = pathname.replace(/\//g, '');
  usePageTitle(routeTitles[route]);

  useEffect(() => {
    const target = hash.slice(1) || (route in routeTitles ? route : '');
    if (!target) {
      window.scrollTo(0, 0);
      return;
    }
    const scroll = () => document.getElementById(target)?.scrollIntoView();
    scroll();
    // Web fonts change section heights, so correct the position once they have loaded.
    let active = true;
    document.fonts?.ready.then(() => active && scroll());
    return () => {
      active = false;
    };
  }, [route, hash]);

  return (
    <>
      <ThreatMap />
      <Chrome />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Education />
        <About />
        <Skills />
        <Projects />
        <Contact />
      </main>
    </>
  );
}
