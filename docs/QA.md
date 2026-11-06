# Taxedco MVP verification

Verified locally on 6 November 2026, including the review follow-up. Development preview: `http://localhost:3000`. Production deployment is outside this scope.

## Result

| Check                        | Result          | Evidence                                                                                                                                                                     |
| ---------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser regression           | PASS, 17/17     | Real Microsoft Edge, real Next.js server, isolated Neon database; `.local/test-results-vercel-ready/.last-run.json` contains `passed` and no failed tests                    |
| Business/parser tests        | PASS, 12/12     | Grading, valid answers, pre/post prerequisites, media URL boundaries, and video URL parser                                                                                   |
| TypeScript                   | PASS            | `npm run typecheck` and production build type check                                                                                                                          |
| ESLint                       | PASS            | `npm run lint`, no warnings                                                                                                                                                  |
| Production build             | PASS            | Fresh `.next/BUILD_ID`, compiled app route manifest, unchanged watched application source                                                                                    |
| Production smoke             | PASS, 10 routes | Independent production process on port 3001 returned HTTP 200 and valid page content; temporary process then stopped                                                         |
| Google OAuth                 | PASS            | Created approved local web client; real Google account selection and basic profile consent returned to `/dashboard` in Edge                                                  |
| Reference video              | PASS            | Local MP4 exists, 6,376,644 bytes; ffprobe reports H.264/AAC, 854×480, 300.65 seconds; actual browser playback advances time without a media error                           |
| Certificate print            | PASS            | Browser-generated A4 landscape PDF has exactly one page                                                                                                                      |
| Secrets                      | PASS            | Actual local secrets absent from staged text and client JavaScript; `.env.local`, `.local`, generated client, and browser output are ignored                                 |
| Production dependencies      | PASS            | `npm audit --omit=dev` reports zero vulnerabilities; this does not claim development tooling has no advisories                                                               |
| Cloudinary successful upload | PASS            | Real profile, cover image and video uploads succeed; photo/module URLs persist after reload; CDN image/video responses succeed; only owned test assets are cleaned afterward |

## Vercel readiness

- Direct Cloudinary upload verified with PNG/JPEG normalized to WebP and a6.4MB MP4; file body never crosses app API.
- Small JSON sign/complete calls, absent application cookies on provider upload, tampered/foreign tickets403, role denial403, anonymous401 and cross-origin403 verified.
  -7media security/policy unit cases cover HMAC/expiry, owned IDs, declared policy, actual metadata and origin rules.
- Oversized chunkedJSON without Content-Length returns413 through a bounded reader.
- Production Neon branch is separate, has its own database password, fresh auth secret, strong demo passwords and cleaned QA accounts. Local configuration remains unchanged.

## Click-through evidence

- Review follow-up: the header utility band, home topic strip and exact sidebar MVP note are absent; main navigation, catalog filters and footer remain functional.
- Demo maintenance: configured passwords are synchronized to existing credential hashes; unchanged seeding preserves sessions and rejects an email/role collision. New registrations still require at least 12 characters.
- Photo preview: the uploaded image decodes in the profile editor and remains visible after the saved profile is reloaded.

- Home/catalog: all four course details, each category, and home category links load the matching content.
- Insight: article listing and detail navigation render stored text and local images.
- Search: Ctrl/Cmd K opens; category/input filter local suggestions; unmatched text shows an empty state; selection navigates; Escape closes.
- Mobile/theme: menu opens and closes; navigation works; light/dark selection survives reload; no document overflow at 390, 768, or 1440 pixels.
- Registration/login: fresh user registration reaches dashboard; wrong password shows an error; valid credentials work; logout ends the session and protected routes return to login.
- Learning: pre-test gates lessons; all three lesson completions persist after reload; post-test gates completion; a passing score issues an owner-only certificate; other accounts cannot open it.
- Profile: personal fields save and survive reload; unavailable upload is clearly disabled. Google profile can be preserved while editing personal fields.
- Admin: create draft; reject premature publishing; add/edit/delete/cancel video modules; add/remove/edit pre/post questions; publish, archive, and delete unused classes; article create/read/edit/delete works; duplicate slug preserves the draft.
- Authorization: ordinary accounts cannot open admin; forged registration `role: ADMIN` remains `USER`; invalid names are rejected at the server.
- Deletion assertions wait for a positive completion navigation before checking fresh database-backed rows. A temporary loading state is never counted as a successful deletion.

## Antislop Delivery Gate

Direction: professional Indonesian tax education portal. ENERGY 2 / RHYTHM 3 / MOTION 1. Reasons and tokens are in `DESIGN.md`.

