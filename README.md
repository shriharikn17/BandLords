# BandLords

BandLords is an Indian rock and metal archive and discovery project. See [the planning index](planning/README.md) for the approved release scope and roadmap.

## Run the first archive slice

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:3000/` for the homepage or `/archives` to browse the full catalogue. The Express API listens at `http://127.0.0.1:4000`. The development command uses fictional, non-indexable records when `DATABASE_URL` is unset. The demo contains no listening links. Its Fault Lines cover is original generated artwork depicting a basalt monolith in a misty Western Ghats quarry, created with the built-in image tool.

<details>
<summary>Demo artwork prompt</summary>

Use case: stylized-concept. Make a wide 3:2 original album artwork photograph for a fictional Indian progressive metal release entitled Fault Lines (do not render the title or any text). One enormous uneven black basalt monolith stands in weather-beaten abandoned basalt quarry terrain in the Western Ghats, with a thin irregular oxide-red mineral seam across the rock and light grey rolling mist behind it. Stark editorial black-and-white analogue mineral photography, tactile film grain, subtle rust only, dramatic tonal range with details in shadows, windswept ground. Main rock centred slightly right, visible detail at small thumbnail crops, no people, no lettering, no logos, no neon or graphic overlay. High-end underground rock album sleeve photography.

</details>

For a PostgreSQL-backed catalogue, set `DATABASE_URL` in `.env.local` and apply the SQL files in `db/migrations` in numeric order. If you already have the archive schema, apply any remaining migrations, including `002_gigs.sql` and `003_merch.sql` where needed. The schema starts with an empty catalogue. Only explicitly published records are returned. The API requires a database when started with `npm run start:api`. See [.env.example](.env.example) for the API and database settings.

To publish the first real-band batch, apply `db/migrations/005_band_sources.sql` and then `db/seeds/001_indian_bands.sql`. The seed contains 20 band profiles with an editorial source link on each page. It is safe to rerun: existing profiles are not overwritten. Formation years without a clear source and all artwork are left blank. Releases, tracks, gigs, and merchandise are separate editorial batches.

```sh
npm run typecheck
npm test
npm run build
```

Open `/gigs` for the calendar and `/library` for followed bands and saved music and gigs. The demo shows fictional events. On a gig page, mark Interested or Going. Library displays the current gig status and schedule, including for cancelled gigs. Library entries are stored in the current browser. Accounts, personalised picks, claims, authoring, and catalogue seeding follow the [implementation roadmap](planning/implementation-roadmap.md).

The `/scenes` and `/genres` directories group published bands and link to upcoming gigs. City and genre links on band pages open the matching directory pages.

## Try the local workflows

Open **More → Account** and choose a fictional identity. Preferences affect the daily recommendation on Home. Use **Host Your Band** to submit a request and the **Demo moderator** to review it. The **Demo band manager** starts with Basalt Veil and can update its biography and lineup, publish releases, gigs and merch, and grant Band HQ access. **Musicians** includes a sample listing for testing applications, shortlisting, and mutual contact exchange.

The workflow demo uses the ignored `.bandlords-local/preview.sqlite` file and is enabled in Next.js development without `DATABASE_URL`. Use fictional contact details. Production email and Google sign-in, production storage for these workflows, and live catalogue seeding remain separate launch work. The public archive, gigs, and merch have PostgreSQL catalogue implementations.

Fans can propose a band biography correction from its public page. A moderator can approve it with the source attached. The public page then shows the approved biography and its previous version in revision history.

Fans can also submit a sourced band fact through Contribute. Approved facts appear in the band page’s Trivia section with a link to their source. Apply `004_trivia.sql` to an existing PostgreSQL catalogue before using the trivia table.

Wishlist entries in Library refresh their current title, listed price, availability, and destination from the catalogue. Withdrawn listings remain removable from Library.

Library collections let fans name a group of saved bands, releases, tracks, gigs, or merch. Removing a saved item also removes it from its collections. Collections use the same browser storage as Library.
