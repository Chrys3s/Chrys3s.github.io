import { TerminalSection } from '../components/TerminalSection';
import { usePageTitle } from '../hooks/usePageTitle';
import resumePdf from '../../imports/Asmit_Resume.pdf';

export default function Contact() {
  usePageTitle('Contact');

  return (
    <div className="space-y-6">
      <TerminalSection title="Contact.pgp" command="echo $CONTACT_INFO" headingLevel="h1">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-[#00ff00]/80 w-32">Name:</span>
            <span>Asmit Sharma</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#00ff00]/80 w-32">Location:</span>
            <span>Ajmer, Rajasthan, India</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#00ff00]/80 w-32">Email:</span>
            <a href="mailto:asmitsharma674@gmail.com" className="hover:text-[#00ff00] hover:underline">
              asmitsharma674@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#00ff00]/80 w-32">GitHub:</span>
            <a
              href="https://github.com/Chrys3s"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline"
            >
              github.com/Chrys3s
            </a>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#00ff00]/80 w-32">LinkedIn:</span>
            <a
              href="https://www.linkedin.com/in/asmit-sharma-a499b91ba/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline break-all"
            >
              linkedin.com/in/asmit-sharma-a499b91ba
            </a>
          </div>

        </div>

        <div className="mt-6 p-4 border border-[#00ff00]/30 bg-black/50">
          <div className="text-xs text-[#00ff00]/85 mb-2">
            # ABOUT ME
          </div>
          <div className="text-sm">
            SOC Analyst Intern and M.Sc. Cyber Security graduate focused on security
            operations, alert triage, and threat detection, with hands-on VAPT, cloud
            security, and digital forensics experience. Available for SOC Analyst roles
            in Bangalore, Pune, NCR, or Mumbai.
          </div>
        </div>

        <div className="mt-6 p-4 border border-[#00ff00]/30 bg-black/50">
          <div className="text-xs text-[#00ff00]/85 mb-2 flex justify-between items-center">
            <span># RESUME.pdf</span>
            <a href={resumePdf} target="_blank" rel="noopener noreferrer" className="text-[#00ff00]/80 hover:text-[#00ff00] hover:underline flex items-center gap-1 transition-colors">
              [Download]
            </a>
          </div>
          <div className="mt-4 h-[600px] border border-[#00ff00]/20 bg-white/5 rounded overflow-hidden">
            <iframe 
              src={`${resumePdf}#zoom=100`}
              className="w-full h-full"
              title="Resume PDF"
            />
          </div>
        </div>


      </TerminalSection>
    </div>
  );
}
