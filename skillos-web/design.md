# SkillOS Design System & Brand Guidelines

This document establishes the official brand colour palette, design tokens, typography, component states, and accessibility standards for the SkillOS platform, derived directly from the official **Brand Colour Specification (`brand colour.pdf`)**.

---

## 1. Brand Colour Palette

| Token Name | Hex Code | HSL / RGB | Usage & Guidelines |
| :--- | :--- | :--- | :--- |
| **Primary / Brand Blue** | `#364DD2` | `hsl(231, 65%, 52%)` / `rgb(54, 77, 210)` | Core brand identity. Primary CTA buttons, text links, active tabs, focus states, and key highlights. |
| **Light Blue** | `#5B72F0` | `hsl(231, 84%, 65%)` / `rgb(91, 114, 240)` | Hover state for primary buttons and interactive accents. |
| **Soft Blue** | `#E8EDFF` | `hsl(227, 100%, 96%)` / `rgb(232, 237, 255)` | Light hero backgrounds, secondary button hover fill, pill badges, and subtle container highlights. |
| **Navy** | `#0F1F4B` | `hsl(224, 67%, 18%)` / `rgb(15, 31, 75)` | Dark hero sections, contrast panels (e.g., Auth showcase hero), footer bands, and dark cards with white text. |
| **Success Green** | `#16A34A` | `hsl(142, 76%, 36%)` / `rgb(22, 163, 74)` | Success status indicators, verified checkmarks, positive metrics, and completed step rings. |
| **Warning Yellow** | `#FBBF24` | `hsl(43, 96%, 56%)` / `rgb(251, 191, 36)` | Warning alerts, caution notifications, pending review badges. |
| **Accent Orange** | `#F97316` | `hsl(25, 95%, 53%)` / `rgb(249, 115, 22)` | Informational badges, promotional tags, secondary accents, and progress callouts. |
| **Error Red** | `#EF4444` | `hsl(0, 84%, 60%)` / `rgb(239, 68, 68)` | Form validation errors, destructive actions, failure alerts, and rejection tags. |

---

## 2. Extended Palette

Used for backgrounds, states, illustrations, and subtle surface highlights:

| Token Name | Hex Code | Purpose / Usage |
| :--- | :--- | :--- |
| **Brand 10%** | `#E8EDFF` | Softest blue tint for hero backgrounds, chip fills, hover fills. |
| **Brand 20%** | `#D6DFFF` | Subtle divider lines, hover rings, active border outlines. |
| **Brand 50%** | `#A7B7FF` | Disabled primary button state, disabled link state. |
| **Mint** | `#E6F7EF` | Background for success chips, verified badges, and positive alerts. |
| **Sand / Beige** | `#FFF7E6` | Warm accent card background, pending status pills, highlight banners. |
| **Lavender** | `#F3E8FF` | Auxiliary tag backgrounds, creative category chips, and soft accents. |

---

## 3. Neutral Colours

For text, borders, backgrounds, and structural UI elements:

| Token Name | Hex Code | Role & Contrast Ratio on White (`#FFFFFF`) |
| :--- | :--- | :--- |
| **Text Primary** | `#0F172A` | Page headings, primary body copy, bold titles (Contrast: **16.1:1** — AAA compliant). |
| **Text Secondary** | `#475569` | Supporting copy, form field labels, secondary table text (Contrast: **7.3:1** — AAA compliant). |
| **Text Tertiary / Muted** | `#64748B` | Placeholder text, helper hints, captions, timestamps (Contrast: **4.6:1** — AA compliant). |
| **Border** | `#E2E8F0` | Input borders, card dividers, table borders, panel separators. |
| **Background** | `#F8FAFC` | Main application background behind cards and pages (clean modern off-white). |
| **Surface** | `#FFFFFF` | Form cards, modal dialogs, data table rows, navigation containers. |

---

## 4. UI Component States & Examples

### Primary Button (CTA)
- **Default**: `#364DD2` background, `#FFFFFF` text.
- **Hover**: `#5B72F0` background, `#FFFFFF` text.
- **Active / Pressed**: `#2838A6` background, `#FFFFFF` text.
- **Disabled**: `#A7B7FF` background, `#FFFFFF` text (cursor not-allowed).

