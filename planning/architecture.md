# BandLords launch architecture

**Founder review draft**

## Confirmed launch decisions

- Guests can browse public content. Sign-in is required for account actions and access to artist and workspace tools.
- Offer one-time email codes and **Sign in with Google** at launch. A person uses one BandLords account for fan activity and any musician, band, or moderation roles. Identity linking, recovery, and the provider choice require technical review.
- Staff review **Host Your Band** requests manually. Each band can have at most one active Band Manager at launch. Permissions are scoped to individual bands. Invited HQ members can create rehearsals and setlists within their workspace.
- PostgreSQL is approved as the primary launch database. Prisma, hosting, and search remain separate decisions.
- The frontend uses Next.js, React, TypeScript, and Tailwind CSS. The backend uses Node.js, Express, and TypeScript.
- Launch as a personal, non-commercial project on eligible free tiers. Use Vercel Hobby and its default site URL for the frontend. Review hosting when BandLords moves to commercial operation.

## Proposed baseline

| Layer | Proposal | Decision before implementation |
| --- | --- | --- |
| Web | Use the approved Next.js, React, TypeScript, and Tailwind CSS stack. Render public archive and discovery pages for direct links and SEO. | Check compatible versions and deployment configuration. |
| Application API | Use the approved Node.js, Express, and TypeScript stack. Propose one modular REST application organised around catalogue, accounts, events, merchandise, discovery, community, recruitment, and Band HQ. | Finalise contracts and how public web traffic connects to the backend. |
| Data | Use the approved PostgreSQL database. Evaluate Prisma for application access and migrations. Start with the [conceptual data model](data-model.md) and [launch ERD draft](erd.md). | Choose the ORM and database host. Design search and filters for All India, state or union territory, and city. Exact radius is post-launch. |
| Authentication | Compare managed identity with an application-managed integration. Use a shared server-side notion of accounts and sessions for both approved sign-in methods. | Choose provider, email delivery, session design, and account linking and recovery behaviour. |
| Recommendations | Run the first content-based ranker inside the backend. Store daily selections and reason inputs in the primary database. | Define catalogue scoring inputs, day boundary, and privacy controls. Evaluate a separate service after the baseline is measurable. |
| Media | Store BandLords-managed images in a media or object storage service. Use authorised Spotify and YouTube embeds and links for playback. | Choose providers and define upload, permissions, and attribution requirements. |
| Hosting and operations | Evaluate the [free-tier shortlist](hosting.md) against the launch workload. | Confirm expected usage, service terms, deployment environments, backup and restore expectations, and who operates each service. |

## First contracts to specify

The [API contract draft](api-contracts.md) covers the first routes, access boundaries, and workflow expectations.

- Public band, release, track, gig, merch, and location discovery endpoints.
- Account and preference flows, including sign-in callbacks, the return path to an interrupted action, and account recovery.
- Band request submission and manual review, manager assignment, and band-scoped mutations.
- Source and revision handling, publication of unclaimed band pages, and visibility for private records.

Architecture and provider selection are planning work. No implementation starts before planning sign-off.
