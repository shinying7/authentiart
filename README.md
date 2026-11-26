# AuthentiArt

AuthentiArt is a platform where creators register images and videos with a SHA-256 fingerprint and a system
timestamp, receive an AI-assisted estimate of whether the work is human-made, AI-generated or AI-assisted, and
where anyone can play the Human vs AI Challenge. It is the group project for **Fundamentals of Programming (FOP),
Universiti Malaya, Track 6: Creative Content & Media**.

- **Backend:** Java (no Java Collections: plain arrays with counters), custom exceptions, text-file storage.
- **Frontend:** HTML, CSS and JavaScript, served by the Java backend itself (`com.sun.net.httpserver.HttpServer`).
- **AI:** a heuristic check in Java plus a vision AI service called from the Java backend.

Detection results are estimates. A timestamp shows when a file was uploaded to AuthentiArt, not when it was made.

## Requirements

- JDK 17 or newer (check with `javac -version`)
- A web browser

## Run

From the project root (the folder that contains `src/`, `frontend/` and `data-sample/`):

| System | Command |
|---|---|
| Windows | `run.bat` |
| Mac / Linux | `./run.sh` |
| VS Code | Install the *Extension Pack for Java*, open this folder, and click **Run** above `main` in `src/authentiart/server/ApiServer.java` |

Then open <http://localhost:8080>. Check the backend with <http://localhost:8080/api/ping>.

On the first run the server copies `data-sample/` into `data/` and `uploads/`. To start again from the sample data,
stop the server and delete the `data/` and `uploads/` folders. Frontend files (HTML, CSS, JavaScript) can be edited and
refreshed without restarting; Java changes need a restart.

### Test accounts (sample data)

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin |
| `aina` | `password123` | Creator |
| `chloe` | `password123` | Creator |
| `ben` | `password123` | Viewer |

### AI service key

Copy `config.example.txt` to `config.txt` and fill in the values. `config.txt` is ignored by Git. Without a key the
system still runs and falls back to the heuristic analysis.

## Project layout

```
src/authentiart/
  exception/   custom exceptions
  model/       User (Creator, Viewer, Admin), MediaItem (PhotoItem, VideoItem), DetectionResult, ChallengeRecord, AnswerResult
  manager/     UserManager, MediaManager, AIDetector, AdminManager, ChallengeManager
  routes/      HTTP endpoints (AuthRoutes, MediaRoutes, LookupRoutes, ChallengeRoutes, AdminRoutes)
  server/      ApiServer (starts the server, serves the frontend)
  util/        TextFile, HashUtil, HttpUtil, AuthGuard, AppConfig
frontend/      HTML pages, css/style.css, js/api.js, js/layout.js
data-sample/   sample data copied to data/ on the first run
docs/          API contract, team guide and one guide per member
```

## For the team

Read `docs/TEAM_GUIDE.md` first, then your own guide in `docs/guides/`. The frontend and backend agree on
`docs/API.md`. Each file has exactly one owner; work on your own branch and open a Pull Request.

| Member | Guide | Owns |
|---|---|---|
| A (Leader) | `docs/guides/A-leader.md` | media core, upload, detection report page, shared files, merging |
| B | `docs/guides/B-auth.md` | users, login, permissions, Provenance Lookup, badge |
| C | `docs/guides/C-ai-admin.md` | AI detection, admin review |
| D | `docs/guides/D-challenge.md` | challenge, leaderboard, gallery, home page |

## Current status

Milestone M1 (skeleton): the project compiles, the server starts, the shared frontend and sample data work, and every
endpoint other than `/api/ping` answers `501 NotImplemented` until its owner implements it.
