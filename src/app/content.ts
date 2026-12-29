export const profile = {
  name: 'Asmit Sharma',
  role: 'SOC Analyst',
  location: 'Ajmer, Rajasthan, India',
  openTo: ['Bangalore', 'Pune', 'NCR', 'Mumbai'],
  email: 'asmitsharma674@gmail.com',
  github: 'https://github.com/Chrys3s',
  linkedin: 'https://www.linkedin.com/in/asmit-sharma-a499b91ba/',
  summary:
    'I monitor security events, triage alerts and investigate the ones that do not add up, working with Elastic Security and Wazuh. I have an M.Sc. in Cyber Security, and I also test web applications and networks.',
};

export const experience = [
  {
    title: 'SOC Analyst Intern',
    org: 'CyberXchange',
    place: 'Work from home',
    period: 'Jun 2026 to present',
    brief: 'Monitoring, triage and ticketing in Elastic Security, Wazuh and Google Workspace.',
    points: [
      'Monitor and report security events.',
      'Triage alerts across Google Workspace and Wazuh indices.',
      'Work with Elastic Security (SIEM) and Wazuh (XDR).',
      'Verify alerts with users and create tickets for triaged alerts.',
      'Troubleshoot issues and support patch management.',
    ],
  },
  {
    title: 'Intern',
    org: 'Pheme Software',
    place: 'Work from home',
    period: 'Jun 2021 to Aug 2021',
    brief: 'Authentication, IAM and REST APIs in Flask.',
    points: [
      'Implemented user authentication and IAM.',
      'Created REST APIs in Flask.',
      'Contributed to a ReactJS frontend, focusing on secure development and access control.',
    ],
  },
];

export const education = [
  {
    title: 'M.Sc. in Cyber Security',
    org: 'Newcastle University',
    place: 'Newcastle upon Tyne, UK',
    period: 'Sep 2022 to Sep 2023',
  },
  {
    title: 'B.Tech., Cyber Security and Forensics, with Honors',
    org: 'University of Petroleum and Energy Studies',
    place: 'Dehradun',
    period: 'Aug 2018 to May 2022',
  },
];

export const publication = {
  title:
    'A systematic approach for analysing log files using string matching and regular expressions',
  publisher: 'Springer',
  series: 'Lecture Notes on Data Engineering and Communications Technologies',
  event: 'International Conference on Cyber Security and Digital Forensics 2021 (ICCSDF 2021)',
  focus:
    'Systematic log file analysis, preprocessing and structuring for security monitoring and incident investigation.',
};

export const certifications = [
  { name: 'IBM Cybersecurity Analyst Professional Certificate', issuer: 'IBM', inProgress: false },
  { name: 'SOC Analyst Learning Path', issuer: 'LetsDefend', inProgress: false },
  { name: 'AWS Fundamentals Specialization', issuer: 'Amazon Web Services', inProgress: false },
  { name: 'Python for Everybody', issuer: 'Coursera', inProgress: false },
  { name: 'The Bits and Bytes of Computer Networking', issuer: 'Google', inProgress: false },
  { name: 'Google Cloud: Cloud Security Engineer', issuer: 'Google Cloud', inProgress: true },
];

export const projects = [
  {
    id: 'm-stego',
    name: 'M-Stego',
    period: 'Apr 2023 to Aug 2023',
    summary:
      'Implemented and compared video steganography algorithms with custom encryption, then tested how well each one resisted detection.',
    tech: ['Python', 'Cryptography', 'Steganography', 'Security testing'],
    brief: 'Hiding messages in video, then trying to detect them.',
    field: 'test',
    demo: 'm-stego',
  },
  {
    id: 'bluevault',
    name: 'BlueVault',
    period: 'Jan 2023 to Mar 2023',
    summary:
      'An end-to-end encrypted Bluetooth chat application. It uses Diffie-Hellman key exchange, and the Double Ratchet algorithm for confidentiality and forward secrecy.',
    tech: ['Bluetooth', 'Diffie-Hellman', 'Double Ratchet'],
    brief: 'End-to-end encrypted chat over Bluetooth.',
    field: 'network',
    demo: 'bluevault',
  },
  {
    id: 'log-analysis',
    name: 'Log analysis tool',
    period: 'Aug 2020 to Dec 2020',
    summary:
      'A terminal tool that parses and manages logs with regular expressions and pattern matching, converting unstructured logs to CSV for further security analytics.',
    tech: ['Python', 'Regular expressions', 'CSV'],
    brief: 'Raw logs in, CSV out.',
    field: 'watch',
    demo: 'parser',
  },
  {
    id: 'kalam',
    name: 'Kalam',
    period: 'Aug 2021 to Dec 2021',
    summary:
      'A full-stack interactive platform for learning web development, with authentication, authorization and secure data handling.',
    tech: ['ReactJS', 'Python', 'Flask'],
    brief: 'A platform for learning web development.',
    field: 'build',
    demo: null,
  },
  {
    id: 'philomath',
    name: 'Philomath',
    period: 'Jan 2022 to Apr 2022',
    summary:
      'A Streamlit interface for comparing time-series prediction models built with dense and recurrent neural networks.',
    tech: ['Python', 'TensorFlow', 'Streamlit'],
    brief: 'Neural networks compared on time-series data.',
    field: 'build',
    demo: null,
  },
  {
    id: 'stego-crypto',
    name: 'Steganography with custom encryption',
    period: 'Jan 2021 to May 2021',
    summary:
      'A terminal application that secures information by combining steganography with a custom-designed encryption algorithm.',
    tech: ['Python', 'Steganography', 'Encryption'],
    brief: 'Information hidden behind a cipher I designed.',
    field: 'build',
    demo: null,
  },
] as const;

export const skillGroups = [
  {
    job: 'Watch and triage',
    field: 'watch',
    tools: ['Elastic Security', 'Wazuh', 'Google Workspace'],
    practices: [
      'Security monitoring',
      'Alert triage',
      'SIEM',
      'XDR',
      'Log analysis',
      'Incident investigation',
      'Patch management',
    ],
  },
  {
    job: 'Test and break',
    field: 'test',
    tools: ['Kali Linux', 'Burp Suite', 'OWASP ZAP', 'Metasploit', 'Sqlmap', 'Nessus'],
    practices: [
      'Penetration testing',
      'Vulnerability assessment',
      'Web application security',
      'OWASP Top 10',
    ],
  },
  {
    job: 'Read the network',
    field: 'network',
    tools: ['Wireshark', 'Nmap', 'Netcat'],
    practices: ['Network security'],
  },
  {
    job: 'Build and automate',
    field: 'build',
    tools: ['Python', 'JavaScript', 'Linux', 'Windows'],
    practices: ['Secure coding', 'Application security'],
  },
] as const;

export const interests = ['Blue teaming', 'Red teaming', 'Cloud security', 'Digital forensics'];
