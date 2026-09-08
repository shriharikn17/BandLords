# BandLords launch roles and permissions

**Founder review draft**

People use one account for fan activity and can take on additional roles. Band permissions apply to the individual band, including for users associated with several bands. This draft carries forward the confirmed publishing and recruitment decisions in the [artist PRD](artist-prd.md).

| Role | Launch access | Permission decisions for review |
| --- | --- | --- |
| Guest | Browse public archives, nationwide discovery, gigs, merch, and visible musician profiles. Open official listening, ticketing, and merch links. | Visibility of community posts and recruitment details. |
| Signed-in fan | Personalise discovery, follow, save, contribute corrections, and participate in social features. | Public visibility defaults for fan profiles and participation. |
| Musician | All fan actions, plus managing their own musician profile, posting availability, and applying to recruitment listings. | Which profile fields are public and which are optional. |
| Band Manager | One active manager per band at launch. The manager runs that band’s Artist Portal and Band HQ, invites workspace members, and can publish new releases and current lineup changes, plus biography, links, gigs, announcements, and merch. | How to handle handovers and access recovery. Multiple managers per band are post-launch. |
| Band HQ member | Access invited workspaces, create rehearsals and setlists, respond with availability, and update assigned work. | Who can edit or cancel an item created by someone else, and who can create or reassign tasks. |
| Archive moderator | Review contributions, sources, duplicate records, and disputed or historical edits. | Whether archive moderators also handle band intake and claims. |
| Community moderator | Proposed authority to review reported posts and comments and record moderation outcomes. | Whether one staff role covers both moderation queues at launch. |
| Administrator | Proposed authority to administer platform roles and account access. | Exceptions and audit rules for staff actions involving private band workspaces. |

## Access rules to carry into the database and API design

- Keep public lineup credits separate from management permissions and private workspace access. Treat invitations and accepted claims as explicit access grants.
- A band can remain unclaimed. An approved claim grants the band’s single active manager assignment. Record prior assignments so manual handovers and access decisions remain traceable.
- Check permissions against the specific band, workspace, or recruitment application on every restricted action.
- Keep private Band HQ data within its workspace, and archive claim material within the review workflow. For recruitment, show exchanged contact details only to the approved participants who have opted in.
- Historical credits and disputed facts go to moderator review. A current lineup change preserves the previous membership record. For launch, representatives request management access via **Host Your Band**, and the team reviews requests manually.

## Confirmed launch access for Band HQ

Band Managers can invite musicians and manage rehearsals, setlists, and tasks for the band. Invited members can view the band’s workspace, create rehearsals and setlists, respond with their availability, and update their assigned tasks. These actions apply within the workspace that invited them. Editing other members’ items and creating or reassigning tasks remain open.
