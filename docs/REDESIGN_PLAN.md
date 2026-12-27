# Redesign plan: Signal from noise

## The idea

Asmit's published paper is about turning unstructured logs into structured data. His job is
finding the one alert that matters among the many that do not. The whole site is that act:
the visitor arrives in raw noise, and the page resolves into signal as they interact with it.

It is deliberately NOT a green terminal, a Matrix rain, a neon SIEM dashboard, a glass-card
grid or a 3D globe. Those are the standard look for security portfolios.

## Page order (single page, `/`)

| # | id | Section | What the visitor does |
|---|----|---------|-----------------------|
| 1 | `top` | Hero | A field of raw log lines. The pointer is a lens: lines inside it snap into parsed fields. |
| 2 | `triage` | Take a shift | Triage five simulated alerts, commit a verdict, compare reasoning. |
| 3 | `parser` | The paper, running | Edit a regex against raw logs and watch rows fall into a table. Export CSV. |
| 4 | `projects` | Projects | Two working demos (steganography, key exchange) and four written entries. |
| 5 | `about` | Experience | Work, education, publication, certifications. |
| 6 | `skills` | Skills | Tools grouped by the job they do. No percentages. |
| 7 | `contact` | Contact | The visitor's own session as a log, plus email, LinkedIn, GitHub, resume. |

`/about`, `/skills`, `/projects`, `/contact`, `/home` stay valid and scroll to their section.

## Visual system

Tokens live in `src/styles/base.css`. Use the variables, never raw hex values.

- **Day** (default): cool mineral grey ground, navy ink. **Night**: `data-tone="night"` on a
  section flips the same variables. Only Triage is night.
- `--signal` (vermilion) means "this is the thing that matters". Use it for the found signal,
  the primary action and focus. Never as decoration. If everything is orange, nothing is.
- **Anybody** (`--font-display`): variable width, 50 to 150. Width carries meaning:
  condensed is noise, expanded is signal. Headings only.
- **Instrument Sans** (`--font-body`): everything people read.
- **Martian Mono** (`--font-data`): actual log, code and data values only. Not labels, not
  buttons, not headings.
- Square corners. Hairline rules (`--line`). No shadows, glows, gradients or blur.
- Do not put a small label above headings, number the sections, or wrap everything in cards.

## Motion

- One orchestrated moment: the hero resolving. Elsewhere motion only answers an action.
- No fade-up-on-scroll for sections. Content is visible without JavaScript-driven reveals.
- `usePrefersReducedMotion()` must produce a complete, static, equally usable version.
- Canvas: cap DPR at 2, pause when offscreen or tab hidden, clean up on unmount.

## Honesty rules

- Facts come from `src/app/content.ts` only. Do not invent metrics, employers, clients, dates,
  outcomes, repositories or quotes. No skill percentages.
- Every simulated alert is labelled as simulated and uses reserved values: `example.com`,
  `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`.
- Demos are described as small illustrations of the idea, not as the original project.
- The phone number is never printed on the site.
- Nothing leaves the browser: no network calls, analytics or storage.

## Copy

Plain, first person where Asmit is speaking, short sentences, sentence case. Buttons say what
happens. No hacker role-play ("access granted", "initialising"), no em dashes, no slogans.

## Quality floor

- Works at 360px, 768px and 1440px with no horizontal page scroll. Touch targets 44px.
- Everything works by keyboard, with visible focus. Pointer effects have a non-pointer path.
- Text contrast at least 4.5:1. State is never shown by colour alone.
- One `h1` (hero). Each section starts with an `h2`; `h3` below that.

## Architecture

- `src/app/content.ts`: all facts. Read only for section authors.
- `src/app/session.ts`: `logEvent(kind, detail)` and `useSession()`. In-memory visitor log.
- `src/app/sections/<Name>/`: each section owns its folder and a CSS module.
- `src/app/Site.tsx`: composition and route-to-section scrolling.

## Work split

| Package | Owner | Files |
|---|---|---|
| A. Hero, header, command palette | Muse Ember 1.1, medium | `sections/Hero/`, `sections/Chrome/` |
| B. Triage shift | DeepSeek V4.1 Flash 1214, high | `sections/Triage/` |
| C. Parser and project demos | DeepSeek V4.1 Flash 1214, high | `sections/Parser/`, `sections/Projects/` |
| D. Experience, skills, contact, 404, metadata | Muse Ember 1.1, medium | `sections/About/`, `sections/Skills/`, `sections/Contact/`, `pages/NotFound*`, `index.html`, `public/favicon.svg`, `scripts/generate-routes.mjs` |

Integration, visual review and release stay with the lead.
