import { ReactNode } from 'react';

interface TerminalSectionProps {
  title: string;
  command: string;
  children: ReactNode;
  headingLevel?: 'h1' | 'h2';
}

export function TerminalSection({ title, command, children, headingLevel = 'h2' }: TerminalSectionProps) {
  const Heading = headingLevel;

  return (
    <section className="mb-8">
      <div className="text-[#00ff00] mb-2 text-sm">
        <span className="text-[#00ff00]/90">root@asmit:~$</span> {command}
      </div>
      <div className="border border-[#00ff00]/30 bg-black/50 p-4 rounded">
        <Heading className="text-[#00ff00] mb-3 flex items-center gap-2 text-xl md:text-2xl font-normal">
          <span className="text-lg" aria-hidden="true">{'>'}</span>
          <span className="uppercase tracking-wider font-terminal">{title}</span>
        </Heading>
        <div className="pl-4 text-[#00ff00]/90">
          {children}
        </div>
      </div>
    </section>
  );
}
