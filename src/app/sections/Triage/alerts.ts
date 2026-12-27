// Simulated shift data. Every name, host and address is a reserved example:
// example.com / example.net (RFC 2606), 192.0.2.0/24, 198.51.100.0/24 and
// 203.0.113.0/24 (RFC 5737), AS64496 and AS64497 (RFC 5398), and RFC 1918
// addresses (10.10.0.0/16) for the fictional internal network.

const ALERT_IDS = [
  'travel-login',
  'ssh-bruteforce',
  'fim-patch',
  'forwarding-rule',
  'internal-scan',
] as const;

export type AlertId = (typeof ALERT_IDS)[number];

export const VERDICT_ORDER = ['false-positive', 'verify', 'escalate'] as const;
export type Verdict = (typeof VERDICT_ORDER)[number];

export const VERDICT_LABEL: Record<Verdict, string> = {
  'false-positive': 'Close as false positive',
  verify: 'Verify with user',
  escalate: 'Escalate',
};

/** How a call reads in the middle of a sentence, as in "I would verify with the user first." */
export const VERDICT_PHRASE: Record<Verdict, string> = {
  'false-positive': 'close it as a false positive',
  verify: 'verify with the user first',
  escalate: 'escalate it',
};

export type AlertSource = 'Google Workspace' | 'Wazuh';
export type Severity = 'Low' | 'Medium' | 'High';
export type Outcome = 'benign' | 'malicious';

export interface LogLine {
  text: string;
  /** True only for lines that are evidence of the compromise itself. Marked once a verdict is committed. */
  malicious?: boolean;
}

export interface ContextCheck {
  id: string;
  /** Button label, phrased as the action the visitor takes. */
  label: string;
  fact: string;
}

export interface AlternativeCall {
  /** True when the call is also defensible, even though it is not the one Asmit would make. */
  reasonable: boolean;
  note: string;
}

export interface Technique {
  /** ATT&CK technique id when the activity actually matches one. Null for benign alerts. */
  id: string | null;
  name: string | null;
  /** What maps to the technique, or for benign alerts what the detection rule was looking for. */
  note: string;
}

export interface TicketDraft {
  subject: string;
  summary: string;
  evidence: string;
  action: string;
}

export interface TriageAlert {
  id: AlertId;
  source: AlertSource;
  time: string;
  title: string;
  /** Severity as the source tool reported it, not as a hint to the answer. */
  severity: Severity;
  lines: readonly LogLine[];
  checks: readonly ContextCheck[];
  bestVerdict: Verdict;
  outcome: Outcome;
  reasoning: string;
  technique: Technique;
  nextStep: string;
  /** What Asmit would say about the other two calls. */
  alternatives: Partial<Record<Verdict, AlternativeCall>>;
  /** Only alerts that become a handover ticket carry one. */
  ticket: TicketDraft | null;
}

