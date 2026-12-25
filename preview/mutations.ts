import { randomUUID } from "node:crypto";
import { isLibrarySlug } from "../catalogue/browse";
import { merchCategories } from "../catalogue/merch";
import { gigLink, type GigDetail } from "../catalogue/gigs";
import { listeningLink } from "../catalogue/metadata";
import { identities, type Identity, type PreviewState } from "./model";

export class PreviewError extends Error {}

export function bandSlug(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function publicationSlug(title: string, fallback: string) {
  const suffix = `-${randomUUID().slice(0, 8)}`;
  const prefix = bandSlug(title).slice(0, 120 - suffix.length).replace(/-$/, "");
  return (prefix || fallback) + suffix;
}

function requireValue<T>(value: T, message: string): asserts value {
  if (!value) throw new PreviewError(message);
}

export function editPreview(state: PreviewState, viewer: Identity, command: string, data: FormData) {
  const read = (key: string, max = 120) => {
    const field = data.get(key);
    return typeof field === "string" ? field.trim().slice(0, max) : "";
  };
  const required = (key: string, label: string, max?: number) => {
    const value = read(key, max);
    requireValue(value, `Enter ${label}.`);
    return value;
  };
  const band = read("band");
  const id = read("id");
  const myBand = state.bands.find((item) => item.slug === band && item.manager === viewer.id);
  const moderate = () => requireValue(viewer.role === "moderator", "Moderator access is required.");
  const listing = () => {
    const item = state.listings.find((entry) => entry.id === id);
    requireValue(item, "That listing is unavailable.");
    return item;
  };
  const post = () => {
    const item = state.posts.find((entry) => entry.id === id && !entry.hidden);
    requireValue(item, "That post is unavailable.");
    return item;
  };

  switch (command) {
    case "preferences":
      state.preferences[viewer.id] = {
        city: read("city"), genres: read("genres", 300), artists: read("artists", 300), localFirst: read("localFirst") === "1"
      };
      return "Preferences saved.";
    case "claim": {
      const name = required("name", "the band name");
      const source = gigLink(required("source", "an official HTTPS link", 700));
      requireValue(source, "Enter a valid official HTTPS link.");
      const pending = state.claims.some((entry) => entry.owner === viewer.id && entry.status === "Pending"
        && (band ? entry.band === band : !entry.band && entry.name.toLowerCase() === name.toLowerCase()));
      requireValue(!pending, "You already have a pending request for this band.");
      state.claims.unshift({
        id: randomUUID(), owner: viewer.id, band, name, contact: required("contact", "a contact address"),
        role: required("role", "your role"), city: read("city"), region: read("region"), genre: read("genre"),
        source, notes: read("notes", 2000), status: "Pending", review: ""
      });
      return "Request submitted for review.";
    }
    case "review-claim": {
      moderate();
      const claim = state.claims.find((entry) => entry.id === id);
      requireValue(claim?.status === "Pending", "That request is no longer pending.");
      const decision = read("decision");
      requireValue(decision === "Approved" || decision === "Declined", "Choose a review decision.");
      if (decision === "Approved") {
        const slug = claim.band || bandSlug(claim.name);
        requireValue(slug, "This band needs a usable URL slug.");
        requireValue(!state.bands.some((entry) => entry.slug === slug), "This band already has a manager.");
        requireValue(claim.band || (claim.city && claim.region && claim.genre), "A new band needs a city, state, and genre.");
        state.bands.push({
          slug, name: claim.name, manager: claim.owner, biography: "", city: claim.city, region: claim.region, genre: claim.genre,
          created: !claim.band, members: []
        });
      }
      claim.status = decision;
      claim.review = read("review", 1000);
      return "Review recorded.";
    }
    case "biography":
      requireValue(myBand, "You can edit only bands you manage.");
      myBand.biography = required("biography", "a biography", 2400);
      return "Band biography updated.";
    case "publish-release": {
      requireValue(myBand, "You can publish only for bands you manage.");
      const title = required("title", "the release title");
      const trackTitle = required("track", "the first track title");
      const format = read("format");
      requireValue(format === "Album" || format === "EP" || format === "Single" || format === "Demo" || format === "Split", "Select a release format.");
      const year = Number(read("year"));
      requireValue(Number.isInteger(year) && year >= 1900 && year <= 2100, "Enter a release year between 1900 and 2100.");
      const track = {
        slug: `preview-${randomUUID()}`, title: trackTitle, durationSeconds: null, disc: 1, position: 1,
        spotifyUrl: listeningLink(read("spotify", 700), "spotify"),
        youtubeUrl: listeningLink(read("youtube", 700), "youtube")
      };
      (state.releases ??= []).push({
        band, record: { slug: publicationSlug(title, "release"), title, format, year, artwork: null, bands: [], tracks: [track] }
      });
      return "Release and track published.";
    }
    case "publish-merch": {
      requireValue(myBand, "You can publish only for bands you manage.");
      requireValue(myBand.region && myBand.genre, "Band location and genre are needed before publishing merch.");
      const title = required("title", "the listing title");
      const category = merchCategories.find((value) => value === read("category"));
      requireValue(category, "Choose a merchandise category.");
      const price = read("price");
      requireValue(!price || /^\d{1,6}(\.\d{1,2})?$/.test(price), "Enter a valid price in rupees.");
      const link = read("link", 700);
      const externalUrl = gigLink(link);
      requireValue(!link || externalUrl, "Use an HTTPS merchandise link.");
      (state.merch ??= []).push({
        slug: publicationSlug(title, "merch"), title, bandSlug: band, band: myBand.name,
        region: myBand.region, genre: myBand.genre, category, artwork: null, description: required("description", "a description", 1200),
        pricePaise: price ? Math.round(Number(price) * 100) : null, variants: read("variants", 300).split(",").map((item) => item.trim()).filter(Boolean),
        availability: externalUrl ? "Stock unconfirmed" : "Available", externalUrl
      });
      return "Merchandise published.";
    }
    case "publish-gig": {
      requireValue(myBand, "You can publish only for bands you manage.");
      const title = required("title", "the gig title");
      const date = required("date", "the gig date");
      const time = required("time", "the gig time");
      const startsAt = Date.parse(`${date}T${time}:00+05:30`);
      requireValue(Number.isFinite(startsAt), "Enter a valid date and time.");
      const sourceUrl = gigLink(required("source", "the official event link", 700));
      requireValue(sourceUrl, "Enter a valid HTTPS source.");
      const ticket = read("ticket", 700);
      const ticketUrl = gigLink(ticket);
      requireValue(!ticket || ticketUrl, "Use an HTTPS ticket link.");
      const event: GigDetail = {
        slug: publicationSlug(title, "gig"), title, kind: "Show", startsAt: new Date(startsAt).toISOString(),
        venue: required("venue", "a venue"), city: required("city", "a city"), region: required("region", "a state or territory"),
        genres: myBand.genre ? [myBand.genre] : [], status: "Scheduled", description: read("description", 1200), artwork: null,
        price: read("price") || null, ageRestriction: null, ticketUrl, sourceUrl, applicationDeadline: null,
        lineup: [{ slug: band, name: myBand.name }]
      };
      (state.gigs ??= []).push(event);
      return "Gig published.";
    }
    case "merch-status": {
      requireValue(myBand, "You can edit only listings for bands you manage.");
      const slug = data.get("id");
      requireValue(typeof slug === "string" && isLibrarySlug(slug), "That listing is unavailable.");
      const item = state.merch?.find((entry) => entry.slug === slug && entry.bandSlug === band);
      requireValue(item, "That listing is unavailable.");
      const status = read("status");
      requireValue(status === "Available" || status === "Sold out" || status === "Stock unconfirmed", "Choose an availability.");
      item.availability = status;
      return "Merch availability updated.";
    }
    case "gig-status": {
      requireValue(myBand, "You can edit only gigs for bands you manage.");
      const slug = data.get("id");
      requireValue(typeof slug === "string" && isLibrarySlug(slug), "That gig is unavailable.");
      const item = state.gigs?.find((entry) => entry.slug === slug && entry.lineup[0]?.slug === band);
      requireValue(item, "That gig is unavailable.");
      const status = read("status");
      requireValue(status === "Scheduled" || status === "Rescheduled" || status === "Postponed" || status === "Cancelled" || status === "Sold out", "Choose a gig status.");
      if (status === "Rescheduled") {
        const date = required("date", "the new date");
        const time = required("time", "the new time");
        const startsAt = Date.parse(`${date}T${time}:00+05:30`);
        requireValue(Number.isFinite(startsAt), "Enter a valid date and time.");
        item.startsAt = new Date(startsAt).toISOString();
      }
      item.status = status;
      return "Gig status updated.";
    }
    case "add-member":
      requireValue(myBand, "You can edit only bands you manage.");
      myBand.members.push({
        id: randomUUID(), name: required("name", "the member name"), role: required("role", "their role"),
        joined: required("date", "the join date"), left: ""
      });
      return "Lineup member added.";
    case "end-member": {
      requireValue(myBand, "You can edit only bands you manage.");
      const member = myBand.members.find((item) => item.id === id && !item.left);
      requireValue(member, "That member is no longer active.");
      const date = required("date", "the departure date");
      requireValue(date >= member.joined, "Departure must be on or after the join date.");
      member.left = date;
      return "Departure recorded. The original credit is preserved.";
    }
    case "profile": {
      const profile = {
        owner: viewer.id, name: required("name", "a display name"), instruments: required("instruments", "your instruments"),
        city: read("city"), genres: read("genres"), availability: read("availability"), bio: read("bio", 1800)
      };
      state.profiles = [profile, ...state.profiles.filter((item) => item.owner !== viewer.id)];
      return "Public musician profile saved.";
    }
    case "listing": {
      requireValue(!band || myBand, "You can post only for a band you manage.");
      requireValue(band || state.profiles.some((item) => item.owner === viewer.id), "Create a musician profile first.");
      state.listings.unshift({
        id: randomUUID(), owner: viewer.id, band, title: required("title", "a listing title"),
        kind: band ? "Band seeking musician" : "Musician available",
        city: required("city", "a city"), genre: required("genre", "a genre"), details: required("details", "the listing details", 2000),
        closed: false
      });
      return "Listing published.";
    }
    case "close-listing": {
      const item = listing();
      requireValue(item.owner === viewer.id, "Only the listing owner can close it.");
      item.closed = true;
      return "Listing closed.";
    }
    case "apply": {
      const item = listing();
      requireValue(!item.closed && item.owner !== viewer.id, "This listing cannot accept your application.");
      requireValue(!state.applications.some((entry) => entry.listing === id && entry.applicant === viewer.id), "You already applied.");
      state.applications.push({
        id: randomUUID(), listing: id, applicant: viewer.id, note: required("note", "an introduction", 1200),
        shortlisted: false, applicantContact: "", ownerContact: ""
      });
      return "Application sent.";
    }
    case "shortlist":
    case "consent": {
      const application = state.applications.find((entry) => entry.id === id);
      requireValue(application, "That application is unavailable.");
      const item = state.listings.find((entry) => entry.id === application.listing);
      requireValue(item, "That listing is unavailable.");
      const owner = item.owner === viewer.id;
      requireValue(owner || application.applicant === viewer.id, "Application access is restricted.");
      if (command === "shortlist") {
        requireValue(owner, "Only the listing owner can shortlist.");
        application.shortlisted = true;
        return "Applicant shortlisted.";
      }
      requireValue(application.shortlisted, "Contact exchange opens after shortlisting.");
      const contact = read("contact", 150);
      if (owner) application.ownerContact = contact;
      else application.applicantContact = contact;
      return contact ? "Contact sharing choice saved." : "Contact sharing withdrawn.";
    }
    case "post":
      requireValue(!band || myBand, "You can publish only for a band you manage.");
      state.posts.unshift({
        id: randomUUID(), owner: viewer.id, band, title: required("title", "a title"), body: required("body", "your post", 2200),
        hidden: false, likes: [], comments: []
      });
      return "Post published.";
    case "like": {
      const item = post();
      const liked = item.likes.includes(viewer.id);
      item.likes = liked ? item.likes.filter((user) => user !== viewer.id) : [...item.likes, viewer.id];
      return liked ? "Like removed." : "Post liked.";
    }
    case "comment":
      post().comments.push({ id: randomUUID(), owner: viewer.id, body: required("body", "a comment", 800) });
      return "Comment published.";
    case "report":
    case "correction":
    case "trivia": {
      const target = command === "report" ? post().id : required("target", "the archive record", 180);
      const source = command !== "report" ? gigLink(required("source", "an evidence link", 700)) : "";
      requireValue(command === "report" || source, "Enter a valid HTTPS evidence link.");
      const kind = command === "report" ? "post" : command;
      requireValue(!state.reports.some((entry) => entry.kind === kind && entry.target === target && entry.owner === viewer.id
        && entry.status === "Pending"), "You already have a pending submission for this item.");
      state.reports.unshift({
        id: randomUUID(), kind, target, owner: viewer.id,
        reason: command === "trivia" ? required("fact", "the fact", 1200) : required("reason", "the reason", 1200),
        source: source || "", status: "Pending",
        proposedBiography: command === "correction" ? required("biography", "the proposed biography", 2400) : undefined
      });
      return command === "report" ? "Report submitted privately."
        : command === "trivia" ? "Fact submitted for review." : "Correction submitted for review.";
    }
    case "review-report": {
      moderate();
      const report = state.reports.find((entry) => entry.id === id && entry.status === "Pending");
      requireValue(report, "That report is no longer pending.");
      const decision = read("decision");
      requireValue(decision === "hide" || decision === "resolve" || decision === "dismiss" || decision === "approve", "Choose a review decision.");
      if (decision === "hide") {
        const item = state.posts.find((entry) => entry.id === report.target && report.kind === "post");
        requireValue(item, "That post is unavailable.");
        item.hidden = true;
      }
      if (decision === "approve") {
        requireValue(report.kind === "trivia" || report.kind === "correction" && report.proposedBiography,
          "This submission cannot be published.");
        if (report.kind === "trivia") {
          requireValue(!state.trivia?.some((item) => item.band === report.target && item.fact.toLowerCase() === report.reason.toLowerCase()),
            "This fact is already published.");
          (state.trivia ??= []).unshift({
            id: randomUUID(), band: report.target, fact: report.reason, sourceUrl: report.source,
            submittedBy: report.owner, reviewedBy: viewer.id
          });
        } else {
          requireValue(report.proposedBiography, "This correction needs proposed biography text.");
          const previous = read("currentBiography", 2400);
          const latest = state.revisions?.find((item) => item.band === report.target);
          requireValue(!latest || latest.current === previous, "The public biography changed. Review the current version before approving.");
          requireValue(previous !== report.proposedBiography, "The proposed biography already matches the public page.");
          (state.revisions ??= []).unshift({
            id: randomUUID(), band: report.target, previous, current: report.proposedBiography,
            source: report.source, submittedBy: report.owner, reviewedBy: viewer.id, reviewedAt: new Date().toISOString()
          });
        }
      }
      report.status = decision === "dismiss" ? "Dismissed" : "Resolved";
      return "Review recorded.";
    }
    default:
      return editWorkspace(state, viewer, command, read, required);
  }
}

function editWorkspace(
  state: PreviewState, viewer: Identity, command: string,
  read: (key: string, max?: number) => string, required: (key: string, label: string, max?: number) => string
) {
  const band = read("band");
  const id = read("id");
  const managedBand = state.bands.find((item) => item.slug === band);
  const manager = managedBand?.manager === viewer.id;
  const workspace = state.workspaces[band];
  requireValue(managedBand && (manager || workspace?.invited.includes(viewer.id)), "Workspace access is restricted.");
  const items = state.workspaces[band] ??= { invited: [], rehearsals: [], setlists: [], tasks: [] };
  switch (command) {
    case "invite": {
      requireValue(manager, "Only the band manager can invite members.");
      const person = read("person");
      requireValue(person !== viewer.id && identities.some(({ id, role }) => id === person && role !== "moderator"), "Choose a demo member.");
      if (!items.invited.includes(person)) items.invited.push(person);
      return "Workspace access granted.";
    }
    case "revoke": {
      requireValue(manager, "Only the band manager can remove members.");
      items.invited = items.invited.filter((person) => person !== read("person"));
      return "Workspace access removed.";
    }
    case "rehearsal":
      items.rehearsals.push({
        id: randomUUID(), title: required("title", "a rehearsal title"), date: required("date", "the rehearsal date"),
        time: required("time", "the rehearsal time"), venue: required("venue", "a venue"), responses: {}
      });
      return "Rehearsal added.";
    case "availability": {
      const rehearsal = items.rehearsals.find((item) => item.id === id);
      requireValue(rehearsal, "That rehearsal is unavailable.");
      const response = read("response");
      requireValue(["Going", "Maybe", "Unavailable"].includes(response), "Choose your availability.");
      rehearsal.responses[viewer.id] = response;
      return "Availability updated.";
    }
    case "setlist": {
      const title = required("title", "a setlist title");
      const songs = required("songs", "the songs", 2400);
      if (id) {
        const existing = items.setlists.find((item) => item.id === id);
        requireValue(existing && (manager || existing.owner === viewer.id), "You can edit only your setlists.");
        existing.title = title;
        existing.songs = songs;
      } else {
        items.setlists.push({ id: randomUUID(), title, songs, notes: read("notes", 1200), owner: viewer.id });
      }
      return "Setlist saved.";
    }
    case "task": {
      requireValue(manager, "Only the band manager can assign tasks.");
      const owner = read("person");
      requireValue(owner === viewer.id || items.invited.includes(owner), "Choose a current workspace member.");
      items.tasks.push({ id: randomUUID(), title: required("title", "a task"), owner, status: "Open" });
      return "Task assigned.";
    }
    case "task-status": {
      const task = items.tasks.find((item) => item.id === id);
      requireValue(task && (manager || task.owner === viewer.id), "You can update only assigned tasks.");
      task.status = read("status") === "Done" ? "Done" : "Open";
      return "Task updated.";
    }
    default: throw new PreviewError("This action is unavailable.");
  }
}
