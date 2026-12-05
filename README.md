# Chunma · Sanctuary

Source for [chunma.xyz](https://chunma.xyz), a personal website for stories, public projects, and profile links.

## Features

- Animated archive map in black, lavender, mint and yellow, inspired by lainarchive.com. Three map levels, a searchable index, side panels, keyboard navigation and a pause-motion control. Existing library, terminal and public integrations are preserved.
- Browser-only terminal: `help`, `about`, `projects [query]`, `anime`, `manga`, `novels`, `links`, and `status`.
- Novel library, automatic public AniList lists, and browser-local anime/manga XML imports. Private or unavailable lists retain their connected profile links and offer a retry. MyAnimeList is a profile link and local XML import, not automatic synchronization.
- Public GitHub project directory with a saved fallback.
- Public Discord presence through Lanyard.
- Responsive layout, keyboard controls, and reduced-motion support.
- GitHub activity: 30-day UTC heatmap, issue/PR opened and closed events, push-event charts, and all-time project contributor totals. Live public API refresh with a dated fallback and a 15-minute browser cache. GitHub limits the timeline to 300 events / 30 days, so this is not a complete contribution history.

## Run locally

No build or dependencies are required. Serve `dist/` with a static HTTP server, for example:

```sh
python -m http.server 8080 --directory dist
```

Open http://localhost:8080. Some public APIs may be unavailable or rate limited; the website retains its local content and project fallback.

To validate the generic Worker and browser data models, run:

```sh
node scripts/build-worker.mjs
node scripts/test.mjs
node scripts/test-browser-models.mjs
```

## Security and data

The terminal navigates this website; it cannot execute operating-system commands. Imported library data stays in the visitor's browser. Never add API credentials, `.env` files, private server configuration, backups, or user data to this repository. Public API calls do not require private credentials.

Local XML imports take precedence over public lists and can be cancelled without replacing saved data. When Jikan is unavailable, title and progress details from a standard MAL export are retained without a cover. Clearing imports returns to the public AniList list. Public integrations are requested when their page is opened; Discord presence refreshes while the page is visible.

`dist/_headers` contains security headers for compatible static hosts. The HTML also includes a content security policy. A different host must configure equivalent response headers itself.

## Publishing

The live website is published separately through its existing hosting workflow. This public repository is a source snapshot; pushing here does not automatically deploy to production. Hosting identifiers and deployment credentials are excluded.

## Analytics

Cloudflare Web Analytics is integrated using its public beacon site identifier. Reports are available only through the owner's Cloudflare account; no public counter or analytics dashboard is provided here. The beacon identifier is not an API credential and does not grant access to reports. Statistics begin after activation; they do not reconstruct earlier visits. Content Security Policy permits only the required Cloudflare script and collection origin alongside the existing services. Browser blockers can reduce measurements.

## Rights

No open-source license is granted by this repository. Third-party cover artwork and linked content retain their respective owners' rights.

<!-- project-maintainer-credit -->
## Contributors

- [chunma-san](https://github.com/chunma-san) — Project maintenance and development.

Original contributors retain their authorship and license notices. See the repository history for individual contributions.

Interface reference: [lainarchive](https://lainarchive.com/). This implementation uses Chunma's own existing content and artwork, maintained separately from the reference site.
