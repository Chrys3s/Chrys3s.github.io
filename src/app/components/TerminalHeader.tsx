import { useState, useEffect } from 'react';

export function TerminalHeader() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="border-b border-[#00ff00] pb-2 mb-6">
      <div className="flex flex-wrap justify-between items-center gap-2 text-[#00ff00]">
        <div className="flex items-center gap-2">
          <span className="animate-pulse" aria-hidden="true">█</span>
          <span className="font-terminal text-lg">CYBER_SEC_TERMINAL v2.0</span>
        </div>
        <div className="text-sm">
          <time dateTime={currentTime.toISOString()}>
            {currentTime.toLocaleTimeString()} | {currentTime.toLocaleDateString()}
          </time>
        </div>
      </div>
      <div className="text-xs mt-1 text-[#00ff00]/85 flex flex-wrap items-center gap-x-2">
        <span>User: root@asmit</span>
        <span className="text-[#00ff00]/80" aria-hidden="true">|</span>
        <span>Status: ONLINE</span>
        <span className="text-[#00ff00]/80" aria-hidden="true">|</span>
        <span>Location: Ajmer, Rajasthan, India</span>
      </div>
    </header>
  );
}
