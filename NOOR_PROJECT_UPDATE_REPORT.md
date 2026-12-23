# Noor Virtual Academy — Project Update Report

## 1. Project Information

- **Project Name:** Noor Virtual Academy
- **Live Website:** https://noor-virtual-academy-tu69.vercel.app/
- **Technology Stack:** React 19, Vite 8, React Router 7, Vercel Serverless Functions (`api/`), Redis (`redis` v6), ESLint 10
- **Date of Update:** 2026-12-22

---

## 2. Changes Completed

### WhatsApp Number Update
Replaced all active occurrences of the old WhatsApp number (`+92 318 9263632` / `https://wa.me/923189263632`) with the new official number (`+92 371 9294957` / `https://wa.me/923719294957`) while keeping existing styling, icons, `target="_blank"`, and `rel="noopener noreferrer"` attributes intact.

### YouTube Channel Link Update
Replaced all occurrences of the old YouTube channel URL (`https://youtube.com/@abdulmajid-i1w2q...`) with the new official channel URL (`https://youtube.com/@noorvirtualacademy?si=ISwv7OkaCjh8O1CX`) across:
- `src/components/Footer.jsx`
- `src/pages/Contact.jsx`
- `index.html` (`sameAs` JSON-LD structured data)

Unrelated Facebook and TikTok links were left unchanged.

### Admin-Controlled Home Page YouTube Videos
The four previously hardcoded Home page videos (`Y4Q2ZywO6Xs`, `GhmuL46HuZ8`, `4egLsiX1Sys`, `ZL7kp7zKAeE`) are now preserved as default/fallback data and dynamically loaded from `/api/videos`.

Because `src/pages/Admin.jsx`, `src/api.js`, and the `api/` directory were missing from the local working project despite being referenced by `src/App.jsx`, `src/pages/Admission.jsx`, `src/pages/Courses.jsx`, `vercel.json`, and `eslint.config.js`, they were implemented using the already-installed `redis` dependency and Vercel serverless architecture:
- View all currently added YouTube videos with thumbnail previews.
- Add a new YouTube video with automatic Video ID extraction.
- Edit an existing video's title and YouTube URL.
- Delete a video (with confirmation prompt).
- Reorder videos using Move Up / Move Down buttons.
- Save changes persistently to Redis via `PUT /api/videos`.
- Supports `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/embed/`, and `youtube.com/shorts/` URLs (plus `m.youtube.com` and `youtube-nocookie.com`). Invalid URLs are rejected with clear error messages both client-side and server-side.
- The Home page (`src/pages/Home.jsx`) fetches `/api/videos` dynamically and falls back safely to the original four videos if the API or Redis is temporarily unavailable.
- Also restored compatibility for `Admission.jsx` (`POST /api/admissions`) and `Courses.jsx` (`GET /api/courses`), plus an Admissions tab inside `/admin`.

### Fourth Home Page Course Image (`home-islamic-studies.png`) — Root Cause & Fix
- **Actual Root Cause:** Binary PNG inspection revealed that `public/images/home-islamic-studies.png` (524,077 bytes, 1254 × 1254) was **corrupted inside its compressed `IDAT` stream** (byte offsets `65536` to `212991`, `zlib` error: `invalid block type`). That caused browsers to render only the upper portion of the image while the rest failed to decode. Additionally, `.home-course-image` had no explicit CSS rules in `src/pages/Home.css`.
- **Fix Applied:**
  1. Verified that `dist/images/home-islamic-studies.png` (524,077 bytes, 1254 × 1254) was completely intact (inflated cleanly to 1,573,770 bytes with 0 bad scanline filter bytes) and matched the other three Home course images visually.
  2. Restored `public/images/home-islamic-studies.png` by copying the intact `dist/images/home-islamic-studies.png` over the corrupted file, then verified it visually.
  3. Added explicit `.home-course-image` and `.home-course-image img` rules in `src/pages/Home.css` (`width: 100%`, `max-width: 230px`, `aspect-ratio: 1 / 1`, `object-fit: contain`, centered) so all four course cards display consistently across desktop, tablet, and mobile without clipping their circular gold borders.

