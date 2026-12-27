export interface ParserPreset {
  id: string;
  label: string;
  pattern: string;
}

// A made-up log for the demo. Addresses, domains and key material use reserved example values.
export const PARSER_LINES: readonly string[] = [
  'Oct 10 13:55:36 web-01 sshd[4821]: Failed password for invalid user admin from 203.0.113.45 port 44012 ssh2',
  '203.0.113.45 - - [10/Oct/2026:13:55:37 +0000] "POST /admin/login HTTP/1.1" 404 153 "https://example.com/admin" "curl/8.4.0"',
  'Oct 10 13:55:38 web-01 sshd[4821]: Failed password for root from 203.0.113.45 port 44014 ssh2',
  'Oct 10 13:55:39 web-01 sshd[4821]: Received disconnect from 203.0.113.45 port 44014:11: Bye Bye [preauth]',
  '198.51.100.27 - - [10/Oct/2026:13:55:41 +0000] "GET /login HTTP/1.1" 200 4820 "https://example.com/" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/118.0"',
  'Oct 10 13:55:44 web-01 sshd[4827]: Accepted publickey for deploy from 192.0.2.14 port 51422 ssh2: ED25519 SHA256:3xAMPLEONLYnotARealKeyMaterial',
  '192.0.2.14 - - [10/Oct/2026:13:55:44 +0000] "GET /deploy/status HTTP/1.1" 200 128 "https://example.com/deploy" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"',
  'Oct 10 13:55:47 web-01 sshd[4827]: Failed password for backup from 198.51.100.83 port 39110 ssh2',
  '203.0.113.45 - - [10/Oct/2026:13:55:49 +0000] "GET /wp-admin/setup-config.php HTTP/1.1" 403 162 "-" "curl/8.4.0"',
  'Oct 10 13:55:52 web-01 sshd[4831]: Failed password for invalid user oracle from 198.51.100.27 port 51230 ssh2',
  'Oct 10 13:55:54 web-01 sshd[4831]: Connection closed by authenticating user oracle 198.51.100.27 port 51230 [preauth]',
  '192.0.2.14 - - [10/Oct/2026:13:55:57 +0000] "GET /api/v2/reports?fields=id,name&sort=desc HTTP/1.1" 502 157 "https://example.com/reports" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"',
  'Oct 10 13:56:02 web-01 sshd[4835]: Accepted password for ops from 203.0.113.90 port 60112 ssh2',
  '203.0.113.90 - - [10/Oct/2026:13:56:03 +0000] "GET /admin HTTP/1.1" 301 169 "https://example.com/" "Mozilla/5.0 (X11; Linux x86_64) Firefox/119.0"',
  'Oct 10 13:56:07 web-01 sshd[4835]: Failed password for ops from 203.0.113.90 port 60144 ssh2',
  '198.51.100.63 - - [10/Oct/2026:13:56:09 +0000] "GET /search?q=logs&page=2 HTTP/1.1" 500 0 "https://example.com/" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/118.0"',
];

export const PRESETS: readonly ParserPreset[] = [
  {
    id: 'failed-logins',
    label: 'Failed logins',
    pattern: String.raw`sshd\[\d+\]: Failed password for (?:invalid user )?(?<user>\S+) from (?<ip>\d+(?:\.\d+){3}) port (?<port>\d+)`,
  },
  {
    id: 'ssh-events',
    label: 'All SSH events',
    pattern: String.raw`sshd\[\d+\]: (?<event>Accepted|Failed) (?<method>\w+) for (?:invalid user )?(?<user>\S+) from (?<ip>\d+(?:\.\d+){3}) port (?<port>\d+)`,
  },
  {
    id: 'web-errors',
    label: 'Web requests with 4xx or 5xx',
    pattern: String.raw`^(?<ip>\d+(?:\.\d+){3}) - - \[[^\]]+\] "(?<method>[A-Z]+) (?<path>\S+) HTTP/[^"]+" (?<status>[45]\d{2}) (?<bytes>\d+)`,
  },
];
