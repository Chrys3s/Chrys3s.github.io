import { Outlet } from 'react-router';
import { TerminalHeader } from './TerminalHeader';
import { MatrixRain } from './MatrixRain';
import { Navigation } from './Navigation';

export function RootLayout() {
  return (
    <div className="min-h-screen bg-black text-[#00ff00] p-4 md:p-8 relative overflow-hidden">
      <MatrixRain />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:border focus:border-[#00ff00] focus:bg-black focus:px-4 focus:py-2 focus:text-[#00ff00]"
      >
        Skip to content
      </a>

      <div className="max-w-5xl mx-auto relative z-10">
        <TerminalHeader />
        <Navigation />

        <main id="main" tabIndex={-1} className="min-h-[50vh] focus:outline-none">
          <Outlet />
        </main>

        <footer className="mt-12 pt-6 border-t border-[#00ff00]/30 text-center text-sm text-[#00ff00]/90">
          <div className="mb-2">
            <span className="animate-pulse" aria-hidden="true">█</span> SYSTEM STATUS: OPERATIONAL
          </div>
          <div className="mb-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
            <a href="mailto:asmitsharma674@gmail.com" className="hover:text-[#00ff00] hover:underline">
              EMAIL
            </a>
            <span aria-hidden="true" className="text-[#00ff00]/70">|</span>
            <a
              href="https://github.com/Chrys3s"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline"
            >
              GITHUB
            </a>
            <span aria-hidden="true" className="text-[#00ff00]/70">|</span>
            <a
              href="https://www.linkedin.com/in/asmit-sharma-a499b91ba/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline"
            >
              LINKEDIN
            </a>
          </div>
          <div className="text-xs">
            © 2026 Asmit Sharma | All systems secured | Unauthorized access will be logged and prosecuted
          </div>
          <div className="mt-2 text-xs">
            "In God we trust, all others we monitor" - NSA
          </div>
        </footer>
      </div>

      <div
        className="fixed inset-0 pointer-events-none z-20 bg-gradient-to-b from-transparent via-[#00ff00]/5 to-transparent opacity-30"
        aria-hidden="true"
        style={{
          animation: 'scan 8s linear infinite'
        }}
      />
    </div>
  );
}