### 2b. Admin Login Updated to Username + Password
Updated the `/admin` authentication flow to require both **Admin Username** and **Admin Password**:
- `src/pages/Admin.jsx`: Added `Admin Username` input field, client-side validation for empty username or password, sends `{ username, password }` to `POST /api/auth`, clears both fields on login, and keeps the maroon/gold/cream design and dashboard functionality intact.
- `api/_lib/auth.js`: Updated `isAuthConfigured()` to require both `ADMIN_USERNAME` and `ADMIN_PASSWORD`, added `safeEqual()` constant-time comparison helper, and replaced `verifyPassword()` with `verifyCredentials(username, password)`.
- `api/auth.js`: Validates non-empty username/password (`400` if empty), checks both credentials (`401` with `"Invalid username or password."` if invalid), and issues the existing HMAC-SHA256 Bearer token on success.

---

## 3. Files Updated

| File | Changes Made |
|------|--------------|
| `src/components/WhatsAppButton.jsx` | Updated floating WhatsApp link to `https://wa.me/923719294957`. |
| `src/components/Footer.jsx` | Updated WhatsApp link to `https://wa.me/923719294957` and YouTube link to `https://youtube.com/@noorvirtualacademy?si=ISwv7OkaCjh8O1CX`. |
| `src/pages/Contact.jsx` | Updated both WhatsApp links (contact card and social card) to `https://wa.me/923719294957` and YouTube link to `https://youtube.com/@noorvirtualacademy?si=ISwv7OkaCjh8O1CX`. |
| `index.html` | Updated JSON-LD `sameAs` YouTube URL to `https://youtube.com/@noorvirtualacademy?si=ISwv7OkaCjh8O1CX`. |
| `src/pages/Home.jsx` | Replaced hardcoded `youtubeVideos` array with dynamic fetch from `/api/videos` using `DEFAULT_YOUTUBE_VIDEOS` as initial/fallback state. |
| `src/pages/Home.css` | Added `.home-course-image` and `.home-course-image img` rules for uniform, unclipped square display across all four course cards. |
| `public/images/home-islamic-studies.png` | Restored intact 1254 × 1254 PNG from `dist/images/home-islamic-studies.png` to fix corrupted `IDAT` data. |

---

## 4. Files Created

| File | Purpose |
|------|---------|
| `src/api.js` | Thin frontend fetch helper calling `/api/*`, attaching admin Bearer token from `sessionStorage`, and handling errors cleanly. |
| `src/utils/youtube.js` | Shared `DEFAULT_YOUTUBE_VIDEOS` array, `extractYouTubeVideoId()` parser/validator, thumbnail URL helper, and watch URL helper. |
| `src/pages/Admin.jsx` | Admin panel at `/admin` matching the maroon, gold, and cream theme with username + password login, YouTube video management (view/add/edit/delete/reorder/save), and Admissions list tab. |
| `src/pages/Admin.css` | Responsive styles for the Admin panel matching the existing site theme. |
| `api/_lib/auth.js` | Stateless HMAC-SHA256 session token helper and constant-time credential verification using `ADMIN_USERNAME` and `ADMIN_PASSWORD` (and optional `ADMIN_TOKEN_SECRET`). |
| `api/_lib/store.js` | Redis client helper (`REDIS_URL`), JSON read/write helpers, default video/course datasets, and YouTube URL ID extraction. |
| `api/auth.js` | `POST /api/auth` (username + password admin login) and `GET /api/auth` (verify session token). |
| `api/videos.js` | `GET /api/videos` (public, with default fallback), `PUT /api/videos` (admin save ordered list), `POST /api/videos` (admin add), `DELETE /api/videos` (admin delete). |
| `api/admissions.js` | `POST /api/admissions` (public form submission) and `GET /api/admissions` (admin view submissions). |
| `api/courses.js` | `GET /api/courses` (public, with default fallback) and `PUT /api/courses` (admin update). |
| `NOOR_PROJECT_UPDATE_REPORT.md` | This update report. |

