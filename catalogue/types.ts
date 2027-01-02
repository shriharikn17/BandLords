import type { MerchCatalogue, MerchFilters, MerchItem } from "./merch";
import type { GigDetail, GigFilters, GigSchedule } from "./gigs";

export type Gateway = {
  revision: string;
  title: string;
  slug: string;
  version: string;
  url: string;
  cue: number | null;
  reason: string;
  reference: string | null;
  characteristic: string | null;
};

export type Band = {
  gateway?: Gateway;
  slug: string;
  name: string;
  city: string;
  region: string;
  genre: string;
  formed: number | null;
  biography: string | null;
  artwork: string | null;
  sourceUrl?: string | null;
};

export type Release = {
  slug: string;
  title: string;
  format: "Album" | "EP" | "Single" | "Demo" | "Split";
  year: number | null;
  artwork: string | null;
};

export type Track = {
  slug: string;
  title: string;
  durationSeconds: number | null;
  spotifyUrl: string | null;
  youtubeUrl: string | null;
};

export type Placement = Track & { disc: number; position: number };
export type BandDetail = Band & {
  releases: Release[];
  trivia: { id: string; fact: string; sourceUrl: string }[];
  claimed?: boolean;
  lineup?: { id: string; name: string; role: string; joined: string; left: string }[];
};
export type ReleaseDetail = Release & { bands: Band[]; tracks: Placement[] };
export type TrackDetail = Track & { appearances: (Release & { disc: number; position: number })[] };

export type ArchiveFilters = { q?: string; city?: string; region?: string };
export type Archive = { bands: Band[]; cities: string[]; regions: string[] };
export type MusicMatches = { releases: Release[]; tracks: Track[] };
export type Discovery = Archive & MusicMatches;
export type Home = {
  references: string[];
  bands: Band[];
  cities: string[];
  featuredBand: Band | null;
  featuredSong: { track: Track; release: Release } | null;
};

export interface Catalogue {
  archive(filters: ArchiveFilters): Promise<Archive>;
  searchMusic(filters: ArchiveFilters & { q: string }): Promise<MusicMatches>;
  band(slug: string): Promise<BandDetail | null>;
  release(slug: string): Promise<ReleaseDetail | null>;
  track(slug: string): Promise<TrackDetail | null>;
  gigs(filters: GigFilters): Promise<GigSchedule>;
  gig(slug: string): Promise<GigDetail | null>;
  merch(filters: MerchFilters): Promise<MerchCatalogue>;
  merchItem(slug: string): Promise<MerchItem | null>;
}
