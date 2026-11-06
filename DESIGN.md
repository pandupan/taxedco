# Taxedco Learning

## Direction

Tax Education & Consulting, expressed as a practical learning and editorial portal for Indonesian professionals and people beginning to learn tax. Reference evidence: the supplied blue swatch and Ortax screenshots, taxedco.com branding, and the KLC learning workflow. References inform information hierarchy; this portal uses its own composition and the shadcn/ui component system.

Design Read: professional tax learning portal, approachable corporate editorial language, **ENERGY 2 / RHYTHM 3 / MOTION 1**.

## Identity and tokens

- Royal blue `#2d5fa5` is the brand anchor, connecting the supplied swatch with links and primary learning actions. Root CSS owns semantic token definitions; components consume `primary`, `background`, `foreground`, `card`, `muted`, `muted-foreground`, `border`, and their shadcn counterparts.
- White and cool neutral surfaces provide reading space. Navy is reserved for the footer, where it frames the learning portal. Dark mode uses the same semantic hierarchy with sufficiently separated surfaces.
- `--footer-background`, `--footer-foreground`, and `--footer-accent` are shared shell tokens; define them in both root themes.
- Plus Jakarta Sans supports an approachable professional identity, Indonesian reading, and readable form labels. Headings use medium/semibold weight and close tracking; body copy uses relaxed line height. No display monospace.
- Blue emphasis in a two-part headline and understated numbered lesson rows form the repeated motif: a clear starting point and a next learning step.

## Composition

- Main container: `.container-page`, maximum 1240 px, responsive horizontal padding. `.section-space` controls generous public-page section spacing.
- Home: asymmetric editorial hero with a business photograph, comparable course cards, a text-led learning sequence, editorial article rows, and consultation handoff. The varied structures follow content needs. Topic filters live in the catalog to keep the homepage focused.
- Course cards are uniform because learners compare the same facts: topic, title, module count, and duration. Article rows are compact to support scanning rather than mimicking course cards.
- Course detail separates curriculum and context from one enrollment action. Course counts and durations come from stored records; they are never promotional estimates.
- The header exposes a small real navigation set; the mobile sheet carries the same destinations. Footer focuses on learning, company access, and prototype notices.
- Photos show business and collaboration rather than invented instructors or endorsements. The hero reserves an aspect ratio and loads with priority; other media reserves dimensions and loads normally.
- A dark scrim only behind the hero photo caption keeps white text legible across photograph variations; it is not a brand gradient.
- The three learning rows mirror the requested pre-test, modules, and post-test workflow. Their ordered list explains real dependencies instead of serving as promotional feature cards.

## Components and interaction

- Use installed shadcn/ui components for buttons, cards, badges, dialog, command search, sheets, menus, inputs, avatars, progress, and forms. Do not create a competing UI kit.
- Cards use modest corners and borders, with no ambient glow. A small shadow only raises the hero learning annotation above its photograph.
- Icons describe real actions or content: search, video, document, account, duration, and certificate. No generic sparkle or decorative feature icons.
- Arrows indicate navigation to another page or external company website; omit them from routine form actions.
- Motion is limited to hover/focus feedback and small thumbnail scale changes, disabled under reduced-motion preference. No scroll choreography.
- All enabled controls need visible focus, pointer affordance, adequate touch area, accessible names, and real destinations/actions. Theme is a working toggle, not a static appearance control.
- Global search is labelled **Pencarian contoh**. Its local suggestions navigate to existing pages; an external regulation index is outside this milestone.
- Form submissions show pending and validation/error feedback. Data surfaces include loading, empty, and error handling. Keep placeholders visibly identified and avoid fabricated testimonial/statistic sections.

## Content

Use Indonesian navigation and task-specific actions: “Temukan kelas Anda”, “Mulai belajar”, “Simpan profil”. User requested dummy material; label it “Materi contoh”. Lorem ipsum is acceptable in stored sample descriptions/articles. Never present draft tax material, example questions, or MVP certificates as professional credentials or official advice.

The wordmark currently uses plain brand text; it does not invent a replacement company logo. Initials provide the avatar fallback until a user supplies a profile image. Photo sources and usage notes belong in the asset manifest.

## Verification before delivery

Check desktop and narrow screens, both themes, keyboard navigation, search open/filter/select/empty/escape, mobile menu, account actions, all navigation destinations, course category filters, enrollment, and empty content. Record observed results in the project verification report; visual claims require the running app.
