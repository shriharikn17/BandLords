# BandLords planning

Start with the [founder handoff](BANDLORDS_CONTEXT.md). The documents below incorporate later decisions from founder review. The first archive slice is underway. See the [implementation roadmap](implementation-roadmap.md) for progress and remaining launch work.

## Confirmed launch decisions

- One release for fans, musicians, and bands, including the fan experience, social features, recruitment, artist tools, basic Band HQ, and basic artist analytics.
- India-wide browsing with state or union territory and city filters. Exact radius is post-launch. Band of the Day leads mobile Home. The mobile bar is Home, Discover, Gigs, Library, and More. Merch is in More.
- Skippable onboarding asks for location, preferred genres, and favourite artists. Recommendations are taste-first by default with an optional Local first preference.
- The BandLords team seeds and publishes sourced profiles. Bands request access through **Host Your Band** and manual review, with one active Band Manager per band at launch. Approved managers publish current information and new releases. Historical corrections and disputes go through review.
- Invited HQ members can create rehearsals and setlists. Recruitment applications and shortlisting happen in BandLords, followed by mutual contact sharing for auditions outside the app.
- The full merchandise catalogue is visible. Listings link to the band’s merch website or a BandLords **Coming Soon** page. Buy buttons and BandLords checkout are post-launch. Playback uses authorised Spotify and YouTube embeds and official links.
- One-time email codes and Google sign-in. Next.js, React, and Tailwind CSS for the frontend. Node.js and Express for the API. TypeScript across both, with PostgreSQL for primary storage.
- Launch as a personal, non-commercial project on eligible free tiers. Use Vercel Hobby and its assigned site address for the frontend. See the [hosting plan](hosting.md).

## Planning documents

| Area | Documents |
| --- | --- |
| Requirements and permissions | [Fan PRD](fan-prd.md), [Artist PRD](artist-prd.md), [Role matrix](role-matrix.md) |
| User experience | [Sitemap](sitemap.md), [Mobile Home and onboarding](fan-home-ux.md), [Design system](design-system.md) |
| Data and system design | [Architecture](architecture.md), [Data model](data-model.md), [ERD](erd.md), [API contracts](api-contracts.md), [Hosting](hosting.md) |
| Catalogue and recommendations | [Seed plan](catalogue-seed-plan.md), [Recommendation spec](recommendations.md) |
| Delivery | [Implementation roadmap](implementation-roadmap.md) |

## Remaining planning and launch checks

- Review the written requirements for the main fan, musician, and band screens. Skip wireframes and use the [design system](design-system.md) and Impeccable guidance to review the rendered interfaces once implementation is approved.
- Resolve permissions and moderation cases, including manager recovery, Band HQ changes to another member’s work, and community visibility and reports.
- Estimate launch usage and check it against the free-tier shortlist. Validate an email sender and provider fit. Choose ORM and migration tooling, then finalise the physical ERD and API payloads.
- Sample the seed workflow to estimate catalogue coverage and confirm launch targets and featured scenes.
- Approve the launch checks and milestone schedule with actual staffing and scope.
