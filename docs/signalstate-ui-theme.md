# TAQADUM UI Theme Reference

This document records the public visual-system characteristics observed on `signalstate.sa` and the transformed TAQADUM implementation. It does not copy Signal State content, branding, source components, private APIs, or media.

## Visual direction

- Editorial/industrial light interface with near-black ink and one bright cyan accent.
- Large, tightly tracked geometric display headings.
- Uppercase utility navigation and compact metadata labels.
- Thin grid borders, mostly square content surfaces, pill-shaped primary actions.
- Minimal elevation; shadows are reserved for the strongest primary action.
- Dark, grid-textured footer and ticker sections.

## Publicly observed source tokens

- Paper: `#f2f2f2`
- Ink: `#0a0a12`
- Dark surface: `#191923`
- Cyan: `#00ace8`
- Green: `#0db24b`
- Red: `#e14645`
- Soft line: `rgba(25, 25, 35, 0.14)`
- Display character: Space Grotesk, weight 700, very tight tracking, line-height near `0.9`
- Body character: Helvetica/Nimbus-style grotesk, 400/700
- Arabic character: IBM Plex Sans Arabic, normal tracking, increased heading line-height
- Navigation: 11–13px, uppercase, `0.08em–0.12em` tracking
- Primary action: near-black pill, 12px bold uppercase, 48px minimum height
- Desktop hero: `clamp(40px, 9vw, 104px)`, line-height `0.9`
- Section heading: `clamp(34px, 7vw, 76px)`, line-height about `0.92`

## TAQADUM implementation

- `app/globals.css` contains centralized color, typography, spacing, motion, card, grid, button, hero, marquee, and responsive rules.
- `app/[locale]/layout.tsx` uses open web fonts:
  - Space Grotesk for Latin display type
  - Archivo as a legally distributable Helvetica/Nimbus-like body face
  - IBM Plex Sans Arabic for Arabic UI and headings
- Existing TAQADUM copy, routes, localization, authentication, GAT/SAAT areas, and subject contracts remain intact.
- RTL disables Latin letter spacing and uses Arabic-appropriate line-height.
- Focus rings, 44px+ mobile targets, reduced-motion behavior, and responsive stacking are retained.

## Implementation constraint

The original Nimbus Sans font file was not copied. TAQADUM uses an open, redistributable substitute for body text while matching the reference weight, scale, tracking, and spacing posture.
