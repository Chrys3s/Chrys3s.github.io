# Adversarial design review

Each item is something a hostile reviewer could point at. Checked at 390, 820, 1280, 1440 and 1900 px wide.

## Fixed

| Where | Finding | Fix |
| --- | --- | --- |
| Hero | The green pulse looked like a health app and said nothing about security. | Replaced with a padlock that clicks shut on load. |
| Hero | The header cut off the top of the lock on wide screens. | Lock made smaller and lowered. It now sits between the header and "Sharma". |
| Hero | On tablets the lock almost touched the "t", which reads as a mistake. | Raised to leave a clear gap. |
| Hero | Letters ran past the page margins. | The name is sized so "Sharma" runs from margin to margin. |
| Background | Large flat black areas felt lifeless. | Added faint network traffic on a dot grid. |
| Background | A dot grid with moving lines was generic, not clearly about security. | Replaced with a SOC attack map. |
| Background | The map's movement was too faint to notice. | Brighter trails with glowing heads, and waves that light the map where they land. |
| Background | The map competed with small text below the hero. | Drops to 20% strength once the hero scrolls away. |
| Background | A graphics reset could leave the map or lock blank. | Both redraw themselves. |
| Locks | Smooth green locks looked plain. | Rebuilt as a turning 3D network of nodes and links. |
| Type | Geist Serif appeared in only two places, so the pairing went unnoticed. | It now sets every section label and statement. |
| Education | The "N" of Newcastle collided with the arch. | Word made smaller. |
| Experience | Uneven spacing between the two jobs. | Both align to the same first line. |
| Skills | The Test mark read as a letter N. | Redrawn as a cross. |
| Projects | The list ran wider than the page. | Columns rebuilt on the page grid. |
| Contact | The email was set at headline size, with empty space around it. | It is now a pill in the same row as the other links. |
| Contact | Without the large email the section had no focal point. | An open lock and one line, "Open to SOC roles.", answer the hero. |
| Menu | The page scrolled behind the open phone menu. | Scrolling is locked while the menu is open. |
| Demos | Every demo was green, which broke the colour code. | Each demo uses the colour of its field. |
| M-Stego | The sample picture had inverted colours. | It keeps its own night palette. |
| BlueVault | "Send a message" lined up with nothing. | Aligned to the right margin. |
| BlueVault | Column rules had different weights. | One weight for column tops. |
| Whole site | Muted grey from the reference was hard to read on panels. | Lightened to `#a3a393`. |
| Browser tab | The icon still showed the old pulse. | Replaced with the padlock. |

## Open: needs a decision from Asmit

1. **Job title.** The hero says "SOC Analyst". The job entry says "SOC Analyst Intern". A recruiter will notice.
2. **Newcastle and the projects.** M-Stego and BlueVault are dated within the M.Sc. If they were Newcastle work, saying so would strengthen the education story.
3. **Company name.** "Pheme Software Pvt. Ltd." is shortened to "Pheme Software". Confirm that is acceptable.

## Open: accepted trade-offs

- **The email address is no longer printed on the page.** The Email button opens the mail app and also copies the address, so it works without a mail app.
- **The background has no pause button.** It stops for visitors who ask their device for reduced motion. Strict accessibility rules also expect a control for motion that runs longer than five seconds.
- **A padlock is a familiar security symbol.** It was chosen because it is understood at once. Building it from a network is what makes it specific to this site.
- **A fourth font appears in the demos.** Geist Mono is used there so log lines and keys line up. The homepage uses Geist Sans, Geist Serif and, for the name only, Geist Pixel.
