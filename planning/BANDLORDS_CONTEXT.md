# BandLords — Codex project handoff

This is a consolidated handoff of the product-planning conversation, not a verbatim chat export. No implementation has begun. Continue planning before coding.

## Founder requirements (confirmed)
- Build a commercial startup, an interconnected Indian rock and metal ecosystem, including subgenres.
- Fan-first experience; bands and musicians are the other initial audience. Defer organiser portal.
- Fans discover local bands and gigs, explore detailed band histories and discographies inspired by Metal Archives, listen via music links, attend gigs and support artists through merchandise.
- AI song recommendations based on locality and taste, prioritising Indian artists. Personalised daily band and song, with factual trivia.
- Merchandise has two entry points: a band's Buy Our Merch section and a dedicated store filterable by band, region and genre. Both use one catalogue.
- MVP includes musician profiles, band profiles, recruitment, event discovery, social network, band management and AI recommendations, plus fan discovery, archives and merch.
- Earlier established preferences: Next.js/React, JavaScript, plain CSS or CSS Modules, Node.js/Express backend; dark eerie brutalist design. Avoid duplicating instrument trading, which belongs to separate ReGEAR project.

## Product vision
Discover the underground. Connect with the scene. Support the artists.
Fan discovery drives audience growth; artists supply music metadata, gigs, merchandise and community content. Inspirations: Metal Archives (structured catalogue), Spotify (recommendations), Bandcamp (artist support), Bandsintown (gigs), Last.fm (taste profiles). Build an original catalogue, not a copy of these services.

## Fan experience
### Home
Personalised editorial music magazine, not a generic social feed. Daily band, daily song, verified trivia, explanation of recommendations, local radar, emerging artists, new releases, nearby gigs, merch drops, followed artist updates, community highlights, historical music moments.
### Archives
Public SEO-friendly band pages with name, slug, logo, photos, biography, origin city/state/country, formation year, active years, status, genres/subgenres, influences, lyrical themes/languages, labels, current/former/session/live members and membership dates, achievements, gig history, trivia, related artists, media, official links and booking contact. Tabs: overview, discography, lineup, gigs, merch, trivia. Follow and listen actions.
Release pages: albums, EPs, singles, demos, splits; cover art, date, label, credits, studio, artwork credits, ordered tracklist, reviews, trivia and related releases. Track entries: duration, credits, tags, authorised listening links. Preserve history rather than deleting former members. Model tracks and release-track associations to support multiple releases.
Community contributions: submit missing bands/releases/corrections with sources; moderation, revision history, verified artist claims, duplicate detection and disputes.
### Discover
Search bands, tracks, releases, musicians and gigs. Filters: city/state, radius, genre, activity, formation year, release activity, independent/signed, vocal style, language, upcoming gigs. Regional scene pages for Bangalore, Delhi NCR, Mumbai, Pune, Kolkata, Chennai, Hyderabad, Kochi, Shillong, Guwahati and others. Genre pages with history, characteristics, bands, essential releases and gigs. Taxonomy supports overlapping genres and multiple parents. Rock: progressive, hard, alternative, psychedelic, punk, post-rock, grunge, fusion. Metal: heavy, progressive, death, black, thrash, doom, metalcore, deathcore, folk, symphonic, technical/melodic/brutal death and others.
### Fan library and social
Follow bands/musicians, save songs/albums/gigs, favourites, collections, ratings, reviews, discovery history. Social posts, artist announcements, performance clips, comments, likes, bookmarks and sharing. Later: communities, messaging, annual discovery recap.
### Gigs
Nearby gigs, calendar, followed-artist alerts, genre/date/city filters, festival lineups, going/interested, bookmarks, official ticket links and attendance history. Event pages: poster, date, venue, lineup, price, age restrictions, official source, description. Competitions additionally include deadlines, fees, eligibility, prize pool and rules. Initial supply: band submissions, admin curation, community submissions and permitted sources. Later: organiser claims/dashboard and verified poster extraction.
### Merchandise
Unified catalogue accessible via band profile and dedicated store. Categories: shirts, hoodies, patches, pins, vinyl, CDs, cassettes, posters, collectibles. Filters: band, genre, region, category, price. Artist listings, photos, variants, stock and wishlist. Proposed MVP: official purchase links rather than native checkout. Later: cart, payments, shipping, fulfilment, returns, reviews, seller onboarding, payouts and commissions. Evaluate Razorpay/Shiprocket later; no provider selected.

## AI recommendation system
Onboarding: city, genres, favourite artists/albums/tracks, heaviness 1–10, clean/harsh/both vocals, languages, locality preference. Learn from follows, saves, ratings, searches, skips and viewed releases; explicit feedback and privacy controls.
Initial weighted content-based ranking proposal: genre similarity 35%, geographic proximity 25%, artist similarity 20%, underground discovery 15%, freshness 5%. These are unvalidated starting weights. Use Indian catalogue candidates, diversity, avoid repetitive daily picks, explain recommendations, fallback for sparse local data. Daily recommendations should remain stable for the day. Trivia must be sourced and verified; AI may summarise but never fabricate.
Evolution: content-based baseline, embeddings/cosine similarity, collaborative filtering once sufficient interactions exist, hybrid ranking, learning-to-rank and evaluation. Natural language search examples: Indian bands like Opeth, technical death metal from Bangalore, prog with clean vocals and odd time signatures. Evaluate relevance, diversity, local coverage, saves and listening-link clicks. Do not assume streaming metadata is licensed for ML training.

