import { TerminalSection } from '../components/TerminalSection';
import { usePageTitle } from '../hooks/usePageTitle';

export default function About() {
  usePageTitle('About');

  return (
    <div className="space-y-6">
      <TerminalSection title="About.exe" command="cat about.txt" headingLevel="h1">
        <div className="text-xl mb-4">
          {'>'} ASMIT SHARMA - SOC ANALYST
        </div>
        <p className="mb-4 leading-relaxed">
          SOC | VAPT | Web & Network Security | Cloud Security
        </p>
        <p className="mb-4 leading-relaxed text-sm text-[#00ff00]/90">
          SOC Analyst Intern and M.Sc. Cyber Security graduate specializing in security operations,
          security monitoring, alert triage, and threat detection. Experienced with Elastic Security (SIEM),
          Wazuh (XDR), log analysis, GWS monitoring, incident investigation, ticketing, and patch management.
          Skilled in VAPT, web and network security (Burp Suite, Nmap, Wireshark, Nessus), and Python.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-[#00ff00]/80">Location:</span> Ajmer, Rajasthan, India
          </div>
          <div>
            <span className="text-[#00ff00]/80">Email:</span>{' '}
            <a href="mailto:asmitsharma674@gmail.com" className="hover:text-[#00ff00] hover:underline">
              asmitsharma674@gmail.com
            </a>
          </div>
          <div>
            <span className="text-[#00ff00]/80">GitHub:</span>{' '}
            <a
              href="https://github.com/Chrys3s"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline"
            >
              github.com/Chrys3s
            </a>
          </div>
          <div>
            <span className="text-[#00ff00]/80">LinkedIn:</span>{' '}
            <a
              href="https://www.linkedin.com/in/asmit-sharma-a499b91ba/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00ff00] hover:underline break-all"
            >
              linkedin.com/in/asmit-sharma-a499b91ba
            </a>
          </div>
          <div>
            <span className="text-[#00ff00]/80">Specialization:</span> Security Operations & VAPT
          </div>
          <div>
            <span className="text-[#00ff00]/80">Open to:</span> Bangalore, Pune, NCR, Mumbai
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm mb-3 text-[#00ff00]/85">// EDUCATION</div>
          <div className="space-y-3">
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">M.Sc., Newcastle University</div>
              <div className="text-sm text-[#00ff00]/80">Newcastle upon Tyne | Sep 2022 - Sep 2023</div>
              <div className="text-sm text-[#00ff00]/80">Major - Cyber Security</div>
            </div>
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">B. Tech., University of Petroleum and Energy Studies</div>
              <div className="text-sm text-[#00ff00]/80">Dehradun | Aug 2018 - May 2022</div>
              <div className="text-sm text-[#00ff00]/80">Graduated with Honors - Cyber Security & Forensics</div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#00ff00]/30">
          <div className="text-sm mb-3 text-[#00ff00]/85">// WORK EXPERIENCE</div>
          <div className="space-y-3">
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">SOC Analyst Intern - CyberXchange</div>
              <div className="text-sm text-[#00ff00]/80">Work from Home | Jul 2026 - Present</div>
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm text-[#00ff00]/90">
                <li>Monitor and report security events</li>
                <li>Triage alerts across Google Workspace (GWS) and Wazuh indices</li>
                <li>Work with Elastic Security (SIEM) and Wazuh (XDR)</li>
                <li>Perform troubleshooting activities</li>
                <li>Verify alerts with users and create tickets for triaged alerts</li>
                <li>Support patch management</li>
              </ul>
            </div>
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">Intern - Pheme Software Pvt. Ltd.</div>
              <div className="text-sm text-[#00ff00]/80">Work from Home | Jun 2021 - Aug 2021</div>
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm text-[#00ff00]/90">
                <li>Implemented user authentication and IAM</li>
                <li>Created REST APIs using the Flask framework</li>
                <li>Contributed to ReactJS-based frontend with focus on secure web application development and access control</li>
              </ul>
            </div>
          </div>
        </div>
      </TerminalSection>

      <TerminalSection title="Certifications.cert" command="gpg --list-keys">
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]" aria-hidden="true">✓</span>
            <div>
              <div>IBM Cybersecurity Analyst Professional Certificate</div>
              <div className="text-xs text-[#00ff00]/80">IBM</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]" aria-hidden="true">✓</span>
            <div>
              <div>SOC Analyst Learning Path</div>
              <div className="text-xs text-[#00ff00]/80">LetsDefend</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]/80" aria-hidden="true">~</span>
            <div>
              <div>Preparing for Google Cloud Certification: Cloud Security Engineer</div>
              <div className="text-xs text-[#00ff00]/80">Google Cloud | in progress</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]" aria-hidden="true">✓</span>
            <div>
              <div>AWS Fundamentals Specialization</div>
              <div className="text-xs text-[#00ff00]/80">Amazon Web Services</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]" aria-hidden="true">✓</span>
            <div>
              <div>Python for Everybody</div>
              <div className="text-xs text-[#00ff00]/80">Coursera</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-[#00ff00]" aria-hidden="true">✓</span>
            <div>
              <div>The Bits and Bytes of Computer Networking</div>
              <div className="text-xs text-[#00ff00]/80">Google</div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#00ff00]/30">
          <div className="text-sm mb-3 text-[#00ff00]/85">// ACHIEVEMENTS & PUBLICATIONS</div>
          <div className="space-y-3">
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">Springer Publication</div>
              <div className="text-sm text-[#00ff00]/90">
                A systematic approach for analysing log files using string matching and regular expressions
              </div>
            </div>
            <div className="border-l-2 border-[#00ff00]/50 pl-4">
              <div className="text-lg">ICCSDF 2021 Presentation</div>
              <div className="text-sm text-[#00ff00]/90">
                International Conference on Cyber Security and Digital Forensics
              </div>
              <div className="text-xs text-[#00ff00]/80">
                Lecture notes on Data Engineering and Communications Technologies
              </div>
            </div>
          </div>
        </div>
      </TerminalSection>
    </div>
  );
}
