import type { Band } from "../catalogue/types";
import { gigDay } from "../catalogue/gigs";
import type { Preferences } from "./model";

export function dailyRecommendation(bands: Band[], preferences: Preferences, day = gigDay(new Date())) {
  const parse = (value: string) => value.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
  const genres = parse(preferences.genres);
  const artists = parse(preferences.artists);
  const city = preferences.city.trim().toLowerCase();
  const candidates = bands.map((band) => {
    const artistMatch = artists.includes(band.name.toLowerCase());
    const genreMatch = genres.some((genre) => band.genre.toLowerCase().includes(genre));
    const cityMatch = city !== "" && band.city.toLowerCase() === city;
    return { band, artistMatch, genreMatch, cityMatch, score: Number(artistMatch) * 3 + Number(genreMatch) * 2 +
      Number(cityMatch) * (preferences.localFirst ? 6 : 1) };
  });
  if (!candidates.length) return null;
  const best = Math.max(...candidates.map(({ score }) => score));
  const ties = candidates.filter(({ score }) => score === best).sort((left, right) => left.band.slug.localeCompare(right.band.slug));
  const index = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const pick = ties[index % ties.length];
  return {
    band: pick.band,
    reason: pick.artistMatch ? "One of your favourite bands" : pick.cityMatch ? `From your scene in ${pick.band.city}`
      : pick.genreMatch ? "Matches a genre you chose" : "All India pick"
  };
}
