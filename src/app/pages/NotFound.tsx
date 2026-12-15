import { Link } from 'react-router';
import { TerminalSection } from '../components/TerminalSection';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('404 Not Found');

  return (
    <TerminalSection title="Error.log" command="cat /var/log/route_not_found.log" headingLevel="h1">
      <p className="mb-2">ERROR 404: ROUTE_NOT_FOUND</p>
      <p className="mb-4 text-sm text-[#00ff00]/90">
        The requested path does not exist on this system. It may have been moved, renamed, or never deployed.
      </p>
      <Link
        to="/home"
        className="font-terminal inline-block border border-[#00ff00]/50 px-4 py-2 text-lg text-[#00ff00]/90 transition-colors hover:bg-[#00ff00]/10"
      >
        [~] RETURN HOME
      </Link>
    </TerminalSection>
  );
}
