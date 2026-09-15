import Link from "next/link";
import { getArchive, getHome } from "@/catalogue/client";
import { formatDuration } from "@/catalogue/metadata";
import { PreviewNotice } from "./archive-ui";
import { getPreview } from "./preview-ui";
import { dailyRecommendation } from "@/preview/recommendations";
import "./home.css";

const waveform = [16, 68, 104, 104, 68, 16, 48, 52, 32, 16, 16, 36, 72, 92, 76, 24, 60, 96, 96, 64, 24, 24, 24, 24, 36, 40, 72, 82, 80, 36];
const samplePhotos = ["/home/tile-1.webp", "/home/tile-2.webp", "/home/tile-3.webp"];
const genres = ["Punk", "Metal", "Indie rock", "Doom", "Hardcore", "Shoegaze", "Progressive", "Blues rock"];

export default async function Page() {
  const [{ demo, bands, cities, featuredBand, featuredSong }, preview] = await Promise.all([getHome(), getPreview()]);
  const preferences = preview?.viewer ? preview.state.preferences[preview.viewer.id] : undefined;
  const recommendation = preferences ? dailyRecommendation((await getArchive()).bands, preferences) : null;
  const dailyHref = featuredSong
    ? `/tracks/${featuredSong.track.slug}`
    : featuredBand ? `/bands/${featuredBand.slug}` : "#discover";

  return (
    <div className="record-home">
      {demo && <meta name="robots" content="noindex, nofollow" />}
      <section className="record-hero" aria-labelledby="home-title">
        <div className="record-hero-inner">
          <div className="record-intro">
            <h1 id="home-title" aria-label="BandLords">
              <span aria-hidden="true">Band</span>
              <span aria-hidden="true">Lords</span>
            </h1>
            <p className="record-tagline">Where bands get found.</p>
            <p className="record-lede">Discover Indian rock and metal, explore band discographies and find your next favourite.</p>
            <div className="record-actions">
              <Link className="record-button record-button-red" href="/archives">Browse bands <span aria-hidden="true">→</span></Link>
              <Link className="record-button record-button-outline" href={dailyHref}>Daily picks <span aria-hidden="true">→</span></Link>
            </div>
            <nav className="record-audiences" aria-label="Explore by audience">
              <a href="#for-artists">For artists</a>
              <a href="#for-bands">For bands</a>
              <a href="#discover">For fans</a>
            </nav>
          </div>

          <div className="record-hero-photo">
            <img src="/home/hero.webp" alt="" width="1050" height="1400" fetchPriority="high" />
            {featuredBand && (
              <Link className="record-feature-tag" href={`/bands/${featuredBand.slug}`}>
                Band of the Day <span aria-hidden="true">↗</span>
              </Link>
            )}
            <div className="record-wave" aria-hidden="true">
              {waveform.map((height, index) => (
                <i key={index} style={{ height: `${height / 104 * 100}%` }} />
              ))}
            </div>
            {featuredSong ? (
              <Link className="record-playing" href={`/tracks/${featuredSong.track.slug}`}>
                <span className="record-playing-label">Song of the Day</span>
                <span className="record-playing-title">
                  <strong>{featuredSong.track.title}</strong>
                  <span>{formatDuration(featuredSong.track.durationSeconds)} <span aria-hidden="true">↗</span></span>
                </span>
                <span>{featuredBand?.name ?? featuredSong.release.title}</span>
              </Link>
            ) : featuredBand && (
              <Link className="record-playing" href={`/bands/${featuredBand.slug}`}>
                <span className="record-playing-label">Band of the Day</span>
                <span className="record-playing-title"><strong>{featuredBand.name}</strong><span aria-hidden="true">↗</span></span>
                <span>{featuredBand.city} · {featuredBand.genre}</span>
              </Link>
            )}
          </div>
        </div>
        <nav className="record-strip" aria-label="Quick links">
          <Link href="/">BandLords</Link>
          <Link href="/discover">Discover</Link>
          <Link href="/archives">Band archive</Link>
          <Link href="/merch">Merch</Link>
          <a href="#cities">Browse by city</a>
          <a href="#genres">Find your sound <span aria-hidden="true">↗</span></a>
        </nav>
      </section>

      {preview && <section className="record-inner record-personal" aria-labelledby="personal-title">
        <h2 id="personal-title">{recommendation ? "Picked for you" : "Make it yours"}</h2>
        {recommendation ? <>
          <Link className="inline-link" href={`/bands/${recommendation.band.slug}`}>{recommendation.band.name}</Link>
          <p>{recommendation.reason} · {recommendation.band.genre}</p>
        </> : <p>Choose a scene and favourite genres to get a daily band pick.</p>}
        <Link className="record-button record-button-outline" href={preview.viewer ? "/settings" : "/account?next=/settings"}>
          {preferences ? "Edit preferences" : "Set up your taste"}
        </Link>
      </section>}
      <section className="record-manifesto" aria-labelledby="manifesto-title">
        <div className="record-inner">
          <h2 id="manifesto-title">Be heard<br />before the<br /><span>doors open.</span></h2>
          <div className="record-manifesto-links">
            <Link href="/archives">
              <span>01</span><div><h3>Find a band</h3><p>Search the archive by name, genre or city.</p></div><span aria-hidden="true">↗</span>
            </Link>
            <Link href={dailyHref}>
              <span>02</span><div><h3>Dig into the music</h3><p>Explore releases, tracklists and official listening links.</p></div><span aria-hidden="true">↗</span>
            </Link>
            <a href="#cities">
              <span>03</span><div><h3>Find your scene</h3><p>Browse artists from cities across India.</p></div><span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="record-poster" aria-labelledby="poster-title">
        <img src="/home/poster.webp" alt="" width="880" height="1320" loading="lazy" />
        <div className="record-inner">
          <h2 id="poster-title">Own<br />the<br />stage.</h2>
          <p>Every scene starts in a room somebody has to find. BandLords puts those sounds on the map.</p>
          <a href="#discover">Explore the scene <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="record-discover record-inner" id="discover" aria-labelledby="discover-title">
        <div className="record-section-head">
          <h2 id="discover-title">On repeat.</h2>
          <Link className="record-button record-button-outline" href="/discover">Browse all <span aria-hidden="true">→</span></Link>
        </div>
        <PreviewNotice demo={demo} />
        <form action="/discover" method="get" className="record-search" role="search">
          <label className="sr-only" htmlFor="home-search">Band, release, track, or genre</label>
          <input id="home-search" type="search" name="q" placeholder="Band, release, track, or genre" maxLength={120} />
          <button type="submit" className="record-button record-button-red">Search <span aria-hidden="true">→</span></button>
        </form>
        {bands.length > 0 ? (
          <ul className="record-catalogue">
            {bands.slice(0, 3).map((band, index) => {
              const image = demo ? samplePhotos[index] ?? band.artwork : band.artwork;
              const usableImage = image?.startsWith("/art/") || image?.startsWith("/home/") || image?.startsWith("https://");
              return (
                <li key={band.slug}>
                  <Link className="record-tile" href={`/bands/${band.slug}`}>
                    {image && usableImage
                      ? <img src={image} alt="" width="520" height="680" loading="lazy" referrerPolicy="no-referrer" />
                      : <span className="record-tile-placeholder" aria-hidden="true">{band.name.slice(0, 1)}</span>}
                    <span className="record-tile-caption">
                      <span><strong>{band.name}</strong><span>{band.genre} · {band.city}</span></span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : <p className="record-empty">No bands have been published yet.</p>}
        <section className="record-cities" id="cities" aria-labelledby="city-title">
          <h3 id="city-title">Browse by city</h3>
          {cities.length > 0 ? (
            <ul>
              {cities.map((city) => (
                <li key={city}>
                  <Link href={{ pathname: "/discover", query: { city } }}>
                    <span>{city}</span><span aria-hidden="true">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="record-empty">City listings will appear as bands are published.</p>}
        </section>
      </section>

      <div className="record-roles">
        <section id="for-artists" aria-labelledby="artist-title">
          <h2 id="artist-title">For<br />artists.</h2>
          <p>See how individual tracks fit into releases, discographies and the scenes around them.</p>
          <Link className="record-button record-button-black" href={dailyHref}>Explore the daily picks <span aria-hidden="true">→</span></Link>
        </section>
        <section id="for-bands" aria-labelledby="band-title">
          <h2 id="band-title">For<br />bands.</h2>
          <p>Band pages bring a group’s music, origin and discography together in the archive.</p>
          <Link className="record-button record-button-light" href={featuredBand ? `/bands/${featuredBand.slug}` : "/archives"}>Explore a band page <span aria-hidden="true">→</span></Link>
        </section>
      </div>

      <section className="record-genres record-inner" id="genres" aria-labelledby="genre-title">
        <h2 id="genre-title">Find your sound</h2>
        <ul>
          {genres.map((genre) => (
            <li key={genre}>
              <Link href={{ pathname: "/discover", query: { q: genre } }}>{genre}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="record-closing" aria-labelledby="closing-title">
        <div className="record-inner">
          <h2 id="closing-title">Your next<br />favourite.</h2>
          <Link className="record-button record-button-black" href="/archives">Find a band <span aria-hidden="true">→</span></Link>
        </div>
        <img src="/home/closing.webp" alt="" width="1440" height="960" loading="lazy" />
      </section>
    </div>
  );
}
