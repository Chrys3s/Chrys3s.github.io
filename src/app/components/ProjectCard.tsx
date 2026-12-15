interface ProjectCardProps {
  title: string;
  description: string;
  tech: string[];
  status: 'completed' | 'in-progress' | 'classified';
  period?: string;
}

export function ProjectCard({ title, description, tech, status, period }: ProjectCardProps) {
  const statusColors = {
    completed: 'text-[#00ff00]',
    'in-progress': 'text-yellow-400',
    classified: 'text-red-500'
  };

  const statusLabels = {
    completed: 'COMPLETE',
    'in-progress': 'IN PROGRESS',
    classified: 'CLASSIFIED'
  };

  return (
    <div className="border border-[#00ff00]/40 bg-black/30 p-4 mb-4 hover:border-[#00ff00] transition-colors">
      <div className="flex justify-between items-start mb-2">
        <h2 className="text-xl md:text-2xl text-[#00ff00] font-terminal font-normal">[{title}]</h2>
        <span className={`text-xs ${statusColors[status]}`}>
          {statusLabels[status]}
        </span>
      </div>
      {period && (
        <div className="text-xs text-[#00ff00]/85 mb-2">{period}</div>
      )}
      <p className="text-sm text-[#00ff00]/90 mb-3">{description}</p>
      <div className="flex flex-wrap gap-2">
        {tech.map((t, i) => (
          <span key={i} className="text-xs border border-[#00ff00]/50 px-2 py-1 text-[#00ff00]/90">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
