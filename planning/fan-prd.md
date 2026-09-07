# BandLords fan experience

**Founder review draft · December 2026**

BandLords is a commercial, fan-first ecosystem for Indian rock and metal. A fan should be able to discover an artist, understand their place in the scene, find something to listen to, and take the next step by following the artist, attending a gig, or buying merchandise.

The [founder handoff](BANDLORDS_CONTEXT.md) is the foundational product reference. The confirmed scope below incorporates the founder’s subsequent launch, merchandise, and playback decisions. Detailed page behavior and defaults remain proposals for review.

## Scope and release boundaries

**Confirmed**

- Indian rock and metal discovery across regions and subgenres. Public, search-engine-friendly archives cover band histories, lineups, releases, and tracks.
- Fans can browse bands and gigs across India from day one and filter by state or union territory, or by city. A selected city can inform nearby recommendations. Exact-distance filtering is post-launch.
- Launch sign-in supports one-time email codes and Sign in with Google. Public browsing is available to guests.
- The BandLords team seeds the archive and publishes sourced profiles before bands claim them. Representatives can claim published pages through **Host Your Band**, and fans can submit sourced additions and corrections for review.
- Personalised song recommendations use locality and taste, prioritise Indian artists, and include a daily band and song with factual trivia.
- Daily picks are taste-first by default, with proximity favouring similarly relevant artists. Fans can choose **Local first** to prioritise their scene. Label nationwide picks when local matches are limited.
- Fans can discover gigs and support artists through merchandise. Band pages and the dedicated store use one catalogue. The store supports band, region, and genre filters.
- Fans are the primary audience. Bands and musicians are part of the initial audience. The broader MVP includes musician profiles, recruitment, social networking, artist management, and Band HQ alongside the fan features.
- The first release is available to fans, musicians, and bands. It includes the fan experience and the broader MVP capabilities, subject to the relevant account and band permissions.
- The first release operates as a personal, non-commercial project. The commercial product remains a longer-term goal.
- The full merch catalogue is visible at launch. Each listing links to the band’s chosen merch website or to a BandLords **Coming Soon** page. Buy buttons, BandLords checkout, and payments are post-launch.
- Playback uses authorised Spotify and YouTube embeds and official Spotify and YouTube links.
- The organiser portal is deferred. Instrument trading belongs to ReGEAR.
- Fan home has an editorial character. The established visual direction is dark, eerie brutalism.

**Release planning**

- **First release · fan experience.** Public archives, discovery, taste onboarding, daily picks and trivia, follows and saves, gigs, and the shared merch catalogue. A small group of artists and moderators can supply and correct catalogue records. Catalogue supply, moderation, and provenance are launch dependencies.
- **First release · artist and community experience.** Artist self-service and claims, musician profiles and recruitment, social features, basic private Band HQ, and basic artist analytics. Fans, musicians, and bands get access in the same launch, with permissions based on their roles.
- **Post-launch** introduces BandLords-hosted sales and payments for bands that opt in. Messaging, dedicated communities, annual recap, organiser tools, and advanced HQ remain later candidates.

## Priority journeys

| Journey | Proposed flow | Acceptance check |
| --- | --- | --- |
| A fan arrives from search | Open a public band page → read the overview → open a release → choose an official listening destination | Public pages and listening destinations work without an account. An unavailable link leaves the track and its credits readable. |
| A fan wants music from their scene | Choose a city or All India, pick genres, and optionally select favourite artists → open Home → see a daily song and band → save or follow | Home explains the geographic relationship to each pick. A wider fallback is labelled and changing location updates discovery and future daily picks. |
| A fan looks for a specific sound | Search from Discover → combine a city, genre and vocal style → open a result → return to the result list | Filters, sort, and result type survive navigation and can be shared by URL. A zero-result view lets the fan broaden individual filters. |
| A fan wants a gig this weekend | Filter Gigs by date, city and genre → inspect the lineup and venue → mark Interested or open the official ticket link | Date and time are clear in the venue’s local time. Cancelled events remain findable from a fan’s saved items with a visible status. |
| A fan wants a band shirt | Open a band’s merch tab or filter the store by band → open a product → visit the band’s merch website or open the BandLords **Coming Soon** page | Both routes use the same listing and destination. External links identify the band’s website. |
| A fan finds an archive error | Choose Suggest a correction → identify the entry and add a source → submit → check status | The fan sees a submission receipt and status. The public entry changes only after approval and the revision remains traceable. |

## Page requirements

### Fan home and onboarding

