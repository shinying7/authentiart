# AuthentiArt API Contract (v2)

> This file is the contract between the frontend and the backend. **Only the Leader (A) may change it**, and only after telling the group.
> The frontend always calls the same origin (`http://localhost:8080`). The Java server serves both the static pages and the `/api/...` endpoints.

## 0. Conventions

- After login the frontend keeps the token in `sessionStorage` and sends it on every request in the header `X-Token: <token>`.
  - Exception: `<img src>` and `<video src>` cannot send headers, so `/api/media/file` also accepts `?token=<token>`.
- Every response is JSON with fixed field names (the frontend uses `fetch` and `res.json()`).
- Success: `{"ok":true, ...}` with HTTP 200.
- Failure: `{"ok":false,"error":"DuplicateUploadException","message":"Text shown to the user"}` with HTTP 400 (401 not logged in, 403 wrong role).
- `error` is the custom exception class name, so the frontend can react to specific errors.
- Build JSON by hand with `StringBuilder`. **Do not use Gson or Jackson** (they use Collections internally). Always escape strings with `HttpUtil.jsonString(String)`.
- File upload: the request body is the raw file bytes (no multipart). Other values go in URL parameters.
- Timestamp format everywhere: `yyyy-MM-dd'T'HH:mm:ss` (e.g. `2026-11-26T14:30:00`). Use `DateTimeFormatter.ofPattern(...)`. Do **not** use `LocalDateTime.toString()` (it drops the seconds when they are zero).

## 1. Enumerations (exact spelling, shared by everyone)