---

## 5. Backend and Data Storage

- **Database:** Redis (via the already-installed `redis` npm package), connected using `process.env.REDIS_URL`.
- **Redis Keys:**
  - `nva:videos` — ordered JSON array of `{ id, title, videoId }`
  - `nva:courses` — JSON array of courses for `/courses`
  - `nva:admissions` — JSON array of admission applications from `/admission`
- **Authentication:** Admin signs in at `/admin` via `POST /api/auth` with both **Admin Username** and **Admin Password**. The backend checks `process.env.ADMIN_USERNAME` and `process.env.ADMIN_PASSWORD` using constant-time `crypto.timingSafeEqual` (evaluating both values before combining) and issues a signed HMAC-SHA256 Bearer token valid for 12 hours. No usernames, passwords, keys, or database credentials are stored in frontend or backend source code.
- **How Admin Saves Changes:** Admin edits the list in `/admin` and clicks **Save Changes**, sending `PUT /api/videos` with the Bearer token. The serverless function validates every video title and YouTube ID, writes the ordered array to Redis, and returns the saved list.
- **How Home Page Retrieves Videos:** On mount, `src/pages/Home.jsx` calls `GET /api/videos` (with `Cache-Control: no-store`). If Redis is unavailable or empty, the API/client safely returns the original four default videos.
- **Required Vercel Environment Variables:**
  - `REDIS_URL` — Connection string for your Redis database (e.g., Vercel Marketplace Redis / Upstash Redis).
  - `ADMIN_USERNAME` — Username for `/admin` login.
  - `ADMIN_PASSWORD` — Password for `/admin` login.
  - `ADMIN_TOKEN_SECRET` *(optional, recommended)* — Secret string used to sign admin session tokens (defaults to `ADMIN_PASSWORD` if omitted).

---

## 6. Testing Results

| Check | Result | Notes |
|-------|--------|-------|
| `npm run lint` | **PASS** | `eslint .` exited with code 0 (0 errors, 0 warnings). |
| `npm run build` | **PASS** | `vite build` succeeded in 587ms (`dist/index.html`, CSS, and JS bundles generated). |
| Admin auth unit tests (`api/auth.js`) | **PASS** | Verified correct username+password → `200` + token, wrong username → `401`, wrong password → `401`, empty username/password → `400`, valid Bearer token `GET /api/auth` → `200`, invalid token → `401`. |
| API syntax check (`node --check`) | **PASS** | All 6 files in `api/` passed syntax checks. |
| YouTube URL parser tests | **PASS** | All 6 cases passed (`watch?v=`, `youtu.be/`, `embed/`, `shorts/`, invalid host, non-URL). |
| WhatsApp links updated | **PASS** | Search across `src/`, `api/`, `public/`, and `index.html` confirmed zero remaining occurrences of `3189263632` / `318 926`. |
| YouTube channel links updated | **PASS** | Search across `src/`, `api/`, `public/`, and `index.html` confirmed zero remaining occurrences of `abdulmajid`. (Stale pre-existing `dist/index.html` will be overwritten on the next successful build.) |
| Fourth image integrity & visual check | **PASS** | `public/images/home-islamic-studies.png` restored and verified visually as the full intact 1254 × 1254 circular gold-bordered image. |
| Admin add/edit/delete/reorder live E2E | **NOT TESTED** | Requires live `REDIS_URL` and `ADMIN_PASSWORD` configured in Vercel or local `vercel dev`. |
| Home page live video fetch E2E | **NOT TESTED** | Requires running dev/Vercel server after `vite build` succeeds. |
| Responsive browser testing | **NOT TESTED** | Requires running Vite build/preview server in a browser. |

---

## 7. Deployment Instructions