- Visitors see public editorial content, Indian artist discovery, and a city selector. Sign-in gates personal actions such as following, saving, and contributing. Offer a one-time email code and Sign in with Google. After sign-in, return fans to the original page and resume the action where practical.
- During launch onboarding, ask for a city or **All India**, preferred genres, and favourite artists. Keep the setup skippable. Offer advanced preferences such as favourite albums and tracks, heaviness, vocals, listening languages, and Local first in Settings. Ask for a city manually before offering device location as an optional shortcut.
- Lead with Band of the Day on mobile Home, followed by Song of the Day. Include brief reasons and sourced trivia when available. Other Home modules include local radar, emerging artists and releases, gigs, merch drops, and followed artists. See the [Home layout draft](fan-home-ux.md) for proposed ordering below the daily picks.
- Support signed-out, just-onboarded, returning, and sparse-local-data views. Show an India-wide fallback with a clear label when local candidates are thin. Omit the trivia block if there is no verified fact. Keep daily picks stable across reloads for a fan’s local day. See the [recommendation spec](recommendations.md) for proposed day-boundary and replacement behavior.

**Acceptance** A new fan can reach music from Home with every optional onboarding field blank. A repeat visit on the same day keeps the same valid daily selections. Each displayed trivia item links to its source.

### Discover, Archives, and scene and genre pages

- Discover searches bands, tracks, releases, musicians, and gigs. Results have a clear identity, canonical link, and useful context such as city, genre, or release year.
- Launch with All India, state or union territory, and city for geographic browsing. Review launch placement of genre, activity, formation year, release activity, independent/signed status, vocal style, language, and upcoming gigs filters against metadata coverage. Expose filters only on relevant result types.
- Archives supports indexable browsing by artist and release. Scene pages connect regional artists, releases, and upcoming gigs. Genre pages include a brief history, characteristics, artists, essential releases, and gigs. Multi-parent and overlapping genres can lead to the same canonical artist, release, or genre page.
- Include browse, results, loading, zero-results, and retry states. Show alternative scene or nationwide links where a city or genre has little coverage.

**Acceptance** A fan can share a filtered result URL and open it in a fresh browser with the same filters. A band tagged in multiple genres appears once per result set. Filter zeroes and service errors present different recovery actions.

### Band, release, and track pages

- The band overview includes identity, logo and photos, biography, origin, formation and activity, status, genres, influences, themes, languages, labels, achievements, related artists, links, and an artist-approved public booking contact when supplied. Surface Follow and Listen near the band identity.
- Provide Overview, Discography, Lineup, Gigs, Merch, and Trivia tabs. Lineup preserves current, former, session, and live memberships with dates or date precision when known. Gigs include upcoming shows and past appearances. Trivia exposes source links.
- Support albums, EPs, singles, demos, and splits. Release pages include cover art, dates, label, studio and credits, ordered tracks, related releases, sourced trivia, and reviews when enabled. Track detail includes duration, credits, tags, release appearances, and authorised listening routes where available.
- Distinguish unknown dates and fields from known values. Missing artwork gets a neutral placeholder. Empty tabs explain the gap and provide a contribution action where appropriate. Show authorised Spotify and YouTube embeds where available, alongside official platform links. If a track has no eligible listening destination, keep its credits and release appearances available.

**Acceptance** One track can appear on several releases without losing release-specific track order. A former member remains visible after leaving. For a renamed band, the previous public URL still lands on the canonical page.

### Gigs and competitions

- Show listings across India or filter by state or union territory, city, date, genre, and followed artist. Provide a calendar view. Event details include poster, local date and time, venue, lineup, price and age restrictions when known, description, and official source. Festival lineups distinguish known dates or stages where supplied. Competition details include deadlines, eligibility, entry fee, prize pool, and rules.
- Support Interested, Going, bookmarks, and past events in the fan’s library. Proposed attendance history distinguishes events marked Going from events the fan has confirmed attending. Treat followed-artist notifications as a product requirement with channel, cadence, and MVP placement still to review.
- Surface postponed, rescheduled, cancelled, past, and sold-out states when reported by an official source or verified submission. Label unknown prices and missing ticket links. Preserve saved-event access through schedule changes.

**Acceptance** A cancelled event is absent from default upcoming results and remains visible to fans who saved it. A festival with several performing bands appears once in the listing and is reachable from each band. A competition exposes its application deadline independently of its event date.

### Merch store and band merch

- A band’s Buy Our Merch entry and the main store open the same catalogue. Support band, region, genre, category, and price filters. Categories include apparel, patches, pins, physical music, posters, and collectibles.
- Product detail shows band, seller or destination, photos, variant options, listed price and currency when available, and availability. Wishlist items retain their links and show current listing status. Mark externally sourced stock as unconfirmed where BandLords has no reliable update.
- At launch, use a standard **Visit band merch site** link for external destinations. For future BandLords sales, use a **Coming Soon** link to an internal placeholder page. Keep both states visible in both catalogue entry points. Stock and listing availability are separate from the destination.

