# BandLords launch API contracts

**Planning draft. Route names, payloads, and pagination still need review.**

Use TypeScript for the web and API contract types. Plan runtime validation for incoming requests at the API boundary.

## Public discovery and catalogue

| Proposed route | Contract |
| --- | --- |
| `GET /api/home` | Return guest editorial picks, a short band directory, and city shortcuts. The initial rotation uses the India calendar date. Live song picks require an eligible official listening link. Demo responses are marked as fictional and excluded from indexing. |
| `GET /discover` | Search across supported public record types. Accept a result type, query, and compatible filters. Omit geographic filters for All India, or use a canonical state or union territory ID or a city ID. |
| `GET /bands/{slug}` | Return the public band profile, claim display status, and references to discography, lineup, gigs, and merch. Resolve recognised old slugs to the canonical record. |
| `GET /releases/{slug}` and `GET /tracks/{slug}` | Return release credits, ordered track placements, and official listening links where available. Allow a track to appear on several releases. |
| `GET /gigs` and `GET /gigs/{slug}` | List or show events, including date, state and city, lineups, availability and schedule status, and the official source. Preserve saved event links through cancellation or rescheduling. |
| `GET /merch` and `GET /merch/{slug}` | Read the shared catalogue. The band page requests the same catalogue with a band filter. Return either the band’s merch website or the BandLords Coming Soon destination. |

All India, state or union territory, and city are the launch geography modes for bands and gigs. Validate conflicting location inputs and exclude records from a specific city filter when their city is unknown. Recommendations may favour nearby scenes from a chosen city. The public browsing API has no launch radius parameter.

## Account, band, and moderation workflows

| Workflow | Contract |
| --- | --- |
| Sign-in and preferences | Support one-time email codes and Google sign-in. Update city or All India, genres, favourite artists, and Local first preference for the current account. Read daily picks with reason and source information where applicable. |
| Follows and saves | Set or clear the current account’s relationship to a canonical band, track, release, event, or listing as supported. Repeating the same action keeps one record. |
| Host Your Band | Submit an intake request for a new or existing band. Restricted staff actions record the review outcome and assign management access on approval. Enforce one active Band Manager across concurrent decisions. |
| Artist publishing and archive submissions | Accept direct updates for the assigned Band Manager on permitted fields and actions, including new releases and current lineup changes. Route historical corrections and disputed facts to review with sources and an attributable revision. |
| Recruitment | Create and close a listing, apply, shortlist, and record each party’s consent to share chosen contact details. Return contact details only after the consent condition is met and only to authorised participants. |
| Band HQ | List records and accept changes within the selected band workspace. Invited members can create rehearsals and setlists. Restrict other mutations to their approved permissions. |
| Community and reporting | Publish and moderate posts and comments under the author or approved band attribution. Restrict report details to the applicable moderation permissions. |

Define response shapes, stable error codes, pagination, and mutation retry rules before implementation. Include contract examples for guest access, incorrect band scope, record merges, and concurrent attempts to approve a claim.