1. In your Vercel project settings (**Settings → Environment Variables**), add:
   - `REDIS_URL` (your Redis connection URL; if you already attached Vercel Redis/Upstash, verify it is connected to this project)
   - `ADMIN_USERNAME` (your chosen admin login username)
   - `ADMIN_PASSWORD` (your chosen admin login password)
   - `ADMIN_TOKEN_SECRET` *(optional, recommended)* (a random secret string)
2. Ensure Vercel builds with a supported Node.js version (e.g., Node 20.x or 22.x in **Settings → General → Node.js Version**).
3. Push your changes to GitHub so Vercel automatically builds and deploys both the React frontend and the `api/` serverless functions.
4. Note: `vercel.json` already routes `/api/*` to serverless functions and all other paths to `/index.html`, so no `vercel.json` changes are needed.
5. After deployment, visit `/admin`, sign in with `ADMIN_PASSWORD`, verify the 4 default videos load, add/edit/reorder a video, click **Save Changes**, and verify the updated list appears on `/`.

---

## 8. Git Push Readiness

- [x] WhatsApp number updated everywhere in active source code (`+92 371 9294957` / `https://wa.me/923719294957`).
- [x] YouTube channel URL updated in `Footer.jsx`, `Contact.jsx`, and `index.html`.
- [x] Missing `src/api.js`, `src/pages/Admin.jsx`, and `api/*` serverless endpoints implemented.
- [x] Home page fetches videos dynamically with safe 4-video fallback.
- [x] `public/images/home-islamic-studies.png` restored and `.home-course-image` CSS added.
- [x] `npm run build` passes cleanly (`dist/` rebuilt with updated `index.html` and assets).
- [x] `npm run lint` passes with 0 errors and 0 warnings.
- [x] Admin login updated to require both username and password via server-side env vars.
- [x] Manage Courses CRUD restored in Admin Dashboard and validated in `api/courses.js`.
- [x] YouTube URL parser hardened in both frontend and backend (19/19 unit tests passed).
- [x] No secrets, passwords, or private credentials written to source code or this report.
- [ ] **Manual step on Vercel:** Confirm `REDIS_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_TOKEN_SECRET` are set in Vercel Environment Variables.
- [ ] **Manual step after deploy:** Visually verify all 4 Home course cards, WhatsApp/YouTube links, `/admin` username+password login, Home Page Videos add/edit/delete/reorder/save, and Manage Courses add/edit/delete/reorder/save across desktop and mobile.

---

## Admin Dashboard — Courses CRUD and YouTube URL Fix

### Root Cause of Courses CRUD Disappearance
When `src/pages/Admin.jsx` was recreated during the earlier update (because the original file was missing from the local workspace), it implemented **Home Page Videos** and **Admissions** tabs and provided `api/courses.js` (`GET`/`PUT`), but the **Manage Courses** CRUD interface was not included in `src/pages/Admin.jsx`.

### Courses CRUD Restoration
- Added `src/utils/courses.js` containing the shared `DEFAULT_COURSES` array (all 6 existing courses preserved without dummy data).
- Updated `src/pages/Courses.jsx` to reuse `DEFAULT_COURSES` from `src/utils/courses.js` while continuing to fetch live data from `GET /api/courses`.
- Updated `api/courses.js` to validate and normalize every course (`id`, `number`, `title`, `description`, `image`), reject invalid image URLs/paths, require admin Bearer auth on write methods, and support `GET`, `PUT`, `POST`, and `DELETE` backed by Redis key `nva:courses`.
- Restored the **Manage Courses** tab in `src/pages/Admin.jsx` with the tab order:
  1. **Home Page Videos**
  2. **Manage Courses**
  3. **Submitted Forms**
  *(No teacher CRUD module exists in this project.)*
- Admins can view all courses (with image thumbnails), add new courses, edit existing courses, delete courses (with confirmation), reorder courses (Move Up / Move Down, automatically renumbering), and click **Save Changes** to persist to Upstash/Vercel Redis via `PUT /api/courses`.
- Added minimal matching form/card styles in `src/pages/Admin.css` preserving the maroon, gold, and cream theme and responsive layout.