**Acceptance** Editing one listing updates both entry points. The band, region, and genre filters can apply together. The **Coming Soon** link opens the BandLords placeholder. An external listing opens the site chosen by the band. Both states launch without a Buy button or BandLords checkout.

### Library, social, and settings

- The library groups followed bands and musicians, saved songs and releases, gigs, favourites, collections, and discovery history. The proposed launch library prioritises follows and saves. Collections, ratings, and reviews require explicit placement in the release plan.
- Community supports posts, artist announcements, performance clips, comments, likes, bookmarks, and sharing. Specify clip sourcing, submission, reports, and moderation in the broader MVP review.
- Settings includes editable taste and location preferences, recommendation feedback, and privacy and notification controls. Define tracking, retention, and account controls before sign-off. User-facing participation cues and history need explicit visibility rules.
- Provide empty and retry states. Saved content that has become private, withdrawn, or merged should respect access controls and offer a clear route to remove the saved entry or find a public replacement when available.

**Acceptance** A fan can save and remove the same item from its detail page and the library with a consistent result. Saving one track from two release pages creates a single library item. Settings changes are reflected in subsequent eligible recommendations.

### Contributions and archive trust

- A signed-in fan can submit a missing band or release and propose a correction with supporting sources. Search for likely matches before submission and allow continuation when candidates are distinct. Explain outcomes in a submission history with pending, changes requested, accepted, and declined states.
- Moderators review provenance, duplication, and contested facts. Publish accepted edits with a revision record. At launch, band representatives use **Host Your Band** to request a new band page or claim an existing one through a short form and manual review. Approved managers can publish new releases and current lineup changes directly, along with the band’s biography, links, gigs, announcements, and merchandise. Historical credits and disputed facts require moderator review with sources and revision history.

**Acceptance** A pending proposal cannot replace the public value. An approved revision can be traced to evidence and the prior value. A merged duplicate keeps its old link resolvable.

## UI and quality checks

- Use a mobile-first editorial layout with sharp lines, strong headlines, and room for artwork. Tailwind CSS is approved. The [design system draft](design-system.md) covers the provisional palette and shared components. Test colour contrast in context and give focus states, controls, and event or listing status readable visual cues.
- Approved mobile navigation uses Home, Discover, Gigs, Library, and More. Merch is in More and remains accessible from Home and band pages. The [launch sitemap](sitemap.md) records the approved mobile navigation and proposed destination map. Validate the discoverability of Merch and Archives on the rendered interface.
- Give core pages meaningful loading, empty, failure, and restricted-action states. Support keyboard navigation, readable zoom, reduced motion, and touch-friendly controls. Keep archive pages indexable with canonical URLs and public content available to guests.
- Evaluate successful discovery through follows, saves, and listening-link clicks. Track catalogue coverage, recommendation diversity, geographic fallback frequency, and dead links. Set targets after examining the seed catalogue and deciding what interaction data BandLords will retain.

## Decisions for founder review

| Decision | Proposal | Consequence |
| --- | --- | --- |
| Seed coverage | Build an initial set of sourced artist and release pages, then size the launch catalogue after a sample batch. | Coverage determines which city and genre pages are ready to feature. The founding team’s ability to publish sourced profiles before claims is confirmed. |
| Featured scenes | Feature scenes with reliable catalogue and gig coverage. The initial city list remains open. | Featured placement and launch targets depend on artist access, source permissions, and coverage. India-wide browsing is confirmed. |

## Planning sequence before development

1. Review the detailed fan PRD. Resolve catalogue publishing and pilot coverage alongside the data plan.
2. Draft the artist, musician, and moderation PRDs. Map band claims, recruiting, social reports, and the Band HQ workspace. Review the sitemap, role matrix, and permissions.
3. Review written mobile and desktop screen specs, including navigation, page structure, visual direction, and accessible interaction states. Review rendered interfaces once implementation is approved.
4. Design the ERD and invariants, including track-to-release placement, historical memberships, genre relationships, canonical records, event lineups, and ownership. Review API contracts, recommendation and privacy design, analytics, moderation, and authorised data sources.
5. Use PostgreSQL as the primary database. Compare the remaining infrastructure, authentication provider, search, hosting and operating costs against the approved requirements. Sequence the first release and post-launch features into milestones with release criteria. The 16-week estimate and seed catalogue targets remain proposals from the handoff.

Development starts after founder review of the resulting planning package.
