# VINALENS Design System (`DESIGN.md`)

> Synthesized from **Taste Skill 2.5** (anti-slop editorial discipline, 92%-neutral interface, 3-layer purposeful motion) and **Awesome DESIGN.md** (*Pinterest* photography-first warm-paper masonry + *Airbnb* human-scale hospitality cards & pill search).

## 1. Visual Philosophy
- **Photography Leads, Chrome Steps Back**: 92% of the interface stays on warm rice-paper neutrals (`#fbfaf7` light / `#10120f` dark) and warm charcoal ink (`#181916`, never harsh `#000000`). Color comes from Vietnam's heritage photography and SME stories.
- **Two Signature Brand Accents**:
  - **Heritage Moss (`#233318` deep / `#4e6b38` action)**: Anchors navigation rail, primary actions, focus rings, and verified SME badges.
  - **Golden Harvest (`#fbe454`)**: Reserved strictly for high-contrast highlights on deep moss surfaces and 3D heritage beacons.
- **Anti-Slop Rules**: No violet/neon gradients, no decorative glowing blobs, no scroll-jacking, no text-in-a-box-in-a-box clutter. Every card uses a crisp `1px` hairline (`rgba(24, 25, 22, 0.08)`) so bright sky photographs never bleed into the canvas.

## 2. Color Tokens
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| Canvas (`--vl-canvas`) | `#fbfaf7` | `#10120f` | Page background (warm rice paper / forest obsidian) |
| Elevated Surface (`--vl-surface`) | `#ffffff` | `#171a16` | Cards, header search pill, modals, B2B tiers |
| Soft Surface (`--vl-surface-soft`) | `#f3f2ec` | `#20241e` | Inactive pills, filter chips, input fills |
| Primary Ink (`--vl-ink`) | `#181916` | `#f4f4ef` | Headlines, card titles, primary labels (>= 12:1) |
| Muted Ink (`--vl-muted`) | `#5e6057` | `#a3a69c` | Province meta, captions, secondary labels (>= 4.8:1) |
| Hairline (`--vl-line`) | `rgba(24,25,22,0.08)` | `rgba(255,255,255,0.09)` | Card borders, header/footer dividers, inner image rings |
| Brand Deep (`--vl-brand-deep`) | `#233318` | `#1a2612` | Left navigation rail, B2B hero & editorial bands |
| Brand Action (`--vl-action`) | `#4e6b38` | `#6d9152` | Primary buttons, focus rings, SME links |
| Harvest Accent (`--vl-accent`) | `#fbe454` | `#fbe454` | Contrast CTA on deep moss bands & 3D heritage pins |

## 3. Typography
- **UI & Body (`--font-sans`)**: `'Be Vietnam Pro'`, full Vietnamese diacritic clarity (`400, 500, 600, 700, 800`), tight display tracking (`-0.02em` on `h1/h2`, `-0.01em` on card titles).
- **Editorial Accent (`--font-editorial`)**: `'Playfair Display'`, used sparingly in italic/semibold for cultural storytelling sub-phrases.

## 4. Motion & Micro-Interactions (Taste Skill 2.5)
- **Curves**: `--m-ease: cubic-bezier(0.2, 0.8, 0.2, 1)` (UI hover/step), `--m-ease-enter: cubic-bezier(0.22, 1, 0.36, 1)` (hero & page entrance).
- **Linked Card (`.vl-card-lift`)**: Lifts `-2px` in `180ms` (`120ms` out) with soft ambient shadow `0 14px 32px -12px rgba(24, 25, 22, 0.14)`.
- **Linked Photograph (`.vl-photo-zoom`)**: Scales `1.028` inside `overflow: hidden` frame over `600ms` (`400ms` out).
- **Button & Arrow (`.vl-btn`, `.vl-arrow`)**: `150ms` hover step (`-1px`), `90ms` tactile press (`scale(0.985)`), arrow glides `+3px` right.
