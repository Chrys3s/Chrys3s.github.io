import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { usePageTitle } from './hooks/usePageTitle';
import { logEvent } from './session';
import { About } from './sections/About/About';
import { Chrome } from './sections/Chrome/Chrome';
import { Contact } from './sections/Contact/Contact';
import { Hero } from './sections/Hero/Hero';
import { Parser } from './sections/Parser/Parser';
import { Projects } from './sections/Projects/Projects';
import { Skills } from './sections/Skills/Skills';
import { Triage } from './sections/Triage/Triage';

const sectionNames: Record<string, string> = {
  top: 'the opening screen',
  triage: 'the triage shift',
  parser: 'the log parser',
  projects: 'projects',
  about: 'experience',
  skills: 'skills',
  contact: 'contact',
};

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
    if (!target) return;
    const scroll = () => document.getElementById(target)?.scrollIntoView();
    scroll();
    // Web fonts change section heights, so correct the position once they have loaded.
    let active = true;
    document.fonts?.ready.then(() => active && scroll());
    return () => {
      active = false;
    };
  }, [route, hash]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) logEvent('section.view', `Viewed ${sectionNames[entry.target.id] ?? entry.target.id}`);
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    document.querySelectorAll('main > section[id]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Chrome />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Triage />
        <Parser />
        <Projects />
        <About />
        <Skills />
        <Contact />
      </main>
    </>
  );
}
