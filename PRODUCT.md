# Product

## Register

brand

## Users

German-speaking Squad (the mil-sim game) players looking for a serious community. They are experienced PC gamers, mostly 20-35, who want coordinated tactical gameplay over casual pub servers. They visit the homepage to decide whether DSG is worth joining — so the site must communicate credibility, competence, and community strength instantly.

## Product Purpose

Homepage for DSG (Deutsche Squad Gemeinschaft), Germany's largest German-language Squad gaming community. Founded 2017, 125+ members. The site recruits new members and showcases the community's identity: disciplined, coordinated, serious about the game. Success = a visitor joins via Discord.

## Brand Personality

Tactical. Precise. Brotherhood.

The tone is confident and direct — like a well-run military unit that doesn't need to shout. Not aggressive, not esports-flashy. Earned credibility through consistency since 2017.

## Visual Reference

**Primary: Apple (apple.com product pages, Apple Events, apple.com/mac)**

The single clearest reference for the design register this site targets. What to take from Apple:

- **Surface hierarchy without shadows.** Apple separates layers through subtle background lightness shifts, not drop shadows or glows. Cards elevate 2–3 OKLCH lightness steps above the page — nothing more.
- **Hairline borders.** `1px` at low opacity (`oklch(... / 0.08–0.12)`), not heavy dividers. Lines that say "separated" without saying "divided."
- **Generous internal whitespace.** Padding inside cards and sections is always larger than you think it needs to be. The empty space is doing work.
- **Gold used exactly once per attention unit.** Apple uses its accent color (blue, green) to mark one thing on the page: the primary action. Gold (#FFC40B) on this site is that signal. When it appears three times in a row, it stops meaning anything.
- **Typography does the lifting.** A strong Barlow Condensed Black heading at the right scale communicates authority before the user reads a word. Apple's San Francisco headlines work the same way: size and weight carry the brand, not decoration.
- **Interactive states are precise, not dramatic.** Hover: border opacity lifts, background shifts one step. Not glows, not scale transforms on text. The cursor changes; the element acknowledges. That's enough.
- **Smooth accordion / reveal via `grid-template-rows`.** Apple.com product accordions use CSS grid row transitions for pixel-perfect expand/collapse. Not `max-height` hacks.

## Anti-references

- Generic esports sites (neon, flashy, loud, confetti animations, energy drink aesthetic)
- Discord-clone dark mode (discord purple, chat bubbles, emoji-heavy)
- Over-designed "gamer aesthetic" (skulls, lightning bolts, aggressive gradients)
- Cream/warm-neutral "modern agency" pages
- SaaS landing pages with feature grids and hero metrics
- Apple imitation without restraint (blur cards on every surface, gradient text, SF Pro on a non-Apple product)

## Design Principles

1. **Cinematic restraint** — Let the game's imagery do the talking. Typography and whitespace frame the photo; they don't compete with it. Background images carry mood; overlays dial them back just enough for text to land.
2. **Apple-level precision** — Every element earns its place. If removing it doesn't break comprehension, remove it. Borders are hairlines. Spacing is generous. Color is a signal, not decoration.
3. **Typography as authority** — Large, confident Barlow Condensed Black headlines. The type hierarchy alone should communicate that DSG is serious. Scale ratio between heading steps ≥ 1.25. No flat scales.
4. **Dark and deliberate** — Deep `oklch(8.3% 0.006 152)` base. Surface cards at `oklch(11–14% 0.005–0.007 152)`. Gold `oklch(82.6% 0.179 82)` used sparingly: date badges, section rules, the one CTA that matters. When gold appears everywhere, it appears nowhere.
5. **Scroll as storytelling** — The page is a single cinematic experience. Sections reveal as the user descends. Each reveal uses `cubic-bezier(0.16, 1, 0.3, 1)` (expo ease-out). No bounce, no elastic.
6. **Interaction clarity** — Accordions use `grid-template-rows: 0fr → 1fr` transitions. Hover states shift color and opacity only; no layout changes. The `Teilnehmen →` link on event cards stops propagation cleanly so click-to-expand and click-to-navigate coexist without conflict.

## Color Tokens

```
--color-bg-base:       oklch(8.3%  0.006 152)   /* page background */
--color-bg-card:       oklch(11.2% 0.005 152)   /* resting card surface */
--color-bg-card-open:  oklch(13.8% 0.007 152)   /* expanded / active card */
--color-bg-card-hover: oklch(15.1% 0.006 152)   /* hovered card */
--color-accent:        oklch(82.6% 0.179 82)    /* gold #FFC40B */
--color-accent-dim:    oklch(72.1% 0.161 82)    /* secondary gold use */
--color-text-primary:  oklch(94.4% 0.006 74)    /* headings, primary text */
--color-text-muted:    oklch(50%   0.009 67)    /* metadata, labels */
--color-text-dim:      oklch(43%   0.007 67)    /* least prominent text */
--color-border:        oklch(94.4% 0.006 74 / 0.08)  /* hairline separator */
--color-border-active: oklch(82.6% 0.179 82 / 0.22)  /* gold border on open state */
```

## Accessibility & Inclusion

- WCAG AA minimum. Body text ≥4.5:1 contrast. Large text ≥3:1.
- Reduced motion: all scroll-driven animations have a `prefers-reduced-motion` fallback (instant reveal, no transition).
- German-language content throughout.
- Interactive cards use `role="button"` + `tabIndex={0}` + `onKeyDown` (Enter/Space) for keyboard access.