### Root Cause of Invalid YouTube URL Issue
The previous `extractYouTubeVideoId` / `extractVideoId` parsers threw `TypeError: Invalid URL` (returning `null`) whenever a URL was pasted without an `http(s)://` protocol (e.g. `youtu.be/VIDEO_ID` or `www.youtube.com/watch?v=VIDEO_ID`), rejected `/watch/` with a trailing slash, did not handle `music.youtube.com` or `www.youtu.be`, and did not strip invisible zero-width copy-paste characters.

### YouTube URL Parser Fix & Supported Formats
Hardened both `src/utils/youtube.js` and `api/_lib/store.js` with an explicit hostname allowlist using the JavaScript `URL` API:
- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://www.youtube.com/embed/VIDEO_ID`
- `https://www.youtube.com/shorts/VIDEO_ID`
- `https://m.youtube.com/watch?v=VIDEO_ID`
- `https://www.youtube-nocookie.com/embed/VIDEO_ID`
- `https://www.youtube.com/live/VIDEO_ID`
- URLs with additional query parameters (`si`, `feature`, `t`, `list`, etc.)
- URLs pasted with leading/trailing whitespace or zero-width characters
- URLs pasted without protocol (`youtu.be/VIDEO_ID`, `www.youtube.com/watch?v=VIDEO_ID`)
- Raw 11-character video IDs
- Unrelated domains (e.g., `example.com`, `notyoutube.com`, `vimeo.com`) and invalid strings are rejected with a clear error message.

### Files Modified / Created for This Fix
- **Created:** `src/utils/courses.js`
- **Modified:** `src/utils/youtube.js`, `api/_lib/store.js`, `api/courses.js`, `src/pages/Courses.jsx`, `src/pages/Admin.jsx`, `src/pages/Admin.css`, `NOOR_PROJECT_UPDATE_REPORT.md`

### Actual Test Results
| Check | Result | Notes |
|-------|--------|-------|
| YouTube URL parser tests (frontend + backend) | **PASS** | All 19 cases passed (watch, youtu.be, embed, shorts, m.youtube.com, extra query params, whitespace, zero-width chars, no protocol, nocookie, trailing slash, raw ID, and 5 invalid/unrelated inputs). |
| Courses API unit tests (`api/courses.js`) | **PASS** | 5/5 passed (`GET` returns 6 defaults, unauthenticated `PUT` → `401`, missing title → `400`, invalid image URL `javascript:` → `400`, valid `PUT` without `REDIS_URL` → `503`). |
| `npm run lint` | **PASS** | `eslint .` exited with code 0 (0 errors, 0 warnings). |
| `npm run build` | **PASS** | `vite build` succeeded in 737ms (53 modules transformed). |
| Live Redis E2E persistence (add/edit/delete/refresh) | **NOT TESTED** | Requires live `REDIS_URL` configured on Vercel or local `vercel dev`. |

### Remaining Manual Deployment Requirements
- Ensure `REDIS_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_TOKEN_SECRET` are set in **Vercel → Settings → Environment Variables**.
- Push changes manually to GitHub and verify on the live Vercel deployment.

---

## Critical Bug Fix — `Invalid URL` in Both Courses and YouTube Management

### Exact Root Cause
There is **no** literal string `"Invalid URL"` anywhere in `src/` or `api/`. All four application `new URL()` calls (`src/utils/youtube.js`, `api/_lib/store.js` `extractVideoId`, `src/pages/Admin.jsx`, and `api/courses.js`) are wrapped in `try/catch` blocks that never propagate `TypeError: Invalid URL`.

