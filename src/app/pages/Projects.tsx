import { TerminalSection } from '../components/TerminalSection';
import { ProjectCard } from '../components/ProjectCard';
import { usePageTitle } from '../hooks/usePageTitle';

export default function Projects() {
  usePageTitle('Projects');

  return (
    <div className="space-y-6">
      <TerminalSection title="Projects.log" command="ls -la ./projects/" headingLevel="h1">
        <ProjectCard
          title="M-STEGO"
          period="Apr 2023 - Aug 2023"
          description="Implemented and compared video steganography algorithms with custom encryption, focusing on secure data hiding. Used Python, cryptography, file handling, and security testing techniques to evaluate robustness against detection."
          tech={['Python', 'Cryptography', 'Video Steganography', 'Security Testing']}
          status="completed"
        />
        <ProjectCard
          title="BLUEVAULT - BLUETOOTH SECURE CHAT"
          period="Jan 2023 - Mar 2023"
          description="Built an end-to-end encrypted Bluetooth chat application using Diffie-Hellman key exchange for authentication and the Double Ratchet algorithm for message confidentiality and forward secrecy, focusing on secure communication protocol design."
          tech={['Bluetooth', 'E2E Encryption', 'Diffie-Hellman', 'Double Ratchet']}
          status="completed"
        />
        <ProjectCard
          title="PHILOMATH"
          period="Jan 2022 - Apr 2022"
          description="Developed a Streamlit-based web UI to compare time-series prediction models using TensorFlow dense and recurrent neural networks, focusing on data preprocessing, visualization, and model performance analysis."
          tech={['Python', 'TensorFlow', 'Streamlit', 'Neural Networks', 'Time Series']}
          status="completed"
        />
        <ProjectCard
          title="KALAM - WEB DEV LEARNING PLATFORM"
          period="Aug 2021 - Dec 2021"
          description="Built a full-stack interactive web development learning platform using ReactJS (frontend) and Python/Flask APIs, implementing authentication, authorization, and secure data handling best practices."
          tech={['ReactJS', 'Flask', 'Full-Stack', 'Education']}
          status="completed"
        />
        <ProjectCard
          title="STEGANOGRAPHY WITH CUSTOM ENCRYPTION"
          period="Jan 2021 - May 2021"
          description="Terminal UI application using Python for securing information through the hybrid implementation of steganography and encryption using a custom-designed encryption algorithm."
          tech={['Python', 'Steganography', 'Custom Encryption', 'CLI']}
          status="completed"
        />
        <ProjectCard
          title="LOG ANALYSIS TOOL"
          period="Aug 2020 - Dec 2020"
          description="Developed a terminal UI tool for log parsing, management, and analysis using regular expressions and pattern matching, converting unstructured logs into structured formats (CSV) for security analytics and SIEM-like workflows. Published in Springer's Lecture Notes series."
          tech={['Python', 'RegEx', 'Pattern Matching', 'Security Analytics']}
          status="completed"
        />
      </TerminalSection>
    </div>
  );
}
