# Biblibox presentation redesign

## Token map
Use ink #07070A, raised surface #101014, bone #EDE6D9, muted #9A948A and crimson #B5303F. Define equivalent light colours, glass opacity, hairlines, shadows, radii 14/20/28, an 8px spacing scale, durations 150/250/400/600ms and shared easing in a dedicated stylesheet with Tailwind v4 theme mappings.

## Component inventory
Reuse Poster, PosterLink, PosterRail, ArchiveShell, SearchPalette, ThemeSwitch, SubmitButton and the existing form components. Add shared GlassPanel, GlassButton, Pill, Stat, SectionHeader, PageShell and Sheet only where a page consumes them. Consolidate duplicate global overrides as each surface migrates.

## Pages
- Home and guest journal. Poster stack, consistent headings, watch history, pick state and glass sections.
- Library. Responsive filter toolbar with expanded filters, aligned compact list and responsive poster grid.
- Search. Accessible command dialog, recent queries and intentional empty/loading/error presentations.
- Title and profile. Existing cached palette, artwork transition and accessible readable overlays.
- Shelves. Shared panels, preserved organization controls and public sharing.
- Insights and stats. Responsive heatmap, stat grid, goal presentation and accessible chart labels.
- Settings and import. Shared left-aligned container, profile/data/danger sections and desktop section links.
- Auth, onboarding, recap, sharing, informational and error routes. Consistent type, controls and surfaces.

## Motion and accessibility
Use Motion for interactive transitions, native view transitions where supported, and CSS for ambient effects. Disable pointer effects on touch and replace movement with fades for reduced motion. Pause ambient effects while hidden. Keep focus management, labels, 44px targets and contrast verification.

## Verification and commits
Commit tokens, shell, pages, motion and polish separately after lint, typecheck, unit tests and production build. Check 360/390/768/1024/1440/1920 widths. Capture every available route at 390 and 1440 in both themes, inspect images, run accessibility and reduced-motion checks. Record authenticated-route coverage separately when session access is available.

## Scope constraint to resolve
The requested trending suggestions require an additional source of data on Search. The hard rule forbids data-fetching changes. Reusing existing cached palette fields is allowed, but extending palette fetching also requires resolving that constraint. Confirm whether narrowly scoped read-only presentation data is permitted before implementing those parts.
