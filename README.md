# AuthentiArt

AuthentiArt is a platform where creators register images and videos with a SHA-256 fingerprint and a system
timestamp, receive an AI-assisted estimate of whether the work is human-made, AI-generated or AI-assisted, and
where anyone can play the Human vs AI Challenge. It is the group project for **Fundamentals of Programming (FOP),
Universiti Malaya, Track 6: Creative Content & Media**.

- **Backend:** Java (no Java Collections: plain arrays with counters), custom exceptions, text-file storage.
- **Frontend:** HTML, CSS and JavaScript, served by the Java backend itself (`com.sun.net.httpserver.HttpServer`).
- **AI:** a heuristic check in Java plus a vision AI service called from the Java backend.

Detection results are estimates. A timestamp shows when a file was uploaded to AuthentiArt, not when it was made.

## Live demo

The system is deployed on Render (free plan) using the `Dockerfile` in the project root:

**<https://authentiart.onrender.com/>** (replace with the real address)

Notes for testers:

- The free plan sleeps after about 15 minutes without visitors. The first page load after that can take about 1 minute.
- Use the test accounts below. Sample data is restored from `data-sample/` whenever the server restarts, so works
  uploaded on the live site may disappear after a restart.
- The AI service key is stored only on the server (as an environment variable). It is never in this repository. If the
  AI service is unavailable, the system falls back to the heuristic analysis and the report says so.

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

On a hosting server there is no `config.txt`. Set `API_URL`, `API_KEY` and `MODEL` as environment variables instead
(the program reads them when `config.txt` does not have the value). The server port is read from the `PORT`
environment variable and defaults to 8080.

### Deploy with Docker (for example on Render)

The `Dockerfile` compiles the project with JDK 17 and starts `authentiart.server.ApiServer`. Create a Docker web
service from this repository, then add `API_URL`, `API_KEY` and `MODEL` (we use `ilmu-vision-v1.3`) as environment
variables. Do not commit a real API key.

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

## Current status

All features are implemented and the system is deployed (see **Live demo** above): registration and login, photo and
video upload with SHA-256 fingerprint and detection report, certificates, Provenance Lookup, My works, the Human vs AI
Challenge with leaderboard, and admin review of disputed works.

Known limitation: AI detection results are estimates. Some realistic AI-generated images may be classified as human-made.
When the creator's declaration and the detection result disagree, the work is marked Disputed for admin review.
