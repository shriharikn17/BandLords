# BandLords design system

**Confirmed visual direction for the app**

The founder-supplied desktop HTML reference is the visual foundation for every BandLords page, including future fan, musician, band, moderation, and HQ screens. The Home page implements it first. Tailwind CSS remains the styling framework. Skip wireframes and review rendered screens.

## Shared visual foundations

| Foundation | App-wide treatment |
| --- | --- |
| Colour | Use the reference's warm paper `#f4f4f2`, near-black ink `#0a0a0a`, and vivid red `#e8321e`. Use black or red panels for deliberate section emphasis, with readable text contrast. Neutral grey carries metadata, borders, and artwork fallbacks. |
| Typography | Use locally hosted Archivo throughout. Make headlines heavy, compact, and often uppercase. Use locally hosted JetBrains Mono for small labels, counters, and metadata. Give longer copy comfortable line height. |
| Navigation | Use the crown wordmark, uppercase text navigation, sharp rectangular actions, visible active state, and a black footer. Keep the approved full-product mobile tabs when those destinations are built. |
| Composition | Use strong alignment, generous editorial spacing, thin rules, large imagery, and purposeful paper, ink, and red sections. Dense lists should use rows and rules instead of repeated cards. Forms and private workspaces should retain the same typography, colours, geometry, and controls while prioritising task clarity. |
| Artwork | Let Band of the Day lead Home. Treat band photos, release covers, posters, and merch imagery as content. Use neutral fallbacks when artwork is absent. Keep text readable over imagery. |
| Interaction | Keep links and controls obvious with visible keyboard focus, readable states, and mobile tap targets. Use motion only when it helps feedback or navigation and respect reduced motion. |
| Implementation | Map these decisions to shared CSS and Tailwind tokens and reusable components. Apply them to every new route as it is built. Review each route in a browser at desktop and mobile sizes. |

The earlier dark-only palette and Barlow Condensed / DM Sans pairing are superseded by the founder's supplied design. Black sections remain part of the visual rhythm.

## Shared component states

- **Navigation and filters.** Use the approved mobile tabs. Keep the selected All India, state or union territory, or city visible on filtered screens. Include a clear reset action and an accessible filter summary.
- **Archive and artist cards.** Show the name, origin, genre, and a direct path to the full page. Give missing artwork a consistent placeholder. Make verified trivia sources accessible from the fact.
- **Merch listings.** Show a **Visit band merch site** link or a link to the BandLords **Coming Soon** page. Display stock availability separately.
- **Gig and workspace states.** Give cancelled or rescheduled gigs, pending claims, and recruitment statuses readable text. Provide loading, empty, and retry states for each main workflow.

## Design review

Use [Impeccable](https://github.com/pbakaus/impeccable) as a design guide, alongside its [design pattern catalogue](https://impeccable.style/slop/). Start with the user task and the written screen requirements. When rendered screens are available, review one workflow or component at a time.

- Apply Impeccable's critique approach to hierarchy, navigation, copy, and whether someone can complete the intended task. Start with Band of the Day, discovery filters, and Host Your Band.
- Apply its audit approach to contrast, focus, responsive behaviour, and loading. Check real catalogue content and edge cases such as long band names, missing art, and sparse local results.
- Use pattern findings to direct attention during review. Evaluate each finding against the approved BandLords visual direction and the needs of the screen.

- Keep colour and imagery grounded in actual band artwork, gig posters, and release covers. Use a neutral fallback for missing art. Skip decorative glows, frosted panels, busy image masks, and overlays that obscure the image.
- Give each screen a clear type hierarchy, readable metadata, and spacing suited to its content. Avoid wrapping every item in identical or nested cards. Keep typography, colour, and corners consistent with approved tokens.
- Write labels and descriptions around actions and information fans need. Cut redundant badges, section numbering, generic marketing copy, and repeated labels. Keep movement purposeful and respect reduced motion.
- On actual mobile and desktop screens, check long band names and titles, text scaling, contrast, keyboard focus, tap targets, clipped filters, and empty or missing-image states. Review Home, band and release pages, filtered discovery, merchandise, and Host Your Band as the first representative screens.
