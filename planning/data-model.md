# BandLords conceptual data model

**Founder review draft**

This draft maps launch data and constraints. It follows the [fan PRD](fan-prd.md), [artist PRD](artist-prd.md), and [role matrix](role-matrix.md). PostgreSQL is approved. The record names, [ERD relationships](erd.md), and API contracts remain for review.

| Domain | Proposed records and relationships | Launch rule |
| --- | --- | --- |
| Accounts and band access | Account, Musician Profile, Band, Band Manager Assignment, HQ Access, Band Request | A band can be unclaimed or have one active manager. Approved requests link a representative to the band. HQ access and public lineup credits are stored separately. |
| Catalogue | Band, Release, Track, Release Track, Lineup Membership, Genre, Genre Relationship, Credit, Label, Official Link | A release has ordered track placements, and a track can appear on several releases. Lineup entries preserve membership dates. Genres can have multiple parents. Spotify and YouTube links attach to the appropriate band, release, or track. |
| Archive trust | Contribution, Source, Revision, Moderation Decision | The team can publish a sourced record for an unclaimed band. Publication and claim status are tracked separately. A revision connects the changed record to its evidence and decision history. Historical or disputed edits enter review. Band requests and claim evidence are private. |
| Location and gigs | City, State or Territory, Venue, Event, Event Lineup Entry | Locations support nationwide and city browsing. An event has a lineup of bands or artists and may carry competition or festival details. Past or cancelled events remain linked from relevant saved records. |
| Fan library and recommendations | Follow, Save, Wishlist Entry, Taste Profile, Recommendation, Feedback | A saved track remains one item across release appearances. Daily selections are stored so they can stay stable for a fan’s local day. Candidate scoring and interaction retention are separate design decisions. |
| Merchandise | Merchandise Listing, Variant, Merch Destination | Both catalogue entry points link to the same listings. A published listing can use the band’s merch website or link to a BandLords **Coming Soon** page. Destination and availability are separate properties. |
| Community | Post, Comment, Reaction, Report, Moderation Decision | Public content and reports have distinct visibility rules. Artist announcements can be attributed to the band and the account that posted them. |
| Recruitment | Listing, Application, Status History, Contact Exchange Consent | Both musicians and bands may post listings. Shortlisting and both participants’ consent are required before sharing the selected contact details. |
| Band HQ | Rehearsal, Availability Response, Attendance Record, Setlist, Setlist Item, Task | Every record belongs to one band workspace. Invited members can create rehearsals and setlists. Reordering a setlist preserves item notes. |
| Artist analytics | Interaction Event, Band Metric Aggregate | Proposed baseline measures are followers, profile visits, and outbound listening and merch clicks. Event definitions and retention need review. |

## Manager access and handover

- Store manager assignments with start and end times. Enforce at most one active assignment per band at launch. A band can exist independently of its manager.
- Review and activation must preserve that limit even when two claims are reviewed at the same time. For an approved replacement, end the previous assignment and start the new one together.
- Record the reviewer and decision for a handover. The proposed launch workflow sends replacement requests through the same manual review as **Host Your Band**. Review how to confirm authorisation when a manager is unavailable or disputes a request.
- Revisit the one-active-manager limit when multiple managers ship. Historical records and audit attribution can continue to use the same assignment model.
