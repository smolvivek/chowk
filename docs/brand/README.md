# Mentat Research brand

![The logo in use](brand-in-use.png)

Everything in this folder is drawn by `python scripts/brand.py` from one definition, so the mark, the
wordmarks and every icon stay identical. Do not redraw them by hand. This guide follows the process in the
[Professional Logo Design Guide](https://mcpmarket.com/tools/skills/professional-logo-design-guide): brief,
research, concept, black-and-white test, colour and type, context testing, delivery.

## 1. Brief

| | |
|---|---|
| **Brand** | Mentat Research (short form: Mentat) |
| **What it is** | A free, open-source tool that rehearses how audiences in 34 Indian states and union territories might react to a campaign |
| **Personality** | Clear, calm, exact, a little playful |
| **Audience** | Brand, agency and communications teams in India |
| **Must work on** | Browser tab, app icon, README and website header, social preview, avatars, print |
| **Avoid** | Maps and flags, crowds of dots (the website already uses those), gradients, mascots, anything that looks like a forecast or a score |

## 2. Research

The products it sits next to are Artificial Societies, Electric Twin and Aaru (simulated audiences) and
Brandwatch, Talkwalker and Pulsar (social listening). The aim was a mark that is a letter, not a generic
orb or network graphic, so it can be recognised on its own.

## 3. Concept

The logo is a plain wordmark and a separate icon, the way a text logo like Sony's works with its own mark.

- **Wordmark:** "mentat research" in Sora Regular, one weight, no drawing. The only touch is the right half of the
  m in the accent colour.
- **Icon:** the same m, in Sora SemiBold, white with its right half in mint, on a teal tile. It is the favicon,
  app icon and avatar. It is a letter from the typeface, not a drawn symbol, so the icon and the wordmark
  always match.

Earlier directions that were tried and dropped: a crowd of dots (it copied the website), a ram with a bell,
a flock of birds, a capital M with a mint V, an equalizer of bars, and two arches that overlap (it read as "rn" at
small sizes).

## 4. The tests

Paul Rand's seven questions, scored by the author. Passing needs at most one miss.

| Question | Result |
|---|---|
| Distinctive | Pass. The m with a coloured right half, on a teal tile, is the one thing to recognise; the rest is plain type |
| Visible | Pass. High contrast, one idea |
| Adaptable | Pass. Works at 16 px and on a large wall, in colour, black or white |
| Memorable | Pass. One shape, described in one sentence |
| Universal | Pass. A letter, with no cultural reading to get wrong |
| Timeless | Probably. Geometric and unfashionable, but only time will say |
| Simple | Pass. Two strokes |

Other checks: reads at 16 px; works in black and white (`mentat-black.svg`, `mentat-white.svg`,
`mentat-icon-mono.svg`); readable on light and dark; holds in a circle crop; no unintended shapes.

## 5. Files

| File | Use |
|---|---|
| `mentat-research.svg` / `.png` | Full logo on light backgrounds |
| `mentat-research-dark.svg` / `.png` | Full logo on dark backgrounds |
| `mentat.svg`, `mentat-dark.svg` | Short logo, for narrow spaces |
| `mentat-black.svg`, `mentat-white.svg` and the `-research` pairs | One-colour versions, for print and engraving |
| `mentat-icon.svg` / `.png` | Rounded tile, for app icons and favicons |
| `mentat-icon-mono.svg` | The tile in black and white |
| `mentat-avatar.png` | Circle crop, 800 px, for profile pictures |
| `social-preview.png` | 1280 x 640, the GitHub social preview |
| `brand-in-use.png` | The logo on light, dark, black, a business card, a browser tab and an avatar |

## 6. Colour

| Name | Hex | RGB | Use |
|---|---|---|---|
| Teal | `#2b6767` | 43, 103, 103 | The icon tile, the right half of the m on light backgrounds, links |
| Mint | `#a8e6df` | 168, 230, 223 | The right half of the m on dark backgrounds and in the icon |
| Ink | `#0f2227` | 15, 34, 39 | The name and the left half of the m on light backgrounds; dark backgrounds |
| Slate | `#6b7c80` | 107, 124, 128 | "research" on light backgrounds |
| Mist | `#9fb4bb` | 159, 180, 187 | "research" on dark backgrounds |

Contrast: white on teal 6.5:1, mint on teal 4.7:1, ink on white 16.4:1, mint on ink 11.8:1, mist on ink 7.6:1.
Slate on white is 4.4:1, so use it only for large lettering such as the logo, not for body text.
No CMYK or Pantone values are defined; match by eye from the hex values if you print.

## 7. Type

The wordmark is set in **Sora Regular**, lower case, for both words ("mentat" in ink, "research" in slate).
Only the right half of the m takes the accent colour; the icon m is SemiBold for small sizes. Sora is under the SIL Open Font Licence (`scripts/fonts/SORA-OFL.txt`). The website uses Roboto for text
and Libre Baskerville for key figures; those are separate from the logo.

## 8. Rules

- Leave clear space around the logo equal to the height of its x-height (the "e").
- Smallest sizes: full logo 120 px wide, short logo 60 px wide, icon 16 px.
- Write **Mentat Research** the first time and **Mentat** after that.
- Do not stretch, tilt, outline or recolour it, add shadows or gradients, or put it on a busy picture.
- On dark backgrounds use the dark version. Never put the light version on teal or ink.