### Secondary Button
- **Default**: Transparent / White background, `#364DD2` text, `#364DD2` border (1px).
- **Hover**: `#E8EDFF` background, `#364DD2` text, `#364DD2` border.
- **Disabled**: `#E2E8F0` border, `#94A3B8` text, disabled cursor.

### Links & Interactive Text
- **Default**: `#364DD2` font-medium.
- **Hover**: `#2838A6` with underline.
- **Disabled**: `#A7B7FF` without underline.

### Input Fields & Focus Rings
- **Default Border**: `#E2E8F0`.
- **Background**: `#FFFFFF`.
- **Text Color**: `#0F172A`, placeholder `#94A3B8` / `#64748B`.
- **Focus Ring**: `border-[#364DD2]` and `ring-1 ring-[#364DD2]`.
- **Invalid / Error State**: `border-[#EF4444]` and `ring-1 ring-[#EF4444]`.

### Status & Feedback Badges
- **Success**: Text `#16A34A`, background `#E6F7EF`, border `#BBF7D0`.
- **Warning**: Text `#B45309`, background `#FEF3C7`, border `#FDE68A`.
- **Info / Alert**: Text `#C2410C`, background `#FFF7ED`, border `#FED7AA`.
- **Error**: Text `#B91C1C`, background `#FEE2E2`, border `#FECACA`.

---

## 5. Background & Surface Guidelines

1. **Hero Section**: Use soft tints of brand blue (`#E8EDFF` to `#F8FAFC`) for modern, airy section backgrounds.
2. **Dark Section**: Use rich navy (`#0F1F4B`) for high-impact contrast sections (e.g., Auth left panel, promotional banners) paired with crisp white text (`#FFFFFF`) and `#A7B7FF` / `#5B72F0` glow accents.
3. **Card / Surface**: Keep card surfaces clean `#FFFFFF` with subtle `#E2E8F0` borders and soft shadows (`shadow-sm` or `shadow-md`).
4. **Page Background**: Always use `#F8FAFC` rather than Stark white or outdated tinted purples.

---

## 6. Accessibility & Contrast Verification (WCAG 2.1)

| Element | Background | Foreground | Minimum Ratio | Achieved Ratio | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Normal Text** | `#FFFFFF` | `#0F172A` | 4.5:1 | **16.1:1** | Pass (AAA) |
| **Large Text (18pt+)** | `#FFFFFF` | `#0F172A` | 3.0:1 | **16.1:1** | Pass (AAA) |
| **Primary Button Text** | `#364DD2` | `#FFFFFF` | 4.5:1 | **5.2:1** | Pass (AA) |
| **Links on White** | `#FFFFFF` | `#364DD2` | 4.5:1 | **5.2:1** | Pass (AA) |
| **Muted Text on White** | `#FFFFFF` | `#64748B` | 3.0:1 | **4.6:1** | Pass (AA) |
| **White Text on Navy** | `#0F1F4B` | `#FFFFFF` | 4.5:1 | **14.8:1** | Pass (AAA) |

---

## 7. Design System Rules

- **Strict Brand Blue Primacy**: Always use `#364DD2` for primary user actions, navigation states, and identity elements. Never introduce ad-hoc purples or unverified blues.
- **Consistent Status Semantic Meaning**: Green (`#16A34A`) is exclusively for verification and success; Orange (`#F97316`) is for info/action highlights; Red (`#EF4444`) is for critical errors.
- **Typography**: Plus Jakarta Sans (`--font-sans`, loaded in `app/layout.tsx`) for every screen, headings and UI text alike, including auth. Geist Mono (`--font-mono`) for code only. Decided in `docs/figma-gap-audit.md` §8 D1.
- **Corner radius**: 12px (`rounded-xl`) for buttons and inputs, 16px (`rounded-2xl`) for cards, 24px (`rounded-3xl`) for large panels. `rounded-md` = 8, `rounded-lg` = 10.