| Rule              | Result and evidence                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 Color        | PASS: brand blue requested by the owner; semantic light/dark tokens, no decorative color gradients                                              |
| R-02 Copy         | PASS: source scan found no em dashes in authored UI                                                                                             |
| R-03 Mobile       | PASS: real browser overflow and menu checks at 390/768/1440; controls use 44-pixel targets                                                      |
| R-04 Icons        | PASS: search, books, playback, profile, theme and certificates use content-relevant shadcn/Lucide icons                                         |
| R-05 Composition  | PASS: split introduction, comparison course list, learning sequence, editorial rows, and compact footer follow content needs                    |
| R-06 Typography   | PASS: Plus Jakarta Sans supports readable Indonesian professional copy; rationale recorded                                                      |
| R-07 Background   | PASS: plain surfaces establish hierarchy without decorative grids or orbs                                                                       |
| R-08 Arrows       | PASS: arrows identify navigation/external destinations rather than decorate every control                                                       |
| R-09 Badges       | PASS: badges communicate actual course level or publication state                                                                               |
| R-10 Glass        | PASS: no stacked glass surfaces                                                                                                                 |
| R-11 Radius       | PASS: shared radius scale distinguishes controls, cards and overlays                                                                            |
| R-12 Shadows      | PASS: selective overlay/annotation elevation, not universal floating cards                                                                      |
| R-13 Glow         | PASS: no decorative glow                                                                                                                        |
| R-14 Cards        | PASS: course cards support comparison; articles and learning steps use different compositions                                                   |
| R-15 Actions      | PASS: labels identify learning, saving, enrollment, printing, or deletion                                                                       |
| R-16 Language     | PASS: direct Indonesian copy and explicitly requested lorem ipsum; no unsupported marketing buzzwords                                           |
| R-17 Numbers      | PASS: counts come from PostgreSQL; sample course metadata is labelled as example content                                                        |
| R-18 Testimonials | PASS: no fabricated testimonials                                                                                                                |
| R-19 Motion       | PASS: interaction feedback only, with reduced-motion support                                                                                    |
| R-20 Identity     | PASS: Taxedco blue, typographic wordmark, professional photography and editorial learning composition                                           |
| R-21 Theme        | PASS: light default and working persistent light/dark toggle                                                                                    |
| R-22 Imagery      | PASS: requested downloaded business stock; sources recorded in `public/assets/SOURCES.md`                                                       |
| R-23 Assets       | PASS: owner authorized business photos; wordmark is text; user avatars use initials or supplied Google/profile images                           |
| R-24 Navigation   | PASS: routes and anchors exist; public destinations also pass production HTTP smoke                                                             |
| R-25 Contrast     | PASS: measured opaque token pairs exceed AA: light body13.98, light muted5.41, blue button6.38, dark body15.65, dark muted7.66, dark button8.66 |
| R-26 Behavior     | PASS: real click-throughs cover navigation, forms, tests, menus, themes and CRUD; unavailable upload is explicitly disabled                     |
| R-27 States       | PASS: loading skeletons, new learner empty states, form validation and route error boundaries are implemented                                   |
| R-28 FAQ          | PASS: no invented FAQ                                                                                                                           |
| R-29 Palette      | PASS: blue/navy and neutral surfaces use shared tokens                                                                                          |
| R-30 Originality  | PASS: owner references inform architecture; Taxedco composition and shadcn system are implemented independently                                 |
| R-31 Reasons      | PASS: major decisions are explained in `DESIGN.md`                                                                                              |
| R-32 Keyboard     | PASS: keyboard command search, Escape, native forms and Radix focus handling; visible focus styling retained                                    |
| R-33 Source       | PASS: features live in source files; no runtime source/CSS patch scripts                                                                        |
| R-34 Both themes  | PASS: screenshot and browser persistence/overflow checks in both modes; certificate retains an intentional print-paper surface                  |
| R-35 Execution    | PASS: build, real browser journeys, independent production smoke, and persisted database results verified                                       |
| R-36 Claims       | PASS: no invented certification, security, performance or customer claims                                                                       |
| R-37 Direction    | PASS: owner supplied references/blue branding; design read and dials recorded before generation                                                 |
| R-38 Examples     | PASS: courses, articles, tests and certificates are visibly example content                                                                     |
| R-39 Semantics    | PASS: Indonesian document language, titles, landmarks, labels, button/link semantics, image alternatives, cursor/focus/reduced-motion rules     |
| R-40 Loading      | PASS: image/video/iframe space is reserved; hero has priority loading; no invented Lighthouse/Web Vitals results                                |

Liveliness PASS: one main focal point per screen, structural whitespace, restrained blue accent, repeated Taxedco typography and varied content rhythm. Craftsmanship PASS: complete core flows, persisted state, both themes, mobile checks and honest placeholder/service boundaries.

## Practical limits

Cloudinary upload and cleanup of owned QA assets are verified. Removing content records does not automatically remove shared Cloudinary files; general media retention remains manual. Search remains a labelled local sample. Email verification/reset, payment, production deployment, load testing, and public professional certification are outside this milestone. Lighthouse/Web Vitals and a full assistive-technology audit were not measured. The checks observe this repository, local application processes and the named service results; they do not certify global filesystem or third-party package internals.

Temporary screenshots, trace output, production smoke details and the sample certificate PDF remain under `.local/qa`; they are not committed. Repeatable test code is committed.