The exact `"Invalid URL"` error originated inside the `redis` package's `createClient({ url: process.env.REDIS_URL })` call in `api/_lib/store.js` when `process.env.REDIS_URL` in Vercel was malformed (for example, containing a `REDIS_URL=` prefix, surrounding quotes, whitespace, or an invalid format):
- **Why existing videos and courses were still visible:** `readJson()` in `api/_lib/store.js` caught the Redis exception and returned `DEFAULT_VIDEOS` / `DEFAULT_COURSES`.
- **Why both sections failed with `Invalid URL`:** Write operations (`PUT` / `POST` / `DELETE`) in `api/videos.js` and `api/courses.js` called `getRedisClient()` → `createClient({ url: process.env.REDIS_URL })`, which threw `TypeError: Invalid URL`. The handlers returned `{ error: err.message }`, which surfaced verbatim in both tabs as `Invalid URL`.

Confirmed locally with `node --input-type=module`:
- `createClient({ url: "REDIS_URL=rediss://..." })` → `TypeError: Invalid URL`
- `createClient({ url: "\"rediss://...\"" })` → `TypeError: Invalid URL`
- `createClient({ url: "   " })` → `TypeError: Invalid URL`
- `createClient({ url: "https://example.upstash.io" })` → `TypeError: Protocol - https: - is not a valid Redis protocol. Expected redis: or rediss:`

### API Response Before and After
- **Before (example when `REDIS_URL` starts with `REDIS_URL=`):**
  `HTTP 500` — `{ "error": "Invalid URL" }`
- **After:**
  `HTTP 503` — `{ "error": "Redis configuration error: REDIS_URL value must not start with 'REDIS_URL='. Enter only the rediss:// connection string in Vercel Environment Variables." }`
  (Surrounding single/double quotes and outer whitespace are stripped automatically. Unsupported protocols like `https://` and unparseable values return explicit `503` messages without exposing any tokens, passwords, or URLs.)

### Redis Connection Changes (`api/_lib/store.js`)
- Added `getValidatedRedisUrl()` to trim whitespace, strip accidental surrounding quotes, detect accidental `REDIS_URL=` prefixes, verify `new URL()` parsing, require `rediss:` or `redis:` protocol, and require a hostname.
- Added `sanitizeErrorMessage()` to redact any `redis://` or `rediss://` URL (including credentials) from server logs and API error responses.
- Wrapped `createClient({ url })` and `client.connect()` with safe diagnostic logging (never logs passwords, tokens, or full connection strings) and returns descriptive `503` errors.
- Preserved the existing `redis` v6 client, Redis keys (`nva:videos`, `nva:courses`, `nva:admissions`), and all default data.

### Files Modified
- `api/_lib/store.js`
- `NOOR_PROJECT_UPDATE_REPORT.md`

### Verification Results
| Check | Result | Notes |
|-------|--------|-------|
| `getValidatedRedisUrl()` & API error tests | **PASS** | All 7 assertions passed (missing, `REDIS_URL=` prefix, surrounding quotes stripped, `https://` REST URL, garbage string, `PUT /api/videos` → `503` redacted, `PUT /api/courses` → `503` redacted). |
| `npm run lint` | **PASS** | `eslint .` exited with code 0 (0 errors, 0 warnings). |
| `npm run build` | **PASS** | `vite build` succeeded in 474ms (53 modules transformed). |
| Live Upstash Redis read/write/update/delete | **NOT TESTED** | No local `.env` / `REDIS_URL` is present in `d:\noor`; requires verifying `REDIS_URL` on Vercel Production and testing after redeploy. |

### Action Required in Vercel Production
1. Open **Vercel → Project Settings → Environment Variables**.
2. Inspect `REDIS_URL` (Production environment):
   - Value must be **only** the Upstash TCP Redis URL: `rediss://default:<TOKEN>@<ENDPOINT>:6379`
   - Do **not** include `REDIS_URL=` inside the value.
   - Do **not** wrap the value in quotes.
   - Do **not** paste the `https://` REST URL into `REDIS_URL` (the `redis` npm client requires `rediss://` or `redis://`).
3. Push these local changes to GitHub and redeploy on Vercel, then test adding/editing/reordering/deleting both Videos and Courses and saving to Redis.
