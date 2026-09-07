# BandLords implementation roadmap

**Founder review draft**

The milestones sequence implementation for one public launch serving fans, musicians, and bands. Internal milestone demos are for review. Coding starts after the pre-development planning review. The 16-week handoff estimate needs a scope and staffing check before it becomes a schedule.

| Milestone | Work | Exit criteria |
| --- | --- | --- |
| 0. Planning sign-off | Review the fan and artist PRDs, written screen specs and design direction, role matrix, ERD and API contracts, [free-tier hosting plan](hosting.md), recommendations, moderation, and source plan. | Launch scope and acceptance criteria are agreed. Launch usage has been estimated against provider limits. Foundational decisions and unresolved risks have owners. |
| 1. Accounts, catalogue, and review | Establish accounts, one-time email codes, Google sign-in, and per-band permissions. Build public band, release, and track pages, catalogue administration, the manual Host Your Band form and review queue, sources, and revision history. Start seeding in parallel. | Both sign-in methods work. The team can publish a sourced profile before it is claimed. Approved claims assign the band’s single manager. Guests can browse a linked band, release, and track. |
| 2. Fan discovery and support | Build India-wide and city discovery, search and filters, onboarding, Home with Band of the Day first, recommendations and trivia, follows and library, gigs, and the shared merch catalogue. | A fan can complete or skip onboarding, find an artist, listen via Spotify or YouTube, save a gig, and open either the band’s merch website or the BandLords Coming Soon page. |
| 3. Artist and community workflows | Add artist self-service, musician profiles, recruitment with consent-based contact exchange, social and reports, basic Band HQ, and basic artist analytics. | A manager can publish current information. A musician can apply and exchange contacts after shortlisting. An invited HQ member can create a rehearsal and setlist. |
| 4. Shared launch | Test cross-role access, moderate sample reports, verify links and content coverage, and check performance, accessibility, SEO, deployment and recovery. | The fan, musician, and band journeys pass. Launch content and review queues are staffed, and the team can maintain the catalogue and support users. |
| Post-launch | BandLords-hosted merch checkout and payments for opting-in bands. Multiple managers per band. Review the remaining roadmap after launch. | Each feature gets its own requirements, release checks, and operating plan. |

## Approved development stack

Next.js, React, TypeScript, and Tailwind CSS for the frontend. Node.js, Express, and TypeScript for the API. PostgreSQL as the primary data store. Confirm versions, deployment, authentication and email providers, migration tooling, and recovery expectations during planning sign-off.

## Implementation started

The first local slice covers the public archive, basic band search and location filters, band and release pages, and canonical tracks with release-specific placements. The demo catalogue uses fictional local records. The next milestone work includes accounts, band claims, and sourced catalogue administration.

## Parallel catalogue work

Start with a sample of band and release records to estimate research and review time. Track source evidence, media permissions, listening-link coverage, and upcoming gig coverage. Use the sample to set catalogue targets and choose which city and genre pages to feature.
