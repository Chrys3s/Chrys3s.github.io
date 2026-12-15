import { TypewriterText } from '../components/TypewriterText';
import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';

export default function Home() {
  usePageTitle('Home');

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-6">
        <h1 className="text-4xl md:text-6xl mb-4 font-terminal font-normal">
          <TypewriterText text="ASMIT SHARMA" delay={50} />
        </h1>

        <p className="text-xl md:text-2xl text-[#00ff00]/90">
          {'>'} SOC ANALYST | CYBER SECURITY
        </p>

        <div className="mt-8 text-sm text-[#00ff00]/90">
          <div className="mb-2">System booted successfully...</div>
          <div className="mb-2">All security protocols active</div>
          <div className="mb-2">Connection encrypted: AES-256</div>
          <div className="animate-pulse">Ready for access_</div>
        </div>

        <div className="mt-12 space-y-3">
          <div className="text-sm text-[#00ff00]/85">// QUICK ACCESS MENU</div>
          <div className="grid grid-cols-2 gap-4">
            <Link
              to="/about"
              className="font-terminal text-base md:text-lg border border-[#00ff00]/50 px-3 md:px-6 py-3 text-center hover:bg-[#00ff00]/10 transition-colors"
            >
              [1] ABOUT.EXE
            </Link>
            <Link
              to="/skills"
              className="font-terminal text-base md:text-lg border border-[#00ff00]/50 px-3 md:px-6 py-3 text-center hover:bg-[#00ff00]/10 transition-colors"
            >
              [2] SKILLS.DAT
            </Link>
            <Link
              to="/projects"
              className="font-terminal text-base md:text-lg border border-[#00ff00]/50 px-3 md:px-6 py-3 text-center hover:bg-[#00ff00]/10 transition-colors"
            >
              [3] PROJECTS.LOG
            </Link>
            <Link
              to="/contact"
              className="font-terminal text-base md:text-lg border border-[#00ff00]/50 px-3 md:px-6 py-3 text-center hover:bg-[#00ff00]/10 transition-colors"
            >
              [4] CONTACT.PGP
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