const alertsById: Record<AlertId, TriageAlert> = {
  'travel-login': {
    id: 'travel-login',
    source: 'Google Workspace',
    time: '02:41',
    title: 'Login from a new country',
    severity: 'Medium',
    lines: [
      {
        text: '2026-10-10 18:22:42  app=login  actor=priya.nair@example.com  ipAddress=198.51.100.77  event=login_success  login_type=google_password  is_suspicious=false',
      },
      {
        text: '2026-10-12 02:41:09  app=login  actor=priya.nair@example.com  ipAddress=203.0.113.18  event=login_challenge  login_challenge_method=google_prompt  status=passed',
      },
      {
        text: '2026-10-12 02:41:10  app=login  actor=priya.nair@example.com  ipAddress=203.0.113.18  event=login_success  login_type=google_password  is_suspicious=true',
      },
      {
        text: '2026-10-12 02:41:10  app=login  actor=priya.nair@example.com  ipAddress=203.0.113.18  geo=Singapore  asn=AS64496',
      },
    ],
    checks: [
      {
        id: 'travel',
        label: 'Check the travel request',
        fact: 'Priya has an approved travel request for Singapore, 11 to 16 October. Her manager approved it on 8 October.',
      },
      {
        id: 'device',
        label: 'Check the device history',
        fact: 'The sign-in came from her usual managed laptop, device 9c2a41f0 (Chrome on Windows), the same device as her previous 30 sign-ins.',
      },
      {
        id: 'signin',
        label: 'Check the sign-in details',
        fact: 'One Google prompt went to her enrolled phone and was approved. There were no failed sign-ins before or after it.',
      },
    ],
    bestVerdict: 'verify',
    outcome: 'benign',
    reasoning:
      'I would verify with Priya before I close it. The login came from a new country, but it passed her Google prompt, came from her usual managed laptop, and her approved travel request puts her in Singapore this week. One message to confirm she is travelling is enough to put this down as benign.',
    technique: {
      id: null,
      name: null,
      note: 'The rule was watching for T1078 Valid Accounts: a valid account signing in from a country or address it had not used before.',
    },
    nextStep:
      'Contact Priya by phone or chat, not by email in case the account is compromised, to confirm she is in Singapore and signed in. When she confirms, close the alert as benign and link the travel request.',
    alternatives: {
      'false-positive': {
        reasonable: true,
        note: 'Closing it as a false positive is defensible once the travel request and device line up. I would still send Priya a quick message first: confirming a new-country sign-in takes a minute and keeps the record clear.',
      },
      escalate: {
        reasonable: false,
        note: 'The travel request, her usual laptop and a passed Google prompt all fit Priya travelling. Escalating would hand a normal sign-in to incident response as if the account were compromised.',
      },
    },
    ticket: null,
  },

  'ssh-bruteforce': {
    id: 'ssh-bruteforce',
    source: 'Wazuh',
    time: '03:15',
    title: 'SSH failures end in a login',
    severity: 'High',
    lines: [
      {
        text: 'Oct 12 03:14:22 web-01 sshd[24817]: Failed password for invalid user admin from 203.0.113.45 port 51422 ssh2',
      },
      {
        text: 'Oct 12 03:14:25 web-01 sshd[24831]: Failed password for root from 203.0.113.45 port 51440 ssh2',
      },
      {
        text: 'Oct 12 03:15:02 web-01 sshd[24916]: Failed password for deploy from 203.0.113.45 port 51602 ssh2',
      },
      {
        text: 'Oct 12 03:15:46 web-01 sshd[25101]: Failed password for deploy from 203.0.113.45 port 51888 ssh2',
      },
      {
        text: 'Oct 12 03:15:47 web-01 sshd[25103]: Accepted password for deploy from 203.0.113.45 port 51890 ssh2',
        malicious: true,
      },
      {
        text: 'Oct 12 03:15:47 web-01 sshd[25103]: pam_unix(sshd:session): session opened for user deploy(uid=1002) by (uid=0)',
        malicious: true,
      },
    ],
    checks: [
      {
        id: 'log',
        label: 'Check the full sshd log for this address',
        fact: 'Between 03:14:22 and 03:15:46 there were 38 failed passwords from 203.0.113.45: 21 for admin, 9 for root and 8 for deploy. The successful login was the next attempt.',
      },
      {
        id: 'history',
        label: 'Check the address history',
        fact: '203.0.113.45 appears nowhere in earlier sshd logs for web-01 or any other host. It is not an office, VPN or cloud egress address.',
      },
      {
        id: 'account',
        label: 'Check the deploy account',
        fact: 'deploy is a shared local account (uid 1002) used for deployments. It has an interactive shell and sudo rights, and password login is still enabled for it.',
      },
      {
        id: 'calendar',
        label: 'Check the deployment calendar',
        fact: 'No release or deployment was scheduled between 03:00 and 04:00 on 12 October. The last deploy was on 9 October.',
      },
    ],
    bestVerdict: 'escalate',
    outcome: 'malicious',
    reasoning:
      'I would escalate this as a likely compromise. web-01 is internet-facing, and 203.0.113.45 failed 38 SSH logins before logging in to deploy with a password. Failures alone are background noise; a success from the same address moments later is not.',
    technique: {
      id: 'T1110',
      name: 'Brute Force',
      note: 'The failed password attempts against admin, root and deploy are T1110 Brute Force. The successful login to deploy is the use of a valid account, T1078 Valid Accounts.',
    },
    nextStep:
      'Escalate to the incident handler straight away and recommend disabling deploy and ending its sessions on web-01. Preserve the sshd, auth and audit logs, and check what the account did after 03:15:47.',
    alternatives: {
      verify: {
        reasonable: false,
        note: 'Checking with the team is useful, but it cannot be the first step here. The login succeeded from the same address that had just failed dozens of times, so the deploy password should be treated as compromised until it is rotated.',
      },
      'false-positive': {
        reasonable: false,
        note: 'Failed SSH logins are constant background noise, but they normally end in failures. A success from the same address moments later is the part that matters.',
      },
    },
    ticket: {
      subject: 'SSH brute force followed by a successful login on web-01',
      summary:
        '203.0.113.45 made 38 failed SSH password attempts against internet-facing web-01, then logged in to the deploy account at 03:15:47.',
      evidence:
        'Between 03:14:22 and 03:15:46, 38 password attempts from 203.0.113.45 failed for admin, root and deploy, followed by Accepted password for deploy from the same address. deploy is a shared local account with sudo rights, and no deployment was scheduled.',
      action:
        'Disable deploy and revoke its sessions on web-01. Preserve sshd, auth and audit logs for 203.0.113.45 and check what the account did after 03:15:47. Rotate the deploy password and check where else it is used.',
    },
  },

  'fim-patch': {
    id: 'fim-patch',
    source: 'Wazuh',
    time: '03:47',
    title: 'File integrity alert on sshd',
    severity: 'High',
    lines: [
      {
        text: '2026-10-12T03:47:13+05:30  wazuh  rule.groups=syscheck  syscheck.event=modified  syscheck.path="/usr/sbin/sshd"  syscheck.mode=realtime',
      },
      {
        text: '2026-10-12T03:47:13+05:30  wazuh  syscheck.changed_attributes=["md5","sha1","sha256","size"]',
      },
      {
        text: '2026-10-12T03:47:13+05:30  wazuh  syscheck.md5="7c1e9a52d0b4e8f6a3c2d1e0f9b8a7c6"  syscheck.size=1029896  syscheck.uname_after="root"',
      },
      {
        text: '2026-10-12T03:47:13+05:30  wazuh  syscheck.sha1="b31f0c9e5a7d2f4b6c8e1a3d5f7092b4c6d8e0f2"',
      },
      {
        text: '2026-10-12T03:47:13+05:30  wazuh  syscheck.sha256="e4a1c7f3b90d2e6f8a1c3e5b7d9f0a2c4e6b8d1f3a5c7e9b0d2f4a6c8e1b3d5f"',
      },
    ],
    checks: [
      {
        id: 'window',
        label: 'Check the patch schedule',
        fact: 'app-03 is inside an approved maintenance window, 03:30 to 04:30 on 12 October. Change record CHG-0417 covers an openssh-server security update on this host.',
      },
      {
        id: 'dpkg',
        label: 'Check the package log',
        fact: 'dpkg.log on app-03 shows openssh-server upgraded from 1:9.6p1-3ubuntu13.5 to 1:9.6p1-3ubuntu13.6 at 03:47:09, unpacked at 03:47:11 and configured at 03:47:12.',
      },
      {
        id: 'session',
        label: 'Check who was on the host',
        fact: 'No interactive login on app-03 between 03:00 and 04:00. The package was installed by unattended-upgrades running as root, and /usr/sbin/sshd belongs to openssh-server.',
      },
    ],
    bestVerdict: 'false-positive',
    outcome: 'benign',
    reasoning:
      'I would close this as a false positive. The checksum on /usr/sbin/sshd changed at 03:47:12, inside the approved 03:30 to 04:30 maintenance window for app-03, and dpkg records the package manager upgrading openssh-server at the same moment. Before closing I would compare the new checksum with the packaged one, because a log entry alone does not prove the binary is clean. Strictly, this is a benign true positive: the rule worked, the change was authorised.',
    technique: {
      id: null,
      name: null,
      note: 'The FIM rule was watching for an unauthorised change to /usr/sbin/sshd, such as an attacker replacing the binary after gaining root.',
    },
    nextStep:
      'Run dpkg --verify openssh-server to confirm the binary matches the package, then close and link change record CHG-0417 and the dpkg log line.',
    alternatives: {
      verify: {
        reasonable: true,
        note: 'Verify with user is also a reasonable call when a file change is not clearly tied to a patch. Here the patch schedule and dpkg log already answer it, so I would close it as a false positive and attach the change record.',
      },
      escalate: {
        reasonable: false,
        note: 'The change landed inside the approved window and dpkg shows openssh-server wrote the binary. Escalating would ignore the package manager record.',
      },
    },
    ticket: null,
  },

  'forwarding-rule': {
    id: 'forwarding-rule',
    source: 'Google Workspace',
    time: '04:09',
    title: 'External forwarding rule added',
    severity: 'Medium',
    lines: [
      {
        text: '2026-10-12 04:07:11  app=login  actor=meera.krishnan@example.com  ipAddress=198.51.100.24  event=login_challenge  login_challenge_method=google_prompt  status=passed',
      },
      {
        text: '2026-10-12 04:07:12  app=login  actor=meera.krishnan@example.com  ipAddress=198.51.100.24  event=login_success  login_type=google_password  is_suspicious=true',
      },
      {
        text: '2026-10-12 04:07:12  app=login  actor=meera.krishnan@example.com  ipAddress=198.51.100.24  geo=Frankfurt, DE  asn=AS64497  browser=Firefox  platform=Linux',
      },
      {
        text: '2026-10-12 04:09:31  app=login  actor=meera.krishnan@example.com  ipAddress=198.51.100.24  event=email_forwarding_out_of_domain  email_forwarding_destination_address=archive.meera@example.net  enabled=true',
        malicious: true,
      },
    ],
    checks: [
      {
        id: 'history',
        label: 'Check the sign-in history',
        fact: 'Meera has no travel request open. Her previous 10 sign-ins came from the Pune office and her home connection, and 198.51.100.24 has never been used for her account.',
      },
      {
        id: 'device',
        label: 'Check the sign-in device',
        fact: 'Firefox on Linux, first seen for this account. Her usual device is Chrome on a managed Windows laptop.',
      },
      {
        id: 'rule',
        label: 'Check the forwarding rule',
        fact: 'The rule was added 2 minutes after the Frankfurt sign-in and is enabled. It forwards all incoming mail and keeps a copy, so the mailbox looks normal to Meera.',
      },
      {
        id: 'address',
        label: 'Check the destination address',
        fact: 'archive.meera@example.net is not on file as a personal or partner address, and it has never appeared in mail logs for the domain before.',
      },
    ],
    bestVerdict: 'escalate',
    outcome: 'malicious',
    reasoning:
      'I would escalate this as a likely mailbox compromise. A forwarding rule to an external address was enabled two minutes after a sign-in from an address and device Meera has never used. Rules like this let an attacker keep receiving her mail after the password is changed, so it needs to come off now.',
    technique: {
      id: 'T1114.003',
      name: 'Email Forwarding Rule',
      note: 'Adding an external forwarding rule to keep receiving mail is T1114.003 Email Forwarding Rule. The Frankfurt sign-in that came first is the use of a valid account, T1078 Valid Accounts.',
    },
    nextStep:
      "Escalate to the Workspace admin to remove the forwarding address and check for other mailbox rules. Reset Meera's password, revoke her sessions and review what was sent to archive.meera@example.net.",
    alternatives: {
      verify: {
        reasonable: false,
        note: 'I would not stop at verifying. The rule was created two minutes after a sign-in from an unfamiliar network and sends mail to an external address, so it should be escalated for removal straight away.',
      },
      'false-positive': {
        reasonable: false,
        note: 'People do set up forwarding, but rarely from a new country, on a new device, two minutes after signing in. That pattern points to a taken-over mailbox rather than a user preference.',
      },
    },
    ticket: null,
  },

  'internal-scan': {
    id: 'internal-scan',
    source: 'Wazuh',
    time: '04:50',
    title: 'Scan-like traffic from inside',
    severity: 'Medium',
    lines: [
      {
        text: 'Oct 12 04:50:11 web-02 sshd[19022]: Connection closed by authenticating user root 10.10.30.15 port 40012 [preauth]',
      },
      {
        text: 'Oct 12 04:50:12 web-02 sshd[19027]: Connection closed by authenticating user bin 10.10.30.15 port 40016 [preauth]',
      },
      {
        text: 'Oct 12 04:50:13 web-02 kernel: [UFW BLOCK] IN=eth0 OUT= SRC=10.10.30.15 DST=10.10.20.12 PROTO=TCP SPT=51234 DPT=3306 WINDOW=1024 SYN',
      },
      {
        text: 'Oct 12 04:50:14 web-02 sshd[19031]: Connection closed by authenticating user admin 10.10.30.15 port 40022 [preauth]',
      },
      {
        text: 'Oct 12 04:50:15 web-02 kernel: [UFW BLOCK] IN=eth0 OUT= SRC=10.10.30.15 DST=10.10.20.12 PROTO=TCP SPT=51240 DPT=6379 WINDOW=1024 SYN',
      },
      {
        text: 'Oct 12 04:50:16 web-02 kernel: [UFW BLOCK] IN=eth0 OUT= SRC=10.10.30.15 DST=10.10.20.12 PROTO=TCP SPT=51246 DPT=9200 WINDOW=1024 SYN',
      },
    ],
    checks: [
      {
        id: 'asset',
        label: 'Check the asset register',
        fact: "10.10.30.15 is scan-01.example.com, the security team's vulnerability scanner. It is the only address authorised to scan the server subnet 10.10.20.0/24.",
      },
      {
        id: 'schedule',
        label: 'Check the scan schedule',
        fact: 'The weekly scan runs every Monday from 04:30 to 06:00. The scanner job log shows run 2026-W42 started at 04:30 and targeted 10.10.20.0/24.',
      },
      {
        id: 'result',
        label: 'Check what the services did',
        fact: 'sshd closed the pre-auth connections when the scan tried invalid users. The firewall blocked the MySQL, Redis and Elasticsearch probes, and no service accepted a login.',
      },
    ],
    bestVerdict: 'false-positive',
    outcome: 'benign',
    reasoning:
      'I would close this as a false positive. The connections came from 10.10.30.15, the address registered to the authorised vulnerability scanner, during its scheduled Monday scan. Closed pre-auth SSH connections and blocked probes to database ports are what a scan looks like from the target side. Strictly, this is a benign true positive: the rule was right about the scan, and the scan was authorised.',
    technique: {
      id: null,
      name: null,
      note: 'The Wazuh rules were watching for scanning and repeated pre-auth SSH failures, traffic that looks the same whether it comes from an attacker or a vulnerability scanner.',
    },
    nextStep:
      'Close as a false positive and note the asset record and scan run. No host action needed.',
    alternatives: {
      verify: {
        reasonable: true,
        note: 'Confirming with the security team is also reasonable if the scan schedule is in doubt. The asset register and the scanner job log already identify the source, so I would close it as a false positive.',
      },
      escalate: {
        reasonable: false,
        note: 'The source is the registered scanner, inside its scheduled run, and nothing accepted a login. Escalating would treat routine scanning as an intrusion.',
      },
    },
    ticket: null,
  },
};

export const ALERTS: readonly TriageAlert[] = ALERT_IDS.map((id) => alertsById[id]);

export const ALERT_BY_ID: Record<AlertId, TriageAlert> = alertsById;

export const ALERT_IDS_IN_ORDER: readonly AlertId[] = ALERT_IDS;

/** The alert that carries the handover ticket. */
export const TICKET_ALERT: TriageAlert = ALERTS.find((alert) => alert.ticket !== null) ?? ALERTS[0];

export function buildTicketText(alert: TriageAlert): string {
  const { ticket, technique } = alert;
  if (!ticket) return '';
  const techniqueLine =
    technique.id && technique.name ? `${technique.id} ${technique.name}. ${technique.note}` : technique.note;
  return [
    `Escalation ticket: ${ticket.subject}`,
    '',
    `Summary: ${ticket.summary}`,
    '',
    `Evidence: ${ticket.evidence}`,
    '',
    `Technique: ${techniqueLine}`,
    '',
    `Recommended action: ${ticket.action}`,
  ].join('\n');
}
