# Figma ↔ Implementation Gap Audit

- **Figma file:** [Techlearns](https://www.figma.com/design/WtCEOIgu3f0VgVfEkYHfAI/Techlearns?node-id=0-1) — page `final` (`0:1`). The `rough` page (`273:4312`) was not audited.
- **Code:** `skillos-web/src` on branch `chore/figma-ui-gap-audit` (from `main` @ `83b9d39`).
- **Scope:** identify gaps only — spacing, padding, typography, brand colours, radii, shadows, icons, layout. **No code was changed.**
- **Method:** every Figma value below was read from the node (via the Figma plugin API / `get_design_context`), not eyeballed from screenshots. Node ids are given so each gap can be re-checked. Code values are quoted from source with `file:line`.
- **Fix-level tags:** **[TOKEN]** change once in `globals.css` / `layout.tsx`; **[SHARED]** change a shared component (`components/ui/*`, `DataTable`, shells); **[PAGE]** change only that screen.
- Where Figma shows a table and the code renders our `DataTable` (`components/ui/data-table`), the gap is written against `DataTable` (we keep it), not as "rebuild the table".

Severity: 🔴 visibly off-brand or structurally different · 🟠 noticeable (size/colour/spacing drift) · 🟡 polish.

---

## 0. Design-system foundation (affects every portal)

Page-wide census of `final` (2,938 text layers, 6,786 shapes):

| Area | Figma | Code | Gap |
|---|---|---|---|
| Fonts | **Inter** dominates (Regular 961, Bold 511, SemiBold 476, Medium 310). Plus Jakarta Sans ~520 layers (newer screens). **Poppins** on all auth screens. Also stray Geist (92), Source Sans 3 (112), Manrope (24), Helvetica, Nimbus Sans. JetBrains Mono for code. | `app/layout.tsx` loads **Plus Jakarta Sans**, Geist, Geist Mono; `--font-sans` = Plus Jakarta Sans. `design.md §7` says **Poppins**. Auth layout forces **Geist** (`features/auth/components/auth-layout.tsx:28`). | 🔴 **[TOKEN]** Three different "official" fonts (Figma Inter/PJS, design.md Poppins, auth Geist). The split is **per persona** (§6): university-student screens = PJS (matches code), working-professional + admin = Inter, auth = Poppins. No Inter, Poppins or JetBrains Mono is loaded today. `design.md` must be corrected either way. |
| Primary blue | Six near-identical blues used as "primary": `#3546CA` (62 fills), `#364DD2` (40), `#3445CA` (27), `#3346C9`, `#3749E8`, `#2F49E2`, plus indigo `#4F46E5`. Primary CTA gradient `#445EE6 → #364DD2 → #2B3FC2` (14). | `--brand: #364DD2`; `--portal-theme-blue: #2F49E2`; `--studio-accent: #4F46E5`; ad-hoc `#3148D0`, `#435EEA`, `#3148D5`, `#00248F` in auth. | 🟠 **[TOKEN]** Figma itself is inconsistent; code adds four more. Consolidate to `#364DD2` (brand) + one hover; flag `#3546CA/#3445CA` buttons in Figma to design. Add a `--brand-gradient` token for the gradient CTA used in Figma. |
| Text colours | `#0F172A` (230), `#1E1E1E` (180, Figma variable `color/black/100`), `#64748B`, `#475569`, `#94A3B8`, `#202020` (auth). | `--foreground #0F172A`, `--ink-secondary #475569`, `--muted-foreground #64748B`. No `#1E1E1E`. | 🟡 **[TOKEN]** Figma's only colour variables are `color/black/100 #1E1E1E`, `color/black/50 #9A9A9A`, `color/white/100 #F9F9F9` — none exist as tokens in code. |
| Surfaces | `#FFFFFF`, `#F8FAFC`, `#E8EDFF`, `#EEF2FF`, `#EFF6FF`, `#F9FBFF`, `#F6F7F9`, `#F6F9FE` | `--background #F8FAFC`, `--portal-bg #F6F7F9`, `--portal-canvas #F6F9FE`, `--brand-soft #E8EDFF` | ✅ mostly covered; `#EEF2FF`/`#EFF6FF`/`#F9FBFF` have no token. |
| Borders | `#E2E8F0` (232), `#E5E7EB` (65), `#F1F5F9` (61), `#DCDBDD` (auth) | `--border #E2E8F0` | ✅ main border matches; auth uses `#DCDBDD` in Figma vs `slate-200` in code (🟡). |
| Radii | **12px dominates** (561), pill 9999 (328), 16 (210), 8 (201), 10 (111) | `--radius: 0.625rem` (10px) → `rounded-lg`=10, `rounded-xl`=14, `rounded-md`=8 | 🟠 **[TOKEN]** Figma's default card/input/button radius is **12px**; code's `rounded-lg` is 10px and `rounded-xl` 14px — neither equals 12. Setting `--radius: 0.75rem` would make `rounded-lg`=12. |
| Spacing | Auto-layout gaps 16 (278), 8 (260), 10 (191), 4, 6, 14, 12; padding 12 all-round (168), 8/16, 10/14, 16 | Tailwind 4-px scale | ✅ scale-compatible; per-screen drift noted below. |
| Shadows | `0 1 2 #000/5%` (88) — i.e. `shadow-xs`; brand glow `0 10 20 -5 #364DD2/38%` on primary CTAs; card `0 4 18 #5940CC/7%` | shadcn `shadow-sm`/`shadow-none` mostly | 🟡 **[TOKEN]** no token for the brand-glow CTA shadow or the purple-tinted card shadow. |
| Icons | Mixed sets by layer name: Lucide (`house`, `x`, `search`, `circle-check`, `eye`, `arrow-*`), Heroicons (`heroicons:computer-desktop-solid`), Akar (`akar-icons:github-fill`), custom `ic_*`, Font Awesome. | `lucide-react` + `react-icons` (Hi, Fa, Fc) | 🟡 Figma's primary set is **Lucide**; code mixes Heroicons (`HiEye`) where Figma uses `ic_eye`, etc. Standardise on Lucide where Figma does. |
| Brand logo | `Brand Logo` / `Dark Background Brand Logo` / `Light Background Brand Logo` 157×41 (`1334:163/169/172`), favicon 50×50 on `#2A40D2` (`1334:167`) | `components/brand/techlearns-logo.tsx`, `public/brand`, `public/logo` | see §1 — logo sizes differ per screen. |

---
## 1. Auth (shared by all portals)

Figma: `sign in` `1:2`, sign-in card `249:3256`, `Password` (forgot) `1:944`, `create Password` `1:1849`. Code: `/auth` → `features/auth/components/{auth-layout,signin-card,sign-in-form,social-sign-in,auth-hero,forgot-password-card,create-password-card}.tsx`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| A1 | Font | **Poppins** everywhere (title Medium 31/48, inputs Medium 14, labels Regular 12/17) | `font-[family-name:var(--font-geist-sans)]` on `<main>` (`auth-layout.tsx:28`); Poppins not loaded | 🔴 [TOKEN] load Poppins via `next/font`, apply to auth |
| A2 | Page split | 50/50: left form panel 720px `#F4F7FD`, right hero panel 720px full-bleed `#3445CA` | `lg:grid-cols-[45%_55%]`, left `bg-white`, hero inside a padded `rounded-[24px] lg:rounded-[32px]` framed box (`auth-layout.tsx:28,113-121`) | 🔴 [PAGE] grid 50/50, left bg `#F4F7FD`, hero edge-to-edge, no frame/radius |
| A3 | Hero content | Techlearns logo 327×59 top-centre; 4 circular photo tiles (AI Insight / Collaboration / Skill Passport / Certification) joined by dashed lines; yellow `#FFC727` label pills r12 with hard drop shadow `0 7 0 #000` | Blue gradient `#1C2EB8→#0A1660` with blur orbs, dot grid, binary-digit text, `</>` glyph, headline + single illustration / image carousel (`auth-hero.tsx:84-149`) | 🔴 [PAGE] different composition entirely; build to Figma's 4-tile hero |
| A4 | Card | Figma sign-in sits in a 457px card: `#FBFCFC`, border `rgba(0,0,0,.15)`, radius **31–32**, shadow `0 8 16 #000/6%`, inner padding 32 (7%) | Sign-in card is transparent, no border/shadow, `max-w-[420px]` (`signin-card.tsx:301-305`). Forgot/create cards: `rounded-[24px] border-neutral-200/80 shadow-[0_4px_24px_rgba(0,0,0,0.04)]`, `max-w-[430px]` | 🟠 [PAGE] width 457, radius 32, Figma border/shadow; sign-in should get the card too |
| A5 | Title | "Sign in" Poppins **Medium 31/48** `#202020`, no subtitle | "Sign in to **SkillOS**" `text-[25px] font-bold #0F172A` with `#3148D0` span + subtitle `text-xs #64748B` (`signin-card.tsx:310-325`) | 🟠 [PAGE] copy, size 31, weight 500, colour `#202020`; drop subtitle |
| A6 | Social buttons | Google, GitHub stacked, **48px** high, white, border `#DCDBDD`, r12, label Poppins Medium 14 `#202020`@73%, gap 16 | `h-10 sm:h-10.5` (40–42px), `rounded-lg` (10), `border-neutral-200`, `text-xs sm:text-sm #0F172A`, gap 8 (`social-sign-in.tsx:224-255`) | 🟠 [PAGE] h-12, r12, border `#DCDBDD`, gap-4 |
| A7 | GitHub icon | `akar-icons:github-fill` 16px | `FaGithub` 18px (`size-4.5`) | 🟡 [PAGE] size 16 |
| A8 | "or" separator | Lines `#DCDBDD`, "or" Regular **14** `#84818A`, between social and form with ~22px gaps | `border-neutral-200/90`, "or" `text-xs` (`social-sign-in.tsx:215-217`) | 🟡 [PAGE] text-sm, colour |
| A9 | Inputs | **Floating/notched label**: label Regular 12/17 `#84818A` sits on the top border; field 48px, r12, border `#DCDBDD`, value Poppins Medium 14 `#202020`, placeholder Regular 14 `#84818A`, eye icon `ic_eye` 20px at right | Label above field (`text-xs font-medium #0F172A`), field `h-11` (44), `rounded-lg`(10), `border-slate-200`, focus `#435EEA` ring, eye = `HiEye` (`sign-in-form.tsx:54-95`) | 🔴 [SHARED] build a notched-label input variant (auth + onboarding use it); h-12, r12 |
| A10 | Forgot password link | Right-aligned, Regular **14** `#47464A` | `text-xs #64748B` (`sign-in-form.tsx:106`) | 🟡 [PAGE] |
| A11 | Primary button | 48px, r12, **`#3445CA`**, Poppins Medium 14 white, full width | `h-11` (44), `rounded-lg`, `bg-[#364DD2]` hover `#5B72F0` (`sign-in-form.tsx:117`) | 🟠 [PAGE] h-12, r12 (colour: align Figma to `#364DD2`, flag to design) |
| A12 | "New user? Create an account" | Medium/SemiBold **14**, link `#3445CA` | `text-[13px]`, link `#364DD2` (`signin-card.tsx:340-349`) | 🟡 [PAGE] 14px |
| A13 | Legal text | Left-aligned, Poppins Medium 12/17 `#84818A`, "the TechLearns Privacy Policy" | Centred `text-xs`, "the SkillOS Privacy Policy" (`signin-card.tsx:355`) | 🟡 [PAGE] alignment + brand name copy |
| A14 | Forgot / Create password screens | Left panel **purple `#5B2D91`** with "Your future in tech starts…" Poppins Medium 36/48 white + "30k+ people joined us" social proof; right `#FCF9FF` with logo 369×66 above a 457×418 card | Form left on white with decorative blue curve SVGs and blur orbs; hero right in blue gradient (`auth-layout.tsx:33-107`, `auth-hero.tsx`) | 🔴 [PAGE] sides are swapped and colours differ. ⚠️ Figma's purple `#5B2D91` conflicts with brand blue — **confirm with design** which is current before changing |
| A15 | Forgot-password title | Poppins Medium **24/32** `#202020`; body Regular 14/24 `#47464A` | see `forgot-password-form.tsx` (bold, slate palette) | 🟡 [PAGE] |
| A16 | Password mask | Helvetica `●` glyphs | browser default | ✅ ignore |

---
## 2. Registration & onboarding (Student entry)

Figma: `screen-1` `169:1826` (learner type), `screen-2` `169:1803` (sign-up), `screen-3` `169:2453`, `screen-4` `169:2572`, `screen-5` `169:2676`, `OTP Verification04` `170:3160`, **`details capture` `532:4066`** (newest; Inter). Code: `/onboarding` → `features/onboarding/components/*`, sign-up `features/auth/components/sign-up-form.tsx`, OTP `components/form/otp-dialog.tsx` + `otp-slots.tsx`.

> Figma has **two generations**: `screen-1…5` + OTP use **Geist** with a 3-step stepper; `details capture` (newer) uses **Inter**, has **no stepper**, and puts everything on one screen. The code follows the older stepper flow but with the newer card look. **Confirm with design which flow is current** — the rows below compare against `details capture` unless stated.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| O1 | Font | `details capture`: **Inter** (labels Medium 12/16 `#475569`, card titles Bold 14/20 `#1E293B`, chips SemiBold 12/16). Older screens: **Geist** (H1 SemiBold 34 `#0C1017`) | `font-[family-name:var(--font-plus-jakarta-sans)]` (`onboarding-container.tsx:46`) | 🔴 [TOKEN] Inter not loaded |
| O2 | Page background | Flat `#F8FBFE` | Gradient `#F8FAFC→#F4F7FC→#EEF3FA` + blur orbs + dot-grid mask (`onboarding-container.tsx:46-53`) | 🟠 [PAGE] remove decoration, flat bg |
| O3 | Header | 100px tall, `#EDF1FD` with bottom border `#3447CA`; logo 196px wide left; "Need help?" **button 175×55, r12, border `#00286B`**, Geist Medium 18 `#4B5260` | `bg-white/80 backdrop-blur`, `border-indigo-100/70`, `py-2.5–3.5`; logo `h-8 sm:h-10`; Need help = small pill `rounded-full text-xs` with `HelpCircle` icon (`onboarding-stepper.tsx:56-71`) | 🟠 [PAGE] header height/colour, larger r12 outlined button, no icon |
| O4 | Stepper | Not present in `details capture`. Older screens: labels Geist Medium 17, active `#3446CA`, current `#FF8215`/`#F66D18` (orange), upcoming `#6B7280` | 3-step stepper in header (`onboarding-stepper.tsx:79-130`) | 🟠 [PAGE] decide (see note). If kept, current step should be **orange `#FF8215`** per Figma, not brand blue |
| O5 | Left hero card | 391-wide-col: navy→blue gradient illustration card, r~32, "Elevate your Career" title + rocket/robot illustration | `onboarding-education-step.tsx:294-302` image `rounded-[28px]` | 🟡 [PAGE] radius 32; verify the asset is the Figma one |
| O6 | Question cards | 391px, **r16**, white, border `#E2E8F0`, shadow `0 1 3 #000/4%`, padding **20**, gap 14; header row = 28px icon chip + title Inter Bold 14/20 `#1E293B` | `rounded-2xl` (16 ✅) `border-slate-200/90`, `p-3.5 xl:p-4` (14–16), `shadow-xs`; title `text-[13.5px] sm:text-[14.5px] font-semibold text-slate-800` (`onboarding-education-step.tsx:313-318`) | 🟠 [PAGE] padding 20, title 14 **bold** `#1E293B` |
| O7 | Option chips | Unselected: white, border `#E2E8F0`, Inter Medium 12 `#475569`, pill. **Selected: soft fill (`#E8EDFF`-ish) + brand border + `circle-check` icon + text SemiBold 12 `#3148D5`** | Selected = **solid `bg-primary` white text** (`onboarding-education-step.tsx:337-343`, `:496`); unselected `text-xs sm:text-[13px] text-slate-700` | 🔴 [SHARED] selected-chip style is inverted vs Figma. `components/form/choice-chips.tsx` / `ui/chip.tsx` should get a "soft-selected" variant |
| O8 | "+ Add More" / "+ Other" chip | Outlined brand pill with `+` | Present as text button (`:475`) | 🟡 [PAGE] |
| O9 | Text inputs | **Pill** (`r9999`), 38px high, padding 10/16, border `#E2E8F0`, placeholder Inter Regular 12 `#94A3B8` | `rounded-xl` (14), `h-10.5 sm:h-11` (42–44), search icon prefix (`:408`, `:615`) | 🟠 [PAGE] pill radius, 38px, no search icon in Figma |
| O10 | Continue CTA | Pill **r9999**, 391×**58**, `#3148D5`, shadow `0 2 4 #6366F1/25%`, Inter SemiBold 14 white + `arrow-right`; "Back" text button below, Inter Medium 14 `#334155` | `rounded-xl` h-11/12, `bg-primary` `shadow-md`, `text-sm sm:text-[15px] font-semibold` (`:821`) | 🟠 [PAGE] pill, 58px, coloured shadow |
| O11 | Benefits footer | Full-width row: 3 items, icon chip 40px `#EEF2FF`/brand icon, title PJS Bold 14/19 `#0F172A`, body PJS Regular 12/18 `#64748B`, gap 16, no dividers | 3-col grid with `divide-x`, icon 28–32px `rounded-full bg-blue-50 text-[#2563EB]`, title `text-[11px]→[13px] font-semibold text-slate-800`, body `text-[11.5px] slate-500` (`onboarding-benefits-footer.tsx:25-44`) | 🟡 [PAGE] icon chip square-rounded not circle, sizes 14/12, no dividers, icon colour brand not `#2563EB` |
| O12 | Learner-type picker (`screen-1`) | "How will you be learning with TechLearns?" Geist Medium 34; two 297×372 cards r12, selected = **filled `#3445CA`** with white text, unselected white border `#E8EBF0` 2px | **Not implemented** (no route renders it) | 🔴 [PAGE] missing screen |
| O13 | Sign-up (`screen-2`) | 818px left panel r32 `#FCFCFD` border `#3445CA`; H1 Geist SemiBold 29 "Join Techlearns to unlock the **next step**"; fields Geist Medium 15 labels `#0C1017`, 2-col name row gap 16; buttons 55px r12, "Go back" `#F8F9FB` border `#C8CDD6`; right side full-height illustration | Sign-up lives in auth card (`signin-card.tsx` signup mode, `sign-up-form.tsx`): labels `text-xs`, inputs `h-10 sm:h-10.5` `rounded-lg` | 🟠 [PAGE] inputs 48–55px r12, labels 15px, separate page layout |
| O14 | OTP | Full page "Verify your account" Geist Medium 34; **9** code boxes? (design shows 9 × 50×48, r8, gap 4, active border `#6366F1`, idle `#C8CDD6`); "Resend" `#6366F1` | Dialog (`otp-dialog.tsx:86`) `rounded-2xl`, **6** slots; icon tile `#364DD2`; button `rounded-xl #364DD2` | 🟡 [PAGE] Figma box count (9) is likely a design error vs 6-digit backend — **confirm**; active colour `#6366F1` (indigo) is off-brand → use brand |
| O15 | Assessment (`screen-5`) | "Take a quick test to get…" Geist SemiBold 29; buttons 368×55 r12: primary `#3148D5`, secondary outlined `#CBD5E1` "Skip for now" text `#3148D5` | `onboarding-test-step.tsx` | 🟡 [PAGE] check button heights 55 / r12 |

---
## 3. Student portal

### 3.0 Radius scale — read this before the per-screen tables

`globals.css` sets `--radius: 0.625rem` (10px) and derives the scale from it, so Tailwind's names **do not mean their usual pixel values** in this app:

| class | default Tailwind | **this app** | Figma value it's being used for | gap |
|---|---|---|---|---|
| `rounded-md` | 6 | **8** | 8 | ✅ |
| `rounded-lg` | 8 | **10** | 12 (buttons, inputs) | 🟠 |
| `rounded-xl` | 12 | **14** | 12 | 🟠 |
| `rounded-2xl` | 16 | **18** | **16** (most cards) | 🟠 |
| `rounded-3xl` | 24 | **22** | 18 (dashboard lower cards) | 🟠 |

Every card written `rounded-2xl` "to match Figma's 16" renders 18. **[TOKEN]** Setting `--radius: 0.75rem` gives md≈10 / lg=12 / xl≈17 — still not clean. Recommended: pin explicit `--radius-lg: 12px; --radius-xl: 16px; --radius-2xl: 18px;` (or use `rounded-[16px]` per card). Applies to every portal below.

### 3.1 Student shell (sidebar + top bar) — all learner pages

Figma: sidebar/navbar inside `Dashboard working professional` `959:569` (same shell on Courses `314:4411`, Skill Passport `1230:1813`, Leaderboard `1337:180`, Contest `1450:354`). Code: `components/layout/student-page-layout.tsx`, `student-sidebar-nav.tsx`, `learner-shell.tsx`; `student-portal-shell.tsx` (top-bar-only variant).

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| S1 | Shell font | Sidebar/nav **Plus Jakarta Sans**; page content **Inter** | `font-sans` = PJS everywhere | 🔴 [TOKEN] content area needs Inter |
| S2 | Sidebar | 280px, bg **`#F9F9F9`** (`color/white/100`), right border `#000`@25% 1px | `w-[280px]` ✅, `bg-slate-50` (`#F8FAFC`), `border-black/[0.06]` (`student-page-layout.tsx:55`) | 🟡 [SHARED] bg `#F9F9F9`, border opacity .25 |
| S3 | Logo row | Logo 201×36 at top 40px, padding-x 20, collapse chevron to the right (gap 52) | `h-[72px] lg:h-[84px]` row, logo `h-12` (48px), chevron `lg:hidden` (`:60-77`) | 🟠 [SHARED] logo height 36, collapse button visible on desktop |
| S4 | Section label "MENU" | PJS **SemiBold 14** `#1E1E1E`, sentence/upper as written, sections gap 8 | `text-[11px] font-bold tracking-wider uppercase text-slate-800` (`student-sidebar-nav.tsx:164`) | 🟠 [SHARED] 14px semibold, no tracking |
| S5 | Nav item | **240×48**, padding 12, gap **16**, r**12**; label PJS **Regular 12** `#1E1E1E`; icon 24 | `px-3.5 py-2.5` (~40px tall), gap 14, `rounded-md` (8), `text-xs font-semibold` (`:181-191`); icon 16 | 🟠 [SHARED] h-12, r12, gap-4, weight 400, icon 24 |
| S6 | Active item | bg **`#3546CA`**, label PJS SemiBold 12 `#F9F9F9`, no shadow | `bg-portal-theme-blue` (`#2F49E2`) `font-bold shadow-xs` | 🟠 [TOKEN] `#3546CA` vs `#2F49E2`; weight 600 not 700; drop shadow |
| S7 | Expandable groups | "Lipsum Text" workspace section with dropdown items (chevron + nested items indented 40px with bullet) | Flat list only; no nested groups | 🟡 [SHARED] nesting not implemented (only matters once there are sub-menus) |
| S8 | Top bar | 106px tall, bg **`#F6F9FE`**, no bottom border | `h-[72px] lg:h-[84px]`, `bg-portal-canvas/95 backdrop-blur-md`, `border-b border-black/[0.04]` (`:102`) | 🟠 [SHARED] height 106, solid bg, no border |
| S9 | Search | 705×**50**, **r12** (not pill), bg `#EEF1F8`, border `#9A9A9A` 0.5px, padding 12/16, plain `search` icon 24 left, placeholder PJS Regular 12 `#9A9A9A` | `h-11 rounded-full`, `border-slate-300`, **blue circular icon badge** `bg-portal-theme-blue` with white icon, placeholder `font-semibold text-slate-500` (`:118-130`, and same in `student-portal-shell.tsx:37-48`) | 🔴 [SHARED] r12 not pill; plain grey icon, no blue badge; 50px; regular weight |
| S10 | Notification | 48×48, **r12**, bg `#F5F7F9`, no border, padding 12 | `size-11` (44), `rounded-xl` (14), `bg-white border-slate-200/80 shadow-2xs` (`:143`) | 🟡 [SHARED] |
| S11 | Profile | Avatar 48 circle + "Name" PJS SemiBold 12 `#1E1E1E` + email Regular 12 `#9A9A9A` + kebab `⋮` | `student-profile-pill.tsx` | 🟡 check kebab vs chevron |
| S12 | Content area | bg **`#F5F8FE`**, padding **30** left/right, 26 top | `bg-portal-bg` (`#F6F7F9`), `px-4 py-8 sm:px-8` (32), `max-w-[1720px] space-y-8` (`:157-166`) | 🟡 [SHARED] bg `#F5F8FE`, px 30, section gap 24 (Figma) vs 32 |

### 3.2 Dashboard — Working professional

Figma `959:569`. Code: `features/dashboard/components/professional/*` (already built from Figma — most hex values match; gaps are font, size, radius).

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| D1 | Font | Inter (titles SemiBold 16 `#0D1538`, body Regular 9–10 `#5E6789`, links SemiBold 16 `#3749E8`) | PJS (inherited) | 🔴 [TOKEN] |
| D2 | Hero banner | 1067×**207**, **r16**, p**24**, `#3445CA`, H1 Inter **SemiBold 32** white | `rounded-2xl` (=18), `px-6 py-5`/`sm:px-8`, `lg:h-[214px]`, H1 `font-bold` `shadow-md` (`professional-hero-banner.tsx:71-76`) | 🟡 [PAGE] r16, p24, h207, weight 600, no shadow |
| D3 | Row 1 (Today's Focus / AI Coach) | Both **240px** tall, r16, border `#DEE3FA`, gap 24 | `min-h-[295px] lg:h-[295px]` (`todays-focus-card.tsx:44`, `ai-coach-card.tsx:22`), `rounded-2xl` | 🟠 [PAGE] 55px taller than design |
| D4 | Today's Focus title | Inter SemiBold **16**; "View All →" SemiBold **16** `#3749E8` | `text-base font-bold`; link `text-xs` (`:60`, `:72`) | 🟠 [PAGE] link 16px, title weight 600 |
| D5 | Today's Focus rows | Task title Inter SemiBold **11**, subtitle Regular **9**, % SemiBold 10; action buttons **126×30, r8** (primary `#3749E8`, secondary white border `#DEE3FA`) | Title `text-sm` (14), subtitle `text-xs` (12); buttons `h-8 w-[88px] sm:w-[115px] rounded-full` (`:104-161`) | 🟠 [PAGE] buttons r8 not pill, width 126; type 3px larger than design |
| D6 | AI Coach "Try Now" | Full-width primary button | `h-[40px] rounded-md bg-[#3749E8]` | ✅ |
| D7 | Skill Graph / Skill Passport | 583×253 / 460×253, r16; Skill Graph bg `#FFF7E6` | `min-h-[255px] rounded-2xl` bg `status-warning-soft` (`#FFF7E6`) ✅ | 🟡 radius only |
| D8 | Code Studio / streak card | 1067×174 r16; Problem-of-the-day row 467×48 r10 `#F9FAFF` | `rounded-2xl ... p-[21px]`; row `h-[48px] max-w-[467px] rounded-[10px] bg-[#F9FAFF]` ✅ (`practice-streak-card.tsx:79,137`) | 🟡 radius only |
| D9 | Portfolio Projects | Full-bleed **white band** (0-inset, 1160 wide) behind the section; cards 311×166 r11 `#F6EEFF` | Section rendered inside padded column (no full-bleed band) (`portfolio-projects-section.tsx`) | 🟡 [PAGE] band |
| D10 | Leaderboard / Saved / Certificates / Referral | 521–522×**256**, **r18**, border `#E2E8F0`; icon tile **46×46 r9** | Leaderboard `rounded-3xl` (=22) `p-5 sm:p-6`, icon `size-11 rounded-xl` (44/14) (`leaderboard-card.tsx:19-23`); Certificates `rounded-[18px]` ✅ | 🟡 [PAGE] leaderboard r18; icon 46 r9 |
| D11 | Leaderboard pills / position bar | GLOBAL (filled `#149D4A`) / FRIENDS (outlined) pills; position bar green full-width | ✅ matches; position bar `rounded-2xl` | ✅ |
| D12 | Footer trio | 339×**210**, r16 | `h-[260px] sm:h-[268px] rounded-[18px]` (`footer-activity-trio.tsx:35,98,162`) | 🟠 [PAGE] 50–58px taller, r16 |
| D13 | Icons | Card header icons are **filled colour tiles with white glyph** | Mixed: some `rounded-xl` image tiles | 🟡 |

### 3.3 Courses — Working professional / University student

Figma: `courses- for working professional` `314:4411`, `courses- university students` `338:5720`, card spec `card design for courses` `403:148`. Code: `features/courses/components/professional/*`, `courses-page.tsx`, `course-card.tsx`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| C1 | Font | **Source Sans 3** for the whole catalogue (section H2 SemiBold **30** `#0D0F12`, labels SemiBold 16, chips Regular 14); course card spec `403:148` uses **Inter** | PJS | 🔴 [TOKEN] Source Sans 3 not loaded. ⚠️ Source Sans on one page only looks like a copy-paste from a Coursera reference — **confirm with design**; likely should be Inter like the card spec |
| C2 | Page container | Content sits on **white** `#FFFFFF` panel (1160 wide), not the grey canvas | `bg-portal-bg` grey canvas | 🟡 [PAGE] |
| C3 | Hero banner | 1081×325 image, **r24** (image r37), CTA "Explore AI courses →" **340×36, r8**, `#1531BA`; carousel dots below | `rounded-3xl` (=22) `bg-[#F0F4FF]`, H1 `lg:text-[46px]`, CTA `px-6 py-3 rounded-lg` (~44px, r10) `shadow-md` (`professional-courses-hero.tsx`) | 🟡 [PAGE] r24, CTA 36px/r8/no shadow |
| C4 | Catalogue search | 1082×50, **r12**, bg `#F6F7F9`@48%, border `#9A9A9A` 0.5 | `h-[50px] rounded-xl` (14) `border-[#9A9A9A]/60 bg-[#F6F7F9]/80` (`professional-courses-search.tsx`) | 🟡 [PAGE] r12 |
| C5 | Category pills | Source Sans Regular 14; active pill **filled `#3546CA`** white with icon; inactive light grey with icon | see `professional-categories-section.tsx` pills | 🟡 verify active fill & icon per pill |
| C6 | Catalogue card (grid) | Thumbnail, university row with logo, title, rating line, centred "View Details" link `#0056D2`, full-width **soft "Enroll Now"** button (`#E8EDFF` bg, `#3546CA` text) | Grid reuses `CourseCard` (`course-card.tsx`) = spec `403:148` (side-by-side "View Details" + solid "Enroll Now") | 🟠 [PAGE] Figma uses **two different card designs** — catalogue grid ≠ `403:148`. Pick one with design; today code uses `403:148` everywhere |
| C7 | Course card (`403:148`) | 344×464, thumbnail 192, title Inter **Bold 17** `#111827`, univ Regular 14 `#6B7280`, chips **27px r22** border `#E5E7EB`, footer 68px top border, "View Details" SemiBold 14 `#3346CA`, CTA **186×42 r8 `#3445CA`** | `h-[464px] max-w-[355px] rounded-[16px] border-brand/25 shadow-[0_2px_8px_rgba(0,0,0,.04)]`; title `text-[17px] font-bold` ✅; chips `h-[27px] rounded-full border-slate-300` (`#CBD5E1` vs `#E5E7EB`); CTA `h-[42px] w-[186px] rounded-[8px] bg-brand` ✅ | 🟡 [SHARED] width 344 (not 355); chip border `#E5E7EB`; card border colour `brand/25` not in Figma (Figma: no visible border, white on white panel) |
| C8 | Curated triplets (Most Popular / New / Suggested AI) | 3 tinted columns (`#D6DEFF`-blue / lavender / cream), rows white r8, "★ 4.8" Source Sans SemiBold 16 `#48546E`, "View Details →" `#0056D2` | `h-[84px] rounded-lg bg-white p-2` rows (`professional-curated-triplets.tsx`) | 🟡 [PAGE] link colour `#0056D2` |
| C9 | In-demand band | Full-bleed `#159E4B`@17% band, cards with **filled green** "Enroll Now" `#149D4B` | `bg-[#159E4B]/[0.17]` ✅, cards `rounded-[16px] border-[#C1CBDB]` | ✅ |
| C10 | Promo banners | 532×220, **r24** | `h-[220px] rounded-[19px]` (`professional-promo-banners.tsx`) | 🟡 [PAGE] r24 |
| C11 | FAQ | **No card** — flat list of 47px rows separated by `#C1CBDB` top borders, chevron left | `rounded-2xl border bg-white shadow-xs divide-y` card, rows `py-4/4.5` (`professional-faq-section.tsx`) | 🟡 [PAGE] remove card chrome, 47px rows |

### 3.4 Course details

Figma `course View Details  Page` `410:183`. Code: `app/courses/[slug]` → `features/courses/components/details/*`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| CD1 | Shell | Rendered **inside the student shell** (sidebar 280 + top bar) | Deliberately **outside** the shell — own full-screen layout (`app/(learner)/layout.tsx` comment) | 🔴 [PAGE] structural difference; confirm with design |
| CD2 | Hero | Flat **`#EEF2FF`**, bottom border `#F1F5F9`, padding 24/32 | Gradient `from-brand-soft via-background to-brand-soft-20/40`, `py-7 lg:py-9` (`course-hero-section.tsx`) | 🟡 [PAGE] flat colour |
| CD3 | Tabs bar | White 70px bar, border `#E2E8F0`, tab gap **13**, padding-y 12 | `py-2.5` row in `course-details-view.tsx:86` | 🟡 [PAGE] 70px |
| CD4 | Grid | Left **729** / right **348**, column gap **32**; left sections gap **40**, right cards gap **24** | `lg:grid-cols-12 gap-7` (28) (`course-details-view.tsx:110`) | 🟡 [PAGE] fixed 729/348, gap 32 |
| CD5 | Type | Inter: section H2 **Bold 20** `#0F172A`, module titles Bold 14 `#1E293B`, body Regular 14 `#475569`, breadcrumb Regular 12 `#64748B` | PJS; H2 `text-lg sm:text-[20px] font-bold` ✅ sizes | 🟠 [TOKEN] font only |
| CD6 | Pricing card CTA | — | `h-11 rounded-xl` (14) | 🟡 r12 per foundation |

### 3.5 Code Studio

Figma: `code flow working` `452:895`, `code flow university student` `452:1252`, `Problem Solving Code screen` `452:1752`, `project workspace` `452:2657`, AI assistant `452:2165` + `Frame 16` `452:3083`, pop-ups `452:2304/2393/2472/2578/2615`. Code: `features/code-studio/components/{professional,problem-solving,collaborators}/*`, routes `app/(learner)/code-studio`, `app/code-studio/problem-solving`, `app/collaborate`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| CS1 | Font | Inter (H1 **Bold 24** `#0F172A`, section Bold 16, card titles Bold 14, sub Regular 12 `#94A3B8`) | PJS; sizes match (`text-sm font-bold`, `text-xs #94A3B8`) | 🟠 [TOKEN] font only |
| CS2 | Home layout | Content padding **32**, vertical gap **28**; feature cards row gap 16, card h **69** | feature card `h-[69px] rounded-2xl border-[#F1F5F9]` ✅ height (`professional-code-studio-features.tsx`) | 🟡 radius 18 vs Figma 12 (cards are r12 in screenshot) |
| CS3 | Accent colour | "+ New Project" and AI accents use **indigo `#4F46E5`** (off-brand); language chips `#3546CA` on `#EEF2FF` | Code copies `#4F46E5` for hovers/icons and `#313D9D` for quick-start tiles | 🟡 [TOKEN] `#4F46E5`/`#313D9D` are not brand. Flag Figma; map to `--brand` |
| CS4 | Recent-project rows | White r12, padding 16/20, language chips Regular 13 `#3546CA` | `rounded-2xl p-4 sm:px-5`; chips `text-[11px] rounded-md` (`professional-recent-projects.tsx`) | 🟡 [PAGE] chip text 13px, pill radius |
| CS5 | Problem-solving shell | Editor screen sits **inside the student shell** (sidebar + top bar) with breadcrumb "Problems > Arrays > Two Sum" Regular 14 `#9CA3AF` above | `app/code-studio/problem-solving` is a **full-screen** layout outside the shell | 🔴 [PAGE] structural; confirm with design |
| CS6 | Panels | Problem panel **249** wide, editor 827; both r**12**, bg `#121025`, border `#211E3F`; gap 4 between columns; test panel bg **`#272252`** (purple) | `rounded-xl` (14), `bg-studio-card #121025` ✅ border ✅; test panel `bg-studio-card-header #16132D` (`test-cases-panel.tsx`) | 🟡 [PAGE] radius 12; test panel `#272252` |
| CS7 | Editor toolbar | File tab "main.py ✕", "+", language dropdown, **Save to Draft** + **Submit** outlined, **Run** filled `#6B42F6`-ish purple 102×22 | Toolbar `h-11 bg-studio-card-header`; buttons `h-8 rounded-md` (`code-editor-panel.tsx`) | 🟡 verify Save-to-Draft button exists; Run colour purple vs brand |
| CS8 | Difficulty / tag chips | "Easy" green, tags `#A491FF` Regular 10 on `#1B1739` | `studio-accent-purple #A491FF` token ✅ | ✅ |
| CS9 | Code font | **Inter** 12.5 in the editor mock; syntax `#FF7B72` / `#79C0FF` / `#D1D5DB` | Monaco with Geist Mono | 🟡 keep monospace — Figma's Inter in an editor is a mock artefact. Syntax colours: check Monaco theme uses GitHub-dark palette |
| CS10 | AI Assistant FAB | **137×37** pill, gradient `#6B42F6 → #4C3F76`, border `#6B42F6`, label Inter **Bold 11** | `h-12` (48) `rounded-full from-ai-accent to-purple-900`, label `text-[15px] font-semibold` (`ai-assistant-drawer.tsx`) | 🟠 [PAGE] 37px tall, 11px bold label |
| CS11 | AI Assistant panel | **271×422**, bg `#121025`, header 40px `#16132D`; greeting Bold 12, prompts Regular 11 `#D1D5DB` | `w-[360px] sm:w-[390px]`, header `h-11 sm:h-12`, `bg-ai-bg #121026` | 🟠 [PAGE] panel is 90–120px wider and header taller than design |
| CS12 | Pop-ups (Create workspace, Share, Language, Invite, Plagiarism) | **384px** wide, **r24**, border `#F1F5F9`, glow `0 0 #E2E8F0@80%`, blurred lavender/indigo orbs top; title Inter **Bold 18**; CTA full-width **49px r12 `#4F46E5`** Bold 16 | New-project modal `sm:max-w-lg` (512) `rounded-2xl` (18) `p-6 sm:p-7`; title `text-lg font-bold` ✅; invite dialog `invite-collaborators-dialog.tsx` | 🟠 [SHARED] `components/ui/dialog` size "sm" = 384 & r24 to match all five pop-ups |

### 3.6 Skill Passport

Figma `Skill passport` `1230:1813`. Code: `app/(learner)/skill-passport`, public `app/passport/[handle]` → `features/skill-passport/components/*`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| SP1 | Font / headings | Inter — card titles **SemiBold 16 `#15142E`**, stats **ExtraBold 22** white, skill chips **SemiBold 15 `#15142E`**, % Bold 17 | PJS; titles `text-base font-bold text-brand-deep` (`#0F1F4B`) | 🟠 [TOKEN] font + title weight 600 / colour `#15142E` |
| SP2 | Profile banner | 519×323, **flat `#3445CA`**, r16 | `bg-gradient-to-br from-portal-theme-blue via-brand to-brand-hover` + `shadow-md` (`passport-profile-banner.tsx`) | 🟡 [PAGE] flat fill, no shadow |
| SP3 | Share card | 539×323, bg **`#EDF9F2`**, border **`#198541` 1px** (strong green), r16; buttons "Copy Link / Share / Download QR" text SemiBold 13 `#198541` | bg `status-success-soft` (`#E6F7EF`), border `course-green-border` (`#BCECCE`) (`share-passport-card.tsx`) | 🟠 [PAGE] border is far lighter than design |
| SP4 | Certifications & Badges | Full-width band, **white @92%**, border `#D9D9D9`, **square corners**; badge tiles 56px tinted with labels SemiBold 13 (`#3B2A07`/`#241A62`/`#132D5C`), dashed "Earn Certificate" tile | `rounded-2xl border-border bg-card p-5 sm:p-6` (`certifications-badges-card.tsx`) | 🟡 [PAGE] radius 0, border `#D9D9D9` |
| SP5 | Skill Graph | r16 `#FFF7E6`, right column list Inter **Bold 17**, "Explore Courses & Upskill" link underlined brand | `rounded-2xl border-amber-200/80 bg-status-warning-soft` ✅ colour | 🟡 radius |
| SP6 | All My Skills | 1081×419, **flat `#EDE9FF`**, border `#EFEDF8`, r16; category labels as outlined tinted boxes (Programming lavender, Web & App blue, Data & DB green, Tools & Cloud orange, Core CS blue) joined to chips by a line; "+ Add Skills" white button right | `bg-gradient-to-b from-tint-lavender/60 via-violet-50/40 to-card`, `border-violet-200/80`; icon tile `bg-violet-600` (`all-skills-card.tsx`) | 🟡 [PAGE] flat fill/border; verify connector lines + per-category colours |
| SP7 | Recent Performance / Achievements | 570×242 `#E5F8EF` border **`#16A34B`**; 494×242 `#FFECE9` border **`#FF725E`** | gradient `course-green-grad-start→end`, border `course-green-border` (`performance-achievements-row.tsx`) | 🟡 [PAGE] flat fills, stronger borders |

### 3.7 Leaderboard (student) — **not implemented**

Figma `Leaderboard` `1337:180`: podium card (gradient `#3546CA → #149D4A`-ish, orange `#F66D18` podium blocks, avatars), searchable ranked list (rows 48px, rank chip, avatar, "User Name" SemiBold, "Rank: 1 | 1203 Points", trend `↗ 5 from last month`), right profile card r24 with "Achiever in other categories" green pills `#10B981`, 2×2 achievement tiles (cream/lavender/blue/green), level progress bar brand.

Code: **no route.** Only the dashboard teaser card (`leaderboard-card.tsx`) exists. 🔴 [PAGE] missing screen.

### 3.8 Contests (student) — **not implemented**

Figma `Student Contest` `1450:354`: H1 Inter **Bold 30** `#111827` "Contests", subtitle Regular 15 `#4B5563`; "My Contests" button 166×47 r10 border `#E4EDFF`; search pill 507×46 **r23** border `#E6E6EE` + 3 filter dropdown pills 172×46 r23; status sections "Ongoing (6)" Medium 16; contest cards **341×302, r14**, border `#ECECF2`, 3-column, gap 29; status chips Medium 11 (Ongoing `#3546CA`, Upcoming `#127F45`, Completed `#925F07`); "View Details" SemiBold 15 `#3546CA` + "Enroll Now" filled; banner 1082×345 r22.

Code: contests exist **only in admin portals** (`app/(portal)/(admin)/admin/contests`, `app/(portal)/institute-admin/contests`). No learner route. 🔴 [PAGE] missing screen.

---
## 4. Institute Admin (University Admin) portal

Figma: `university admin dashboard` `1357:148`, `Batch` `1368:606` / `1368:2174`, `Pop Up creating Batch` `1368:1806`, add-student flow `1368:2929` (`Upload a CSV` `1368:2930`, `Upload manually` `1368:3206`, steps `1368:3136/2984/3024`), `Invite Mentor` `1368:3246` + done `1423:348`, `University Admin Grading` `699:4460`, `Add Lab` `699:4844`, `View a Course` `699:5167`. Code: `app/(portal)/institute-admin/*` inside `app/(portal)/layout.tsx` (shell = `components/layout/app-sidebar.tsx` + `sidebar-nav.tsx` + `topbar*.tsx` + `components/ui/sidebar.tsx`), features `cohorts`, `admin-learners/invite-modal`, `institute-courses`, `institute-contests`.

> ⚠️ **Figma contradicts itself on the admin shell.** Older screens (`699:*` Grading / Add Lab) use a **blue `#3445CA` sidebar 256px** with white text; `View a Course` `699:5167` uses a **white** 256px sidebar; the newest screens (`1357:*`, `1368:*`) reuse the **student shell — light `#F9F9F9` 280px sidebar, blue active item**, plus an institute pill in the top bar. The code follows the oldest (blue). The rows below compare against the newest (`1357/1368`). **Get design to confirm the canonical admin shell before fixing anything in 4.1.**

### 4.1 Admin shell (shared by Institute Admin and Super Admin)

| # | Element | Figma (newest) | Code | Sev / Fix |
|---|---|---|---|---|
| IA1 | Sidebar colour | Light `#F9F9F9`, text `#1E1E1E`, active item **filled `#3546CA`, white text** (identical to student shell §3.1) | **Blue gradient** `from-[#3346C9] via-[#2D41C2] to-[#2638B0]`, white text; active item = **white pill with `#2D41C2` text** + shadow (`app-sidebar.tsx`, `ui/sidebar.tsx:453`) | 🔴 [SHARED] inverted colour scheme |
| IA2 | Sidebar width | **280** | `SIDEBAR_WIDTH = "265px"` (`ui/sidebar.tsx:31`) | 🟡 [SHARED] |
| IA3 | Nav item | 240×**48**, p12, gap 16, r12, PJS Regular 12 | `px-3 py-2` (~36px), `rounded-lg` (10), `text-[13px] font-medium`, icon 17 (`ui/sidebar.tsx:453`) | 🟠 [SHARED] h-12, r12, 12px, icon 24 |
| IA4 | Institute switcher | Top-bar pill **242×50, r12, bg `#E9F3FF`, border `#3546CA` 1px**, university icon + "ABC University" Inter **SemiBold 16 `#3546CA`** | **Not present** in `topbar.tsx` | 🔴 [SHARED] missing element (ties to CLAUDE.md "campus logins") |
| IA5 | Top-bar search | Same as student: r12 rectangle, plain grey icon, `#EEF1F8` | `rounded-full` pill + **blue circular icon badge**, `font-semibold` placeholder, `h-10 sm:h-11` (`topbar-parts.tsx:68-86`) | 🔴 [SHARED] same fix as S9 |
| IA6 | Top-bar height | 106 (student) / ~96 here | `h-[64px] sm:h-[72px] lg:h-[84px]` (`topbar-parts.tsx:25`) | 🟡 [SHARED] |
| IA7 | Content width | Fluid: dashboard is 1985 wide with a **412px right column**; batch page padding **28/26/30/38**, gap 24 | `max-w-[1240px]` centred (`app/(portal)/layout.tsx`) | 🟠 [SHARED] fixed 1240 cap prevents the 2-column dashboard layout |

### 4.2 Dashboard — **not implemented**

Figma `1357:148`: greeting card (r14, white) "Hello, Raman!" Inter **ExtraBold 40** `#111027`; 4 stat cards (icon circle + Bold 26 value + Regular 15 label + green `↑ +12%` SemiBold 12 `#16A34A` chip); **Quick Actions** card r16 border `#EEEDF5` shadow `0 6 24 #4C1D95/6%` with 6 dashed tinted tiles (+ Add Student / Batch / Course / Lab / Assignment / Problem, label SemiBold 17 in each tile's colour); tab bar (Academic Overview / Batches / Courses / Assessments / Labs / Problems); Enrollment Trend area chart + Content & Activity donut; right column **Campus License** (7.0% ring, seats, validity) + **Recent Activity** list.

Code: `app/(portal)/institute-admin/page.tsx` **redirects to Courses**. 🔴 [PAGE] missing screen.

### 4.3 Student Batches (+ `DataTable`)

Figma `1368:606`. Code: `features/cohorts/components/student-batches-page.tsx`, `batches-data-table.tsx` (uses our `DataTable` — keep it; gaps below are config / className on `DataTable`).

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| B1 | Title | "Student Batches" Inter **ExtraBold 36** `#111027`; sub Regular **17** `#4B4A63` | `text-2xl sm:text-[28px] font-bold` + count badge; sub `text-sm` (`student-batches-page.tsx`) | 🟠 [PAGE] 36/800, sub 17px; Figma has no count badge next to the title |
| B2 | Primary CTA | "+ Create a Batch" ~155×44, r8–10, `#3546CA`, Inter SemiBold 16 | `h-10 rounded-md bg-brand text-sm` | 🟡 [PAGE] h-11, text-base |
| B3 | Tabs | Overview / Student Batches (12) / Student Roster (5) / Faculty Mentors (1) / Skill Tests (0) — icon + Medium 16 `#2B2A40`, active `#3546CA` + 2px underline | `gap-6 border-b` tabs | 🟡 verify tab set and 16px |
| B4 | Stat cards | **White**, r16, icon **48px filled circle** (blue / purple / orange / green) on the left, value **Bold 28** `#111027`, label Regular **16** `#4B4A63`; no title row | **Tinted gradient** cards `rounded-[18px] border-brand/25 bg-gradient-to-br from-brand-tint…` + coloured shadow; **uppercase xs label on top**, square `rounded-[10px]` 36px icon, value `text-2xl` | 🟠 [PAGE] different card anatomy |
| B5 | Table card | White, **r16**, border **`#EEEDF5`**, padding **20/20/16/20** | `rounded-[18px] border-border shadow-[0_4px_16px_rgba(79,47,224,.06)]` (`batches-data-table.tsx:338`) | 🟡 [SHARED: DataTable className] r16, border `#EEEDF5` |
| B6 | Toolbar | Search ~380×40 **r8** (rectangle) + 3 filter **dropdowns** (All Programs / Semesters / Status, 120–145×40, r8, Regular 14 `#111027`) on one row | `DataTable` toolbar (`data-table-toolbar.tsx`) | 🟡 [SHARED: DataTable] confirm toolbar renders dropdown selects, not faceted-filter popovers |
| B7 | Header row | **48px**, bg **`#F3F5FF`**, **r12 (rounded row)**, Inter **SemiBold 14 `#1F1E33`**, cell padding-left 12 | `headerClassName="bg-brand-tint/75"` (`#E8EDFF`), `th h-11`; base `TableHead` `h-10 font-medium` (`ui/table.tsx`) | 🟠 [SHARED: DataTable] bg `#F3F5FF`, h-12, weight 600, rounded header row |
| B8 | Body row | **54px**, border-bottom `#EEEDF5`; name Inter **Bold 15** `#111027` with batch icon `#3546CA`; other cells Regular 15 `#2B2A40`; semester chip Medium 14 `#3546CA` on `#E8EDFF`; status "● Active" Medium 14 `#16A34A` on green tint; ⋯ actions | `td py-3.5` (~52), name `text-[13.5px] font-semibold`; chips xs | 🟠 [SHARED: DataTable] body text 1.5px smaller and lighter than design |
| B9 | Pagination | "Showing 1–5 of 12 batches" Regular 14 left; **square page buttons 32×32 r8**, active filled `#3546CA`, prev/next chevrons | `data-table-pagination.tsx`: rows-per-page select + text; `h-8` controls | 🟡 [SHARED: DataTable] add numbered-page variant; Figma has no rows-per-page |

### 4.4 Pop-ups (Create Batch / Add Students / Invite Mentor)

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| P1 | Dialog shell | **512px** wide, **r14**, padding 36 (content 440), no visible border; footer separated by top border `#F1F5F9`, padding-top 16 | Batch: `sm:max-w-[600px] rounded-3xl (22) p-7 sm:p-9 border shadow-2xl` (`cohort-form-modal.tsx`); Invite wizard: `sm:max-w-[620px] rounded-3xl p-6 sm:p-8` (`onboard-invite-wizard-modal.tsx`) | 🟠 [SHARED] 512 wide, r14 — make it a `Dialog` size so every admin pop-up shares it |
| P2 | Title / body | Title Inter **Bold 24** `#0F172A` (success state Bold 28); description Regular **16** `#475569`; field labels Bold 12 `#0F172A`, inputs Regular 14 `#475569` | check per step | 🟡 [PAGE] |
| P3 | Footer buttons | Right-aligned: "Cancel/Back" SemiBold 14 `#475569` text button + primary SemiBold 14 white `#364DD2` | — | 🟡 |
| P4 | CSV drop zone | 440×178, **r24**, bg `#F8FAFC`@80%, **dashed 2px `#93A6F8`**; "Browse File" Bold 14 `#364DD2`; "Download Template" pill r9999 | `step-upload-csv.tsx` | 🟡 [PAGE] verify r24 + dashed colour |
| P5 | Manual email entry | Same 178px r24 box, border **solid 1.5 `#3E57DE`** (focused), emails in **PJS** Medium 14 `#1E293B`, italic "Examples:" PJS Medium Italic 12 `#64748B` | `step-manual-emails.tsx` | 🟡 [PAGE] |
| P6 | Success (Invitations Dispatched) | Title Bold 28; link card r16 `#F8FAFC` border `#E2E8F0`; "Email Sent" chip Bold 11 `#0D6830`; CTA "View Batch" | `step-invitations-dispatched.tsx` | 🟡 [PAGE] |

### 4.5 Course content / Labs / Grading

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| L1 | Add Lab layout | Sticky **sub-header bar 87px** white, border-bottom `#E2E8F0`, padding 20/32 with breadcrumb + "Save & Close" (SemiBold 12) on the right; body bg **`#F8FAFC`** padding 32 | Page H1 `text-2xl sm:text-3xl font-bold` in normal flow; cards `rounded-2xl border p-5 shadow-2xs`; inputs `h-10 rounded-xl` (`add-lab-page.tsx`) | 🟠 [PAGE] sub-header pattern instead of big H1; same for add-assignment / lecture / resource pages |
| L2 | Form type | Labels Inter **SemiBold 12** `#0F172A`, "(Optional)" Regular 11 `#64748B`, section titles Bold 12 | Labels `text-sm font-medium` (14/500) | 🟡 [PAGE] |
| L3 | View a Course | Section titles Inter Bold 14 `#0F172A`; tab labels SemiBold 12 `#64748B`; "4 Labs" chip SemiBold 10 `#364DD2`; lab icon `</>` | `course-content-manager-page.tsx` | 🟡 [PAGE] |
| L4 | Grading | `699:4460`: sub-header 131px; submissions table (student name Bold 11, PRN Regular 10 `#64748B`), side-by-side code viewer in **JetBrains Mono 11** on dark, "Showing 1–8 of 32" | **No grading screen** (lab-detail only) | 🔴 [PAGE] missing; JetBrains Mono not loaded (code uses Geist Mono) |

---
## 5. Super Admin portal

Figma: "Contest Creation Super Admin Steps" — `Contest Details & Audience` `1155:148`, `Time Window & Duration` `1155:377`, `Problem Set & Challenges` `1155:633`, `Scoring, Leaderboard & Rewards` `1155:1073`, `review and launch` `1161:1508`; "Super Admin: Adding a Student" flow in `Section 3` `1088:574` (same pop-ups as §4.4). Code: `app/(portal)/(admin)/admin/contests/new` → `features/institute-contests/components/create-contest-page.tsx` + `wizard/step-1…5-*.tsx`.

> These wizard frames use a **flat `#364DD2` sidebar, 256px**, labelled "Institute Admin", with the active item as a **light pill + blue text** — i.e. the colour scheme the code already uses (§4.1). So for the contest wizard, the code shell **matches**; only the gradient (`#3346C9→#2638B0`) differs from Figma's flat `#364DD2`.

| # | Element | Figma | Code | Sev / Fix |
|---|---|---|---|---|
| SA1 | Font / ink | Inter; ink **`#16163A`** (titles, labels), muted **`#5B5F7A`** | PJS; `text-foreground` `#0F172A`, `muted-foreground` `#64748B` | 🟠 [TOKEN] font; 🟡 ink colours differ slightly |
| SA2 | Sidebar fill | Flat **`#364DD2`** | Gradient `#3346C9 → #2D41C2 → #2638B0` (`app-sidebar.tsx`) | 🟡 [SHARED] flat fill |
| SA3 | Step pill | 198×30, **r27**, `#DFE4FC`, "STEP 1 OF 5 · BASIC SETUP" Inter Bold 11 `#3445CA` | `h-[30px] rounded-[27px] bg-brand-soft text-[11px] font-bold uppercase` ✅ (`create-contest-page.tsx`) | ✅ (bg `#E8EDFF` vs `#DFE4FC` 🟡) |
| SA4 | Title | Inter **Bold 30** `#16163A`; sub Regular 15 `#5B5F7A` | `text-[26px] sm:text-[30px] font-bold` ✅; sub `text-[15px]` ✅ | ✅ |
| SA5 | Stepper | **White track, r16**, 50px tall; active step = separate white tab r16 (141×52) with filled brand number circle; inactive Medium 14 `#5B5F7A` with grey number circle | Track `rounded-full bg-white px-4 py-1.5` (pill); steps `h-[38px] rounded-full` | 🟡 [PAGE] r16 track, not pill; 50px |
| SA6 | Cards | **r18**, border **`#EDEBF8`**, white; title Inter **Bold 17** `#16163A`, description Regular 12.5 `#5B5F7A`; icon tile 40×40 brand | `rounded-[18px]` ✅ `border-border` (`#E2E8F0`), shadow `0 4 16 rgba(79,47,224,.06)` (Figma: none); title **`text-[15px]` font-bold** | 🟠 [PAGE] title 17px; border `#EDEBF8`; drop shadow |
| SA7 | Inputs | **36px**, **r10**, bg **`#F9FBFF`**, border **`#E3E0F3`**; labels Inter **SemiBold 12.5** `#16163A`, required `*` Bold `#E5322D`; counter "36 / 100" Regular 12 | `h-10 rounded-xl` (14) / `rounded-lg`, white bg, `border-border`; labels `text-[13px]`/`text-xs` | 🟠 [SHARED] input variant: 36px, r10, tinted bg `#F9FBFF`, border `#E3E0F3` |
| SA8 | Selectable tiles (topics / tier / scope / cohorts) | Unselected r10 `#F9FBFF` border `#E3E0F3`; **selected `#E8EDFF` + border `#364DD2` 1–1.5px**; checkbox/radio filled navy `#2B1B8F` | `rounded-[12px] border-border/80 bg-muted/40`; checkbox `bg-brand` | 🟡 [PAGE] r10; selected fill/border per Figma |
| SA9 | Chips (exec env) | 26px, r8, white, border `#E3E0F3`, Medium 12.5 `#2B1B8F` (navy) with ✕ | `h-8 rounded-lg border-brand/25 bg-brand-tint/80 text-xs text-brand` | 🟡 [PAGE] white chip, navy text |
| SA10 | Audience Footprint card | Filled **green `#16A34A`-family** card with big number "260", white inner cohort panel | check `step-1-basic-info.tsx` right rail | 🟡 verify colour |
| SA11 | Footer bar | **Full-width bar docked to the bottom**, 986×**85**, white, no radius, top edge only; "← Back" text left; "Save Draft" outlined + "Continue to Schedule →" filled `#364DD2` right | Floating card `rounded-[16px] border shadow-[0_-3px_12px…] px-4 py-3.5`; buttons `h-11 rounded-lg` | 🟡 [PAGE] docked bar, no radius |

### 5.1 Super-admin screens with **no Figma reference**

`/admin` dashboard (`features/admin/components/admin-dashboard-page.tsx`), `/admin/students` (`features/admin-learners`), `/admin/courses/*`, `/admin/contests` list & detail. These cannot be gap-checked; they should adopt whatever shell is confirmed in §4.1 and the shared fixes (DataTable §4.3, Dialog §4.4, inputs SA7).

---

## 6. University-student variants

Figma has a second student persona alongside "working professional":

| Figma | Font | Code | Note |
|---|---|---|---|
| `courses- university students` `338:5720` — "Your University Courses, Your Growth" PJS **ExtraBold 36**, "Recommended for You" / "Your Programs & Semesters" PJS Bold 18, hero in Source Sans 3 Bold 46 | **PJS** (+ Source Sans hero) | `courses-page.tsx`, `university-header-banner.tsx`, `semester-filter-pills.tsx`, `academic-semester-progress.tsx` | ✅ font matches the code's PJS. Hero Source Sans → see C1 |
| `code flow university student` `452:1252` — "My Assignments (4)", "My Performance" PJS Bold 18, "78%" ExtraBold 20, "Current Courses" / "Recent Activity" / "Practice & Improve" Bold 16 | **PJS** | `code-studio-page.tsx`, `my-assignments-card.tsx`, `my-performance-card.tsx`, `current-courses-card.tsx`, `recent-activity-card.tsx`, `practice-improve-banner.tsx` | ✅ font matches; shell gaps S1–S12 still apply |
| "University Student: Accepting Invite" in `Section 3` `1088:574` — "Activate Your Account" Inter **Bold 28**, CTA "Activate Account & Launch" Bold 16 | Inter | `app/activate` | 🟡 check title 28/700 |

**Implication for §0:** the font split in Figma is **per persona** — university-student screens use Plus Jakarta Sans (what the code loads), working-professional + admin screens use Inter, auth uses Poppins. A single global `--font-sans` cannot satisfy all three; either design unifies on one family (recommended: PJS, since it's already shipped) or the shells get a persona-scoped font class.

---

## 7. Missing or structurally different screens

| Screen | Figma | Code | Portal |
|---|---|---|---|
| Learner-type picker | `169:1826` | none | Student / onboarding |
| Leaderboard | `1337:180` | none (dashboard teaser only) | Student |
| Contests list | `1450:354` | none for learners | Student |
| Institute dashboard | `1357:148` | redirects to Courses | Institute Admin |
| Grading | `699:4460` | none | Institute Admin |
| Institute switcher pill | `1357:148` / `1368:606` top bar | none | Institute Admin |
| Course details inside shell | `410:183` | full-screen, no sidebar | Student |
| Problem-solving inside shell | `452:1752` | full-screen, no sidebar | Student |
| Auth hero / layout | `1:2` | different composition | All |

---

## 8. Decisions log

Blockers from §9 step 1, decided one at a time. **Nothing below is implemented yet** — all decisions are applied together in one pass afterwards.

| # | Blocker | Decision | Implementation notes (for the later pass) |
|---|---|---|---|
| D1 | Font family (§0, §6) | **Plus Jakarta Sans everywhere**, including auth. Figma's Inter (working-professional/admin) and Poppins (auth) frames are treated as out of date — design to update them. | Remove `font-[family-name:var(--font-geist-sans)]` from `features/auth/components/auth-layout.tsx:30`; drop the `Geist` (sans) import/variable from `app/layout.tsx` and the `--font-geist-sans` fallbacks + `--font-geist` from `globals.css` (keep **Geist Mono** for code); fix `design.md §7` (says Poppins). Font-family rows in the tables above (A1, O1, S1, D1, C1, CD5, CS1, SP1, SA1) become **no-ops**; their size/weight/colour gaps still apply. |
| D2 | Admin shell (§4.1, §5) | **Keep the blue sidebar** for both Institute Admin and Super Admin. The blue-sidebar frames (Grading `699:4460`, Add Lab `699:4844`, contest wizard `1155:*`/`1161:1508`) are canonical for the admin shell; the light-sidebar shell in `1357:148` / `1368:*` is outdated **for the shell only** — the page content of those frames still applies. | IA1 becomes a **no-op**. Still to do: SA2 — gradient `#3346C9→#2638B0` → **flat `#364DD2`** (`app-sidebar.tsx`); IA2 — width per blue frames = **256px** (`SIDEBAR_WIDTH` in `ui/sidebar.tsx:31`, today 265); IA3 — nav item metrics re-measure from the blue frames, not the student shell; IA5/IA6/IA7 (search, top-bar height, content width) unchanged. |
| D3 | Institute switcher pill (IA4) | **Yes — Institute Admin only.** Shows the signed-in user's institute in the top bar; read-only for now, becomes a switcher only if a user ever holds more than one campus. Not shown in Super Admin. | Spec from `1357:148`: 242×50, r12, bg `#E9F3FF`, border 1px `#3546CA`, university icon + name Inter→**PJS** (per D1) SemiBold 16 `#3546CA`. Lives in `components/layout/topbar.tsx`, gated to the institute-admin route group. Needs the user's institute name from the session/profile API — check it is exposed before building. |
| D4 | Onboarding flow (§2) | **Keep onboarding as it is** — current 3-step stepper flow and its current styling stay unchanged. Neither Figma generation (`screen-1…5` nor `details capture`) is applied. | All §2 rows **O1–O15 closed (won't do)**. Revisit only if design re-issues onboarding. |
| D5 | Learner-type picker (O12, `169:1826`) | **Not built — inferred instead.** Campus learners arrive via institute invite/activation; self-registered users are independent professionals. The system already knows, so the user isn't asked. | O12 and the §7 "Learner-type picker" row closed. Ensure persona is derived from how the account was created (invite/activation vs self-registration), not from a user choice. |
| D6 | Course card (C6, C7) | **Spec card `403:148` everywhere** — today's `CourseCard` stays on every grid (catalogue, in-demand band, recommendations). The catalogue-grid card in `314:4411` is outdated. | C6 closed. C7 polish only: card width **344** (`max-w-[355px]` → 344), chip border **`#E5E7EB`** (today `border-slate-300`), drop the `border-brand/25` outline (`course-card.tsx`). In-demand band (C9) keeps `CourseCard`; its green "Enroll Now" variant is not added. |
| D7 | Auth screens (§1) | **Keep current auth as is** — layout, hero, card treatment and password-page decoration stay. Figma's blue photo-tile hero (`1:2`) and purple `#5B2D91` password panels (`1:944`, `1:1849`) are not applied. | Closed: A2, A3, A4, A5, A9 (notched-label input), A13, A14, A15. Font still changes per **D1** (Geist override removed → PJS). Optional small field/button tweaks only, if wanted in the implementation pass: A6 social buttons h-12/r12, A8 "or" 14px, A10 forgot link 14px, A11 primary button h-12/r12, A12 sign-up link 14px. |

## 9. Recommended order of work

1. **Decide with design (blocking):** (a) one font family or a per-persona split (§0, §6); (b) canonical admin shell — light vs blue sidebar (§4.1, §5); (c) onboarding flow generation (§2 note); (d) which course card (C6); (e) auth purple vs blue (A14). Everything below assumes the newest Figma frames win.
2. **Tokens, one PR** (`globals.css`, `layout.tsx`): load the agreed font(s); pin radius scale so `rounded-lg`=12 / card radius=16 (§3.0); collapse the primary-blue variants (`#2F49E2`, `#3148D0`, `#435EEA`, `#4F46E5`, `#313D9D`) onto `--brand`; add `--brand-gradient`, `--shadow-brand-glow`, `--ink-figma #1E1E1E`, `#EEF2FF`/`#F3F5FF` surfaces.
3. **Shared components:** top-bar search (S9 / IA5 — r12, plain icon), student sidebar item metrics (S4–S6), admin shell per decision (IA1–IA4), `Dialog` size 384/512 (CS12 / P1), notched-label input (A9), tinted admin input (SA7), soft-selected chip (O7), `DataTable` header/row/pagination (B5–B9).
4. **Pages:** auth (A2–A13), onboarding (O2–O11), dashboard heights (D3, D12), batches stat cards (B4), contest wizard (SA5–SA11), course/passport polish.
5. **Missing screens** (§7) as separate feature work.

_No code was modified for this audit._

## 10. Implementation status (pass 1)

Applied on this branch in three commits — tokens, shared components, pages. Verified with `tsc --noEmit`, `eslint` (0 errors) and `next build`; `/auth` checked in the browser (Plus Jakarta Sans, `--radius-xl` 12px, `--radius-2xl` 16px). **Logged-in portals were not visually checked** — the local API could not reach its configured database, so no session was available.

**Done:** D1 font; radius scale (§3.0); `--portal-theme-blue` → brand; S2–S6, S8–S10, S12 student shell; S9/IA5 all three search bars; D2 flat-brand admin sidebar at 256px (SA2, IA2); D3 institute pill; DataTable header 48px/semibold + 32px pagination (B7, B9); batches table card/header/name cell (B5, B7, B8); batches title/CTA/tabs/stat cards (B1–B4); admin pop-ups 512/r14 (P1); Code Studio pop-ups 384/r24 (CS12); dashboard D2–D5, D10, D12 (heights now minimums, not fixed); course card D6 polish (C7); course-details hero (CD2); courses hero CTA, promo radius, FAQ (C3, C10, C11); Code Studio CS3, CS4, CS6 test panel, CS10, CS11; Skill Passport SP1–SP4, SP6, SP7; contest wizard SA5, SA6, SA7, SA8, SA11.

**Not done in this pass:** IA3 admin nav-item metrics (needs measuring from the blue frames); IA6/IA7 admin top-bar height and 1240px content cap; S7 nested sidebar groups; S11 profile kebab; B6 toolbar dropdown check; CD4 fixed 729/348 grid; C5, C8; CS7 editor toolbar; SA9, SA10; L1/L2 add-content sub-header and labels; P2–P6 per-step dialog type; the optional D7 auth button tweaks; all §7 missing screens.
