# Design rationale

**The idea in one line:** a calm, dark page where colour and shape always mean something, and Newcastle is the first thing you learn after the name.

The baseline is the [GSAP style reference](https://styles.refero.design/style/00537a20-e99e-4ef2-b119-c6f532c44cc9): near-black page, cream type, outlined pills and `{ }` labels.

## Order

| Section | Why it is there |
| --- | --- |
| Hero | Name, role, one action. Nothing else competes. |
| Education | Directly below the hero because the UK degree is central to who Asmit is. |
| Experience | Proof that the study is in use. |
| Skills | Four fields, which also introduce the colour code. |
| Projects | Work sorted by the same four fields. |
| Contact | One line and four links. |

## Colour

Colour is a code, not decoration.

| Colour | Means |
| --- | --- |
| Green | Watch: monitoring and detection, the day job |
| Orange | Test |
| Blue | Network |
| Pink | Build |
| Lilac | Study |
| Cream | Everything to read |

Green also marks the main action and the hero lock, because monitoring is the job Asmit does now. Muted text is `#a3a393`, lighter than the reference, so it stays readable on panels.

## Type

- **Geist Pixel** is only for his name, in the hero and the header. It gives the name the look of a screen and makes it the one thing set that way.
- **Geist Sans** names and informs: companies, skills, projects, buttons and details.
- **Geist Serif** introduces and speaks: section labels, the role, "Newcastle", the degrees, the paper and full-sentence statements. Its largest use is still Newcastle, which keeps the UK degree prominent.
- **Geist Mono** appears only inside the demos, where log lines and keys must line up.
- The name runs from margin to margin. Nothing else comes close to its size.

## Shape

Two families: soft tubes for places and skills, and a node network for the lock.

- The **padlock** says "security" before any text is read. It is built as a network: every corner is a node, every edge a link, with signals moving between them. Its loose outer nodes connect in to the lock. In the hero it arrives open and clicks shut, sending a pulse through the mesh.
- The **Tyne Bridge** is Newcastle's landmark. Its arch echoes the arch of the lock's shackle.
- The **skill marks** are drawn with the same tube: an eye, a cross, a link and a stair.

## Background

The live attack map from a SOC wall, reduced to a faint dotted world. Connections travel towards two places: Newcastle, in the lilac used for study, and Ajmer in India. Each launch and landing sends a wave through the dots of the map. Most arrive. Every third is green, is stopped on the way and gets boxed in.

Starting points are random land, so no country is singled out as an attacker. It runs at full strength behind the hero and drops to a fifth of that once small text begins. The map has no text, sits behind everything, stops for visitors who prefer reduced motion and pauses when the tab is hidden. It is left out of the demos, where people need to concentrate, and out of Contact, where the page comes to rest.

## Words

If a line did not help someone decide whether to get in touch, it was removed. The interactive demos moved to their own pages under `/lab`, so the homepage can be read in about a minute.

## Contact

The page ends where it began. The hero lock clicks shut; the footer lock opens beside "Open to SOC roles." Email, LinkedIn, GitHub and Resume are four matching pills, and Email carries the green edge because it is the action that matters most.
