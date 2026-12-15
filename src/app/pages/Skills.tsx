import { TerminalSection } from '../components/TerminalSection';
import { SkillBar } from '../components/SkillBar';
import { usePageTitle } from '../hooks/usePageTitle';

export default function Skills() {
  usePageTitle('Skills');

  return (
    <div className="space-y-6">
      <TerminalSection title="Skills.dat" command="./scan_capabilities.sh" headingLevel="h1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-sm mb-3 text-[#00ff00]/85">// SECURITY DOMAINS</div>
            <SkillBar skill="Blue Teaming (SOC)" level={88} />
            <SkillBar skill="Red Teaming (VAPT)" level={85} />
            <SkillBar skill="Cloud Security" level={82} />
            <SkillBar skill="Digital Forensics" level={80} />
          </div>
          <div>
            <div className="text-sm mb-3 text-[#00ff00]/85">// PROGRAMMING & PLATFORMS</div>
            <SkillBar skill="Python" level={90} />
            <SkillBar skill="JavaScript" level={75} />
            <SkillBar skill="Linux" level={82} />
            <SkillBar skill="Windows" level={80} />
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm mb-3 text-[#00ff00]/85">// SECURITY SKILLS</div>
          <div className="flex flex-wrap gap-2">
            {['Security Monitoring', 'Alert Triage', 'Incident Investigation',
              'Patch Management', 'SIEM', 'XDR', 'Log Analysis', 'Application Security',
              'Web Application Security', 'Network Security', 'Penetration Testing',
              'Vulnerability Assessment', 'OWASP Top 10', 'Secure Coding'].map((skill) => (
              <span key={skill} className="border border-[#00ff00]/50 px-3 py-1 text-sm">
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm mb-3 text-[#00ff00]/85">// SECURITY TOOLS</div>
          <div className="flex flex-wrap gap-2">
            {['Elastic Security', 'Wazuh', 'Google Workspace (GWS)', 'Kali Linux',
              'Burp Suite', 'Nmap', 'Metasploit', 'OWASP ZAP', 'Wireshark',
              'Sqlmap', 'Netcat', 'Nessus'].map((tool) => (
              <span key={tool} className="border border-[#00ff00]/50 px-3 py-1 text-sm">
                {tool}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm mb-3 text-[#00ff00]/85">// DEVELOPMENT & OTHER TOOLS</div>
          <div className="flex flex-wrap gap-2">
            {['Python', 'JavaScript', 'ReactJS', 'Flask', 'TensorFlow', 'Streamlit'].map((tool) => (
              <span key={tool} className="border border-[#00ff00]/50 px-3 py-1 text-sm">
                {tool}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm mb-3 text-[#00ff00]/85">// AREAS OF INTEREST</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="border-l-2 border-[#00ff00]/50 pl-3">Blue Teaming (SOC Analyst)</div>
            <div className="border-l-2 border-[#00ff00]/50 pl-3">Red Teaming (VAPT | Web & Network Security)</div>
            <div className="border-l-2 border-[#00ff00]/50 pl-3">Cloud Security</div>
            <div className="border-l-2 border-[#00ff00]/50 pl-3">Digital Forensics</div>
          </div>
        </div>
      </TerminalSection>
    </div>
  );
}
