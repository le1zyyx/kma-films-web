# KMA Films Web

A futuristic, bilingual frontend for the [KMA Films API](https://github.com/le1zyyx/kma-films-api). I rebuilt the original catalog into a Deep Space / Cyber-Glass interface and wired every platform action to the live REST API.

## Overview

KMA Films Web is a dependency-free static application built with semantic HTML, modern CSS and vanilla JavaScript. It runs directly from any static file server and talks to the Django REST backend at `http://127.0.0.1:8000/api` during local development.

The interface covers the full platform flow:

- Public catalog with live server-side search, genre, release year and ordering controls.
- Curated fifty film catalog rendered from the live API with verified poster artwork and trailer links.
- Compact Deep Space hero with the animated orbital graphic and a Spotlight randomizer that opens a random catalog film in the details dialog.
- Movie details dialog with poster fallback, synopsis, director, cast, rating, similar films and a YouTube trailer preview.
- JWT registration and login with automatic access token refresh.
- Likes and dislikes with live counters.
- Favorites and watchlist toggles available from every movie dialog.
- Live reviews with posting and deletion by the review author.
- Film submission with optional OMDb metadata auto-fill.
- Profile page with smooth Favorites and Watchlist tabs, account statistics, profile editing and a local bio note.
- Bilingual EN / UA interface with a persistent language toggle.

## Cyber-Glass UI and Bilingual Support

The visual system uses a deep obsidian base (`#06080F`), translucent glass surfaces (`backdrop-filter: blur(14px)`), 1px low-contrast borders, electric cyan (`#00E5FF`) and violet (`#7C3AED`) accents, radial nebula light and a subtle coordinate grid. Cards lift on hover, posters scale gently, dialogs enter with a short transform, and every motion respects `prefers-reduced-motion`.

Typography relies on the native system display stack, so there are no external font requests. The layout is mobile first and tested down to 390px:

- Responsive card grid with automatic column counts.
- Sticky glass navigation that wraps on small screens.
- Single-column filters, movie dialogs and forms on phones.
- Fluid hero typography and spacing via `clamp()`.

The EN / UA toggle sits in the top navigation on every page. The selected language is stored under `kma.lang` in `localStorage`, applied to `document.documentElement.lang`, and restored on reload. Every visible label, placeholder, button, filter, modal title, empty state, validation message and toast is translated through the dictionary in `core.js`. Dynamic content is re-rendered on a `kma:lang` event without losing the current view.

## Features

### Catalog

- Server-side `?search=` across titles, descriptions, directors and cast.
- `?genre=` and `?year=` filters.
- `?ordering=-rating`, `-year`, `-created_at` and `title` sort modes.
- Debounced search, request sequencing to discard stale responses, URL synchronization and a reset action.
- The curated catalog ships fifty films with verified poster artwork and trailer links.
- Skeleton placeholders during the first catalog request.
- Card hover and focus quick actions for favorites and watchlist with guest sign-in feedback.

### Movie Dialog

- Full synopsis, director, cast, country, year, genres and rating badge.
- YouTube embed built only after host and video id validation, using `youtube-nocookie.com`.
- Like and dislike actions with `aria-pressed` state and refreshed counters.
- Favorite and watchlist toggles with immediate visual feedback.
- Similar films section with up to four other catalog films sharing at least one genre, clickable to switch the dialog smoothly.
- Live review list, posting form and author-only delete action.
- Owner-only film deletion with a two-step confirmation.
- Escape key, backdrop click and close button dismissal, plus body scroll locking.

### Poster Fallback

- When a film has no poster URL or the image fails to load, the dialog and cards swap in a styled cyber-glass cover built with safe DOM nodes.
- The cover shows the genre badge, release year and title typography without any broken image icon.

### Film Submission

- Validated title, year and rating fields with matching server ranges.
- Poster and trailer URL inputs.
- Auto-fill button that calls `GET /api/movies/lookup/?title=...` and maps the OMDb response into empty fields.
- Clear messaging when OMDb is not configured, returns no match or is unavailable.

### Profile

- Account header with avatar initial, display name, handle, email, join date and bio note.
- Favorites, watchlist and review counters.
- Favorites and Watchlist tabs with accessible tab semantics and animated card entry.
- Remove actions that call the matching delete endpoint and update the view instantly.
- Profile editor that patches first name, last name and email through the API.
- Bio note stored per account on the device because the backend user model has no bio column.

### Authentication

- Registration with username, email, password and confirmation.
- JWT login with profile hydration.
- Single-flight refresh token rotation and replay of the failed request once.
- Session clearing on expired credentials.
- Safe post-login redirects limited to `index.html` and `profile.html`.
- Flash messages survive navigation and appear as toasts.

## Security and XSS Controls

Untrusted values are never parsed as markup:

- No application file uses `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function`.
- Usernames, titles, descriptions, directors, cast, genres and review bodies are inserted with `textContent` or created through `document.createElement`.
- Lists are cleared with `replaceChildren()` instead of string markup.
- Poster URLs pass protocol validation and only `http:` or `https:` values are accepted. The local fallback is used otherwise.
- Trailer URLs are parsed and restricted to YouTube hosts before an embed URL is built from a validated video id.
- All external links use `rel="noopener noreferrer"`.
- No native `alert` or `confirm` dialogs remain. Feedback uses the accessible toast layer, and destructive actions use an inline two-step confirmation.
- Every page declares a Content Security Policy with `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, an explicit API `connect-src` and a YouTube-only `frame-src`.
- Pages contain no inline scripts, inline event handlers or style attributes.
- JWTs are kept in `localStorage` because the API returns them in JSON. The XSS controls above protect that storage, and refresh token rotation limits exposure.
- Django CORS and CSRF trusted origins are limited to the local frontend ports.

The static audit fails the build if a forbidden sink or inline handler appears, so these guarantees are enforced rather than documented only.

## Project Structure

```text
kma-films-web/
├── index.html              Catalog, movie dialog and film submission dialog
├── login.html              JWT sign in
├── register.html           Account creation
├── profile.html            Favorites, watchlist and profile editor
├── styles.css              Deep Space / Cyber-Glass design system
├── core.js                 Translations, API client, session, toasts, shared helpers
├── script.js               Catalog, filters, dialogs, votes, collections, reviews
├── login.js                Login form controller
├── register.js             Registration form controller
├── profile.js              Profile tabs, counts, removal and editing
├── images/
│   ├── default-poster.jpg  Poster fallback
│   └── favicon.svg         Brand mark
├── tests/
│   ├── static-checks.mjs   Syntax, DOM, CSP, i18n and XSS audit
│   └── e2e.mjs             Headless end-to-end verification
├── .github/workflows/ci.yml
├── package.json
└── README.md
```

## Local Setup

### 1. Start the backend

```bash
git clone https://github.com/le1zyyx/kma-films-api.git
cd kma-films-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_movies
python manage.py runserver 127.0.0.1:8000
```

The API must allow the frontend origins. The tracked defaults already allow `http://127.0.0.1:5500` and `http://localhost:5500`.

### 2. Start the frontend

```bash
git clone https://github.com/le1zyyx/kma-films-web.git
cd kma-films-web
python3 -m http.server 5500 --bind 127.0.0.1
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500). The API base is defined once in `core.js`:

```js
const API_BASE = 'http://127.0.0.1:8000/api';
```

Optional OMDb enrichment requires `OMDB_API_KEY` in the backend environment. Without it, the lookup endpoint returns a clean `503` response and the UI explains that the integration is disabled.

## API Integration

| Feature | Method and path |
| --- | --- |
| Catalog and filters | `GET /api/movies/?search=&genre=&year=&ordering=` |
| Movie details | `GET /api/movies/{id}/` |
| Add film | `POST /api/movies/` |
| Delete film | `DELETE /api/movies/{id}/` |
| Like / dislike | `POST /api/movies/{id}/like/`, `POST /api/movies/{id}/dislike/` |
| OMDb lookup | `GET /api/movies/lookup/?title=` |
| Favorites | `GET/POST /api/users/favorites/`, `DELETE /api/users/favorites/{movie_id}/` |
| Watchlist | `GET/POST /api/users/watchlist/`, `DELETE /api/users/watchlist/{movie_id}/` |
| Reviews | `GET/POST /api/movies/{id}/comments/`, `DELETE /api/comments/{id}/` |
| Profile | `GET/PATCH /api/users/profile/` |
| Register | `POST /api/auth/register/` |
| Login | `POST /api/auth/login/` |
| Refresh | `POST /api/token/refresh/` |
| Logout | `POST /api/auth/logout/` |

## Testing

Install the development tooling once:

```bash
npm ci
```

### Static checks

```bash
npm run check
```

The suite verifies:

- JavaScript syntax for every application script.
- HTML parsing with `parse5` and a valid HTML5 doctype.
- Local stylesheet, script, image and link references.
- CSP presence and required directives.
- Absence of inline scripts, inline handlers, inline styles and `javascript:` URLs.
- Absence of XSS sinks and native dialogs.
- EN and UA dictionary parity, duplicate keys and unknown translation keys.
- CI workflow coverage.

### End-to-end verification

Start the backend on port `8000` with seeded movies and the frontend on port `5500`, then run:

```bash
npm run test:e2e
```

The script launches an installed Chromium based browser in strict headless mode through `puppeteer-core`. It auto-detects Brave or Chrome on macOS and falls back to common Linux paths. Override the browser with `BROWSER_PATH` and the origins with `WEB_URL` and `API_URL`.

The flow verifies:

1. Catalog rendering and the hero statistics.
2. EN / UA switching, translation and persistence after reload.
3. Registration and navigation hydration.
4. Live search, genre filter, year filter and title / rating sorting against the API response.
5. Details dialog content and the YouTube trailer embed.
6. Similar films navigation inside the details dialog.
7. Like, dislike, favorite and watchlist actions, including card hover quick toggles and guest feedback.
8. Poster fallback cover after a failing image load and zero broken catalog images.
9. Profile Favorites / Watchlist tabs and bio editing.
10. OMDb auto-fill handling, including the disabled integration path.
11. Film submission, malicious title and review payloads, review deletion and owner film deletion.
12. Logout, token removal and login again.
13. Mobile layout without horizontal overflow.

Screenshots are written to `tests/artifacts/` and are ignored by Git.

## Continuous Integration

`.github/workflows/ci.yml` runs on pushes to `main`, pull requests and manual dispatch. It installs the locked tooling with `npm ci` on Node 22 and runs `npm run check`. Browser end-to-end tests stay local because they require the backend database and seeded content.

## Deployment Notes

Serve the repository over HTTPS behind a reverse proxy and keep the API origin in `connect-src`. Add transport and framing headers at the proxy level:

- `Strict-Transport-Security`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

The page level CSP already blocks inline scripts, object embeds and unapproved frames, and limits connections to the configured API.

## Known Constraints

- The backend user model exposes no bio field, so the profile bio note is stored per user id in `localStorage`.
- OMDb metadata depends on a backend API key.
- Remote posters come from the URLs stored in the database and degrade to the bundled fallback.
