import type { GigDetail } from "../catalogue/gigs";
import type { MerchItem } from "../catalogue/merch";
import type { ReleaseDetail } from "../catalogue/types";

export type Identity = { id: string; name: string; role: "fan" | "musician" | "manager" | "moderator" };
export const identities: Identity[] = [
  { id: "fan", name: "Demo fan", role: "fan" },
  { id: "musician", name: "Demo musician", role: "musician" },
  { id: "manager", name: "Demo band manager", role: "manager" },
  { id: "moderator", name: "Demo moderator", role: "moderator" }
];

export type Preferences = { city: string; genres: string; artists: string; localFirst: boolean };
export type Claim = {
  id: string; owner: string; band: string; name: string; contact: string; role: string;
  city: string; region: string; genre: string; source: string; notes: string;
  status: "Pending" | "Approved" | "Declined"; review: string;
};
export type ManagedBand = {
  slug: string; name: string; manager: string; biography: string; city: string; region: string; genre: string;
  created: boolean; members: { id: string; name: string; role: string; joined: string; left: string }[];
};
export type Profile = { owner: string; name: string; instruments: string; city: string; genres: string; bio: string; availability: string };
export type Listing = {
  id: string; owner: string; band: string; title: string; kind: "Band seeking musician" | "Musician available";
  city: string; genre: string; details: string; closed: boolean;
};
export type Application = {
  id: string; listing: string; applicant: string; note: string; shortlisted: boolean;
  applicantContact: string; ownerContact: string;
};
export type Post = {
  id: string; owner: string; band: string; title: string; body: string; hidden: boolean; likes: string[];
  comments: { id: string; owner: string; body: string }[];
};
export type Report = {
  id: string; kind: "post" | "correction" | "trivia"; target: string; owner: string; reason: string; source: string;
  proposedBiography?: string; status: "Pending" | "Resolved" | "Dismissed";
};
export type Revision = {
  id: string; band: string; previous: string; current: string; source: string;
  submittedBy: string; reviewedBy: string; reviewedAt: string;
};
export type Workspace = {
  invited: string[];
  rehearsals: { id: string; title: string; date: string; time: string; venue: string; responses: Record<string, string> }[];
  setlists: { id: string; title: string; songs: string; notes: string; owner: string }[];
  tasks: { id: string; title: string; owner: string; status: "Open" | "Done" }[];
};

export type PreviewState = {
  sessions: Record<string, { identity: string; expires: number }>;
  preferences: Record<string, Preferences>;
  claims: Claim[];
  bands: ManagedBand[];
  profiles: Profile[];
  listings: Listing[];
  applications: Application[];
  posts: Post[];
  reports: Report[];
  revisions?: Revision[];
  trivia?: { id: string; band: string; fact: string; sourceUrl: string; submittedBy: string; reviewedBy: string }[];
  workspaces: Record<string, Workspace>;
  releases?: { band: string; record: ReleaseDetail }[];
  gigs?: GigDetail[];
  merch?: MerchItem[];
  metrics?: Record<string, { views: number; day?: string; seen?: string[] }>;

};

export function initialState(): PreviewState {
  return {
    sessions: {}, preferences: {}, claims: [],
    bands: [{
      slug: "basalt-veil", name: "Basalt Veil", manager: "manager", biography: "", city: "Bengaluru",
      region: "Karnataka", genre: "Progressive metal", created: false, members: []
    }],
    profiles: [{
      owner: "musician", name: "Reva Sen", instruments: "Bass, backing vocals", city: "Bengaluru",
      genres: "Progressive metal, post-rock", bio: "Session bassist interested in original music and live sets.", availability: "Weekends"
    }],
    listings: [{
      id: "basalt-bassist", owner: "manager", band: "basalt-veil", title: "Session bassist for upcoming live sets",
      kind: "Band seeking musician", city: "Bengaluru", genre: "Progressive metal",
      details: "Weekend rehearsals. Share your availability and a sample of your playing.", closed: false
    }],
    applications: [],
    posts: [{
      id: "basalt-rehearsal", owner: "manager", band: "basalt-veil", title: "Back in the rehearsal room",
      body: "We’re working through the Fault Lines set and trying out new arrangements.", hidden: false, likes: [], comments: []
    }],
    reports: [], workspaces: {}
  };
}

export const identityName = (id: string) => identities.find((identity) => identity.id === id)?.name ?? "Demo member";