## Artist ecosystem
Artist portal: manage public profile, releases, lineup, gigs, merchandise, announcements, recruitment, audience analytics (followers, profile visits, track and merch link clicks).
Musician profile: instruments, experience, skills, genres, influences, previous/current bands, recordings, achievements, availability and location. Recruitment in both directions (band seeks musician, musician seeks band), session/live performers and collaborations. Listings include commitment, skill, genre, location, rehearsal frequency, compensation; applications, shortlisting and auditions.
Band HQ private workspace: MVP rehearsals, attendance/availability, setlists with ordered songs and notes, tasks/deadlines, member management. Later finances, expense splits, resources/tabs/backing tracks, gear inventory, performance history, technical riders, stage plots, EPK and booking management.
Permissions: guests browse public pages; fans personalise, follow, review, contribute; musicians add professional profiles and apply; band owners/managers manage their own band; members access authorised private workspace features. Roles additive, users can belong to multiple bands. Admin and archive moderator roles. Enforce object-level access on server.

## Navigation
Home; Discover; Archives; Gigs; Merch; Community; Musicians; My Library; Artist Portal; Settings. Separate admin interface. Public archive pages accessible without login.

## Proposed technical architecture (not yet approved)
Next.js React frontend, JavaScript, CSS Modules/plain CSS; Express REST API modular monolith; PostgreSQL + Prisma; PostGIS for radius queries, pgvector for embeddings; PostgreSQL full-text search initially, Meilisearch later if needed. Python/FastAPI ML service with scikit-learn, NumPy, Pandas when justified. Cloudinary media; Redis/BullMQ background jobs when needed; Socket.IO later; secure cookie sessions or JWT (choose explicitly), Google OAuth optional; OpenAPI; Jest/Supertest/Playwright; Docker; GitHub Actions. Hosting candidates: Vercel, Render/Railway, Neon/Supabase. Verify compatibility, costs and deployment choices before locking.
Database domains: User, Session, Role, Preference; Band, Release, Track, Genre, Label, Credit; Musician, BandMembership, Influence, SimilarArtist; City, State, Location; Follow, Favourite, Collection, Rating, Review; TasteProfile, Embedding, Recommendation, Interaction; Event, Venue, EventArtist, EventBookmark; Product, Variant, Seller, Wishlist; Post, Comment, Reaction, Report; Listing, Application, Audition; Rehearsal, Setlist, Task, BandResource; Contribution, Revision, Source, Verification. Final ERD and constraints still needed.
Playback proposal: authorised Spotify/YouTube embeds and official Bandcamp/listening links, not native copyrighted audio hosting. Respect metadata licensing, attribution, privacy, platform terms and artist rights.
Design: dark eerie editorial brutalism; background #090909, surface #161616, border #292929, accent #991B1B, text #E5E5E5. Strong typography, sharp layouts, restrained animations, accessible contrast, responsive mobile-first fan experience. Palette is provisional.

## Roadmap (proposed 16 weeks, not a commitment)
P0 fan alpha: auth/onboarding, archives/discography/tracks, regional/genre search, AI daily picks/trivia, fan library/follows, gigs, merch catalogue, artist claiming and moderation.
P1 broader MVP: musician profiles/recruitment, social, basic Band HQ, artist analytics.
P2: native checkout, advanced HQ, messaging, organiser dashboard, ticketing, venue/studio bookings.
Weeks 1–4: PRD, user journeys, UI/UX, ERD, API contracts, repo, auth and onboarding.
Weeks 5–7: archives, releases, tracks, scene/genre pages, search, library.
Weeks 8–10: recommendations, daily picks, trivia, gigs and merch; fan alpha.
Weeks 11–14: artist portal, musician profiles, recruitment, social, analytics, Band HQ.
Weeks 15–16: security, moderation, performance, accessibility, SEO, testing, deployment, beta.
Data acquisition parallel to engineering: proposed targets 200+ Indian bands, 500+ releases, 2,000+ tracks, 30+ genres, 10+ scenes, 25+ claimed profiles. These are targets, not existing data. Artist submissions and authorised metadata with provenance. Chrysalis can be a pilot profile with permission.
Business model later: merch commissions, premium analytics/HQ, EPK, labelled promotions, ticketing, organiser subscriptions. Keep core discovery free; no hidden paid ranking.

## Next action for Codex
Do not generate the entire application in one pass. First create a detailed fan-side PRD with page-by-page requirements, states, filters, user flows and acceptance criteria. Then artist PRD, sitemap, role matrix, UI design system, ERD, API contracts, AI design, data acquisition, security/moderation, repo structure and milestones. Review each with founder before implementation. Inspect existing repository if one exists; do not overwrite work. Build in small tested vertical slices.

## Open decisions
Catalogue-first vs native commerce in MVP; external playback vs native streaming; PostgreSQL vs alternatives; exact authentication approach; 16-week estimate; hosting/budget; initial data sources and licences; catalogue verification rules; ranking weights; precise fan and artist page designs. Organiser section deferred by founder. All example UI analytics, artist recommendations and catalogue targets discussed were illustrative, not live data.
