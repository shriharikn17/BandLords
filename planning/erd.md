# BandLords launch ERD

**Logical draft for the approved PostgreSQL database**

[Conceptual data model](data-model.md) · [Role matrix](role-matrix.md) · [Architecture](architecture.md)

## Catalogue, identity, and band access

```mermaid
erDiagram
    ACCOUNT ||--o{ SIGN_IN_IDENTITY : uses
    ACCOUNT ||--o| MUSICIAN_PROFILE : creates
    ACCOUNT ||--o{ BAND_REQUEST : submits
    BAND o|--o{ BAND_REQUEST : receives
    ACCOUNT ||--o{ BAND_MANAGER_ASSIGNMENT : holds
    BAND ||--o{ BAND_MANAGER_ASSIGNMENT : records
    BAND ||--o{ HQ_ACCESS : grants
    ACCOUNT ||--o{ HQ_ACCESS : receives
    BAND ||--o{ LINEUP_MEMBERSHIP : records
    MUSICIAN_PROFILE o|--o{ LINEUP_MEMBERSHIP : matches
    BAND ||--o{ RELEASE_ARTIST : credited_on
    RELEASE ||--o{ RELEASE_ARTIST : credits
    RELEASE ||--o{ RELEASE_TRACK : contains
    TRACK ||--o{ RELEASE_TRACK : appears_on
    BAND ||--o{ BAND_GENRE : has
    GENRE ||--o{ BAND_GENRE : classifies
    GENRE ||--o{ GENRE_RELATIONSHIP : parent_of
    GENRE ||--o{ GENRE_RELATIONSHIP : child_of
```

- Preserve stable band, release, and track IDs. Proposed canonical routes can retain aliases after renames or merges. A release can credit multiple bands, including a split. A track placement stores disc and position within its release.
- A lineup entry can name a musician who has no account. Link it to a musician profile when the match is verified. Preserve historical dates and distinguish unknown, partial, and exact dates.
- Manager assignments store a start and end. Enforce at most one active assignment per band at launch and update a handover as one operation. An HQ invitation grants only the workspace access specified for that band.
- Keep sign-in identities associated with an account. Review how identities are linked and how account recovery works before settling the physical schema.
- Attach relevant sources to published archive facts and retain moderated revisions. Keep band claim submissions and evidence in the private review workflow.

## Discovery, gigs, and merchandise

```mermaid
erDiagram
    REGION ||--o{ CITY : contains
    CITY o|--o{ BAND : origin_of
    CITY ||--o{ VENUE : contains
    VENUE o|--o{ EVENT : hosts
    EVENT ||--o{ EVENT_APPEARANCE : schedules
    BAND o|--o{ EVENT_APPEARANCE : performs_at
    BAND ||--o{ MERCH_LISTING : publishes
    MERCH_LISTING ||--o{ MERCH_VARIANT : offers
    ACCOUNT ||--o{ WISHLIST_ENTRY : keeps
    MERCH_LISTING ||--o{ WISHLIST_ENTRY : saved_as
    ACCOUNT ||--o{ DAILY_PICKS : receives
    BAND o|--o{ DAILY_PICKS : featured_on
    TRACK o|--o{ DAILY_PICKS : featured_on
```

- Keep canonical city records separate from display names and aliases. For launch, cities belong to a state or union territory. Support bands and gigs with incomplete location data. Exact-distance filtering is post-launch.
- Preserve scheduled event status changes so a saved gig can still display cancellation or rescheduling. Lineup rows can name performers who have no catalogue entry.
- A listing has one launch destination, either the band’s merch website or a BandLords Coming Soon page. Track listing and stock availability separately.
- Store one set of daily picks per account and date under the eventual day-boundary rule. Save the signals used to explain those picks and define how to replace withdrawn content.

## Other launch aggregates

| Area | Logical records and constraints |
| --- | --- |
| Fan library | Follow, saved track, saved release, and saved event. Design for one save per account and target. Save a track by its canonical ID across releases. |
| Recruitment | Listing, Application, Status History, Contact Exchange Consent. Both musicians and bands may post. Only shortlisted applicants and eligible reviewers who mutually opt in can exchange contact details. |
| Band HQ | Rehearsal, Availability Response, Attendance Record, Setlist, Setlist Item, Task. Every record belongs to one band workspace. Setlist items carry their position and notes. |
| Community | Post, Comment, Reaction, Report, Moderation Decision. Record authorship and any approved band attribution. Report data follows moderator access rules. |
| Artist analytics | Interaction Event and Band Metric Aggregate. Resolve event definitions and retention before finalising a physical schema. |

The next ERD review should resolve status transitions, retention and deletion behaviour, source links on individual claims, and physical keys and indexes. This document defines neither migrations nor implementation commitments.