| Name | Values |
|---|---|
| role | `CREATOR` `VIEWER` `ADMIN` |
| declared (creator's declaration) | `HUMAN` `AI` `AI_ASSISTED` |
| detectedLabel (system result) | `LIKELY_HUMAN` `UNCERTAIN` `LIKELY_AI` |
| status | `PENDING` `VERIFIED` `DISPUTED` `REJECTED` |
| finalLabel (confirmed answer) | `HUMAN` `AI` `AI_ASSISTED` `NONE` (not confirmed yet) |
| mediaType | `PHOTO` `VIDEO` |
| guess (Challenge) | `HUMAN` `AI` |

## 2. Endpoints

### Accounts (owner: B, class `AuthRoutes`)

| Method | Path | Parameters | Success response |
|---|---|---|---|
| POST | `/api/register` | `username` `password` `role` (CREATOR or VIEWER) | `{ok, userId}` |
| POST | `/api/login` | `username` `password` | `{ok, token, userId, username, role}` |
| POST | `/api/logout` | token header | `{ok}` |
| GET | `/api/me` | token header | `{ok, userId, username, role, registeredDate, mediaCount, verifiedHumanCount, hasBadge}` |

`hasBadge` is `true` when `verifiedHumanCount >= 3` (computed live, never stored).
Possible errors: `DuplicateUsernameException` `InvalidInputException` `InvalidLoginException` `UnauthorizedException`

### Upload and works (owner: A, class `MediaRoutes`)

| Method | Path | Parameters | Success response |
|---|---|---|---|
| POST | `/api/upload` | `filename` `declared`, body = file bytes, CREATOR only | `{ok, mediaId, mediaType, status, needsFrames, message}` |
| POST | `/api/upload/frame` | `mediaId` `index` (starts at 0), body = JPEG bytes | `{ok, received}` |
| POST | `/api/analyze` | `mediaId` (call after all video frames are sent; images are analysed during upload) | `{ok, mediaId, status, detectedLabel, confidence, message}` |
| GET | `/api/media/mine` | token header | `{ok, items:[MediaSummary...]}` |
| GET | `/api/media/detail` | `id` | `{ok, item:MediaDetail}` (uploader and ADMIN can always see it; VERIFIED works are visible to everyone logged in) |
| GET | `/api/media/file` | `id` (+ `token` param for `<img>`/`<video>`) | raw file bytes |
| GET | `/api/media/certificate` | `id` | plain-text provenance certificate download (file name, SHA-256, timestamp, declared type, detection result, disclaimer) |
| GET | `/api/gallery` | none | `{ok, items:[MediaSummary...]}` (VERIFIED only) |

`needsFrames`: `true` after a video upload. The frontend then captures 5 frames, POSTs each to `/api/upload/frame`, and finally POSTs `/api/analyze`. It is always `false` for images.

Possible errors: `UnsupportedFileTypeException` `FileTooLargeException` `DuplicateUploadException` (the `message` includes the original uploader and time).

`DisputedDeclarationException` does **not** make the request fail. The upload succeeds, `status` is `DISPUTED`, and `message` says the work was sent for admin review.

**MediaSummary**: `{id, mediaType, originalName, creatorName, creatorHasBadge, declared, detectedLabel, confidence, status, finalLabel, timestamp}`

**MediaDetail** = MediaSummary + `{hash, heuristicScore, aiScore, aiProbability, usedFallback, explanation}`

### Provenance Lookup (owner: B, class `LookupRoutes`)

| Method | Path | Parameters | Success response |
|---|---|---|---|
| POST | `/api/lookup` | body = file bytes. **No login required.** | `{ok, found, mediaId, creatorName, timestamp, status}` (`found:false` has no other fields) |

Lookup compares the SHA-256 of the file with all registered works (any status) and returns the earliest registered submission. It only matches **identical** files; cropped or re-compressed copies will not match, and the page must say so.

### Challenge (owner: D, class `ChallengeRoutes`)

| Method | Path | Parameters | Success response |
|---|---|---|---|
| GET | `/api/challenge/next` | token header | `{ok, empty:false, mediaId, mediaType}` or `{ok, empty:true}` |
| POST | `/api/challenge/answer` | `mediaId` `guess` | `{ok, correct, aiCorrect, finalLabel, detectedLabel, confidence, explanation, pointsEarned, streak, totalScore}` |
| GET | `/api/challenge/me` | token header | `{ok, totalScore, currentStreak, bestStreak, answered, correct, aiCorrect}` |
| GET | `/api/leaderboard` | none | `{ok, top:[{rank, username, totalScore, bestStreak, accuracy}], humanAccuracy, aiAccuracy}` |

`/api/challenge/next` must **never** reveal `finalLabel` or `detectedLabel`. Show the media with `/api/media/file?id=..&token=..`.
Possible errors: `AlreadyAnsweredException` `InvalidInputException`

### Admin (owner: C, class `AdminRoutes`, every endpoint requires ADMIN)

| Method | Path | Parameters | Success response |
|---|---|---|---|
| GET | `/api/admin/disputed` | none | `{ok, items:[MediaDetail...]}` |
| POST | `/api/admin/review` | `mediaId` `decision` (HUMAN, AI or REJECT) | `{ok, status, finalLabel}` |
| POST | `/api/admin/addknown` | `filename` `label` (HUMAN or AI), body = file bytes | `{ok, mediaId}` |
| GET | `/api/admin/stats` | none | `{ok, users, creators, viewers, media, verified, disputed, rejected, challengeAnswers}` |

## 3. Frontend pages and owners

| Page | Owner | Endpoints used |
|---|---|---|
| `index.html` (home, intro, stats) | D | `/api/leaderboard` `/api/gallery` |
| `login.html` `register.html` | B | `/api/login` `/api/register` |
| `lookup.html` | B | `/api/lookup` |
| `upload.html` | A | `/api/upload` `/api/upload/frame` `/api/analyze` |
| `my-works.html` | A | `/api/me` `/api/media/mine` `/api/media/certificate` |
| `report.html` (detection report page) | A | `/api/media/detail` `/api/media/file` |
| `gallery.html` | D | `/api/gallery` |
| `challenge.html` | D | `/api/challenge/*` |
| `leaderboard.html` | D | `/api/leaderboard` |
| `admin.html` | C | `/api/admin/*` |
| Shared: `css/style.css` `js/api.js` `js/layout.js` | A (Leader) | `/api/me` (navbar badge) |
