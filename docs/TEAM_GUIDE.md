# AuthentiArt Team Guide

> Read this first, then your personal guide in `docs/guides/`. Endpoint details are in `docs/API.md`.
> Goal: four people work in parallel, the pieces merge without conflicts, the system runs, and the report and video match the code.

## 1. Red lines (breaking any of these can cost heavy marks or disqualify us)

1. **No Java Collections.** `ArrayList`, `LinkedList`, `HashMap`, `HashSet`, `List<>`, `Map<>`, `Set<>` and `Stream` are all forbidden.
   - Store objects only in plain arrays plus a counter, e.g. `MediaItem[] items; int itemCount;`.
   - Write sorting and searching yourself (bubble sort, selection sort, linear search).
   - Easy to miss: `Files.readAllLines()` (returns a List), `Properties` (a Hashtable), `Arrays.asList`, any JSON library, `String.chars()` (a Stream).
   - Allowed: arrays, `String.split` (returns an array), `StringBuilder`, `Random`, `LocalDateTime`, `MessageDigest`, `HttpClient`, `System.arraycopy`, `BufferedReader`, `javax.imageio.ImageIO`.
2. **All logic lives in the Java backend.** The frontend only displays things and sends requests. No scoring, validation rules or data storage in JavaScript (do not use `localStorage` as a database).
   - **Decision (Leader): video frame capture in the browser is accepted.** The browser only captures 5 frames with `<canvas>` and sends the image bytes to Java. Hashing, analysis and every decision happen in Java. Say this clearly in report section 3.5 and in the video.
3. **The AI API is called only from Java.** The API key lives in `config.txt` (git-ignored) and never appears in frontend code or in the repository.
4. **All data is saved to text files and reloaded on restart** (formats in section 4).
5. **Everyone must understand and be able to explain their own code.** The video requires each member to present their part. It does not matter whether the code came from you, a tutorial or an AI tool: you must be able to answer "why is this line written this way?".
6. **Everything in the report must exist in the code.** Never tick Yes in the Checklist for something that is not working.

## 2. File ownership (this is what prevents conflicts)

**Rule: one file, one owner. If you need a change in someone else's file, ask them (group chat or GitHub Issue) and let them make it.**
Shared files (marked ★) can only be changed by the Leader.

| Path | Owner |
|---|---|
| ★ `exception/*` (all exception classes; the Leader creates the skeleton, then each person owns theirs) | see personal guides |
| ★ `util/TextFile.java` `util/HashUtil.java` `util/HttpUtil.java` | A |
| ★ `server/ApiServer.java` (only starts the server and registers routes, no business logic) | A |
| `model/MediaItem.java` `PhotoItem.java` `VideoItem.java` | A |
| `manager/MediaManager.java` `routes/MediaRoutes.java` | A |
| `model/User.java` `Creator.java` `Viewer.java` `Admin.java` | B |
| `manager/UserManager.java` `routes/AuthRoutes.java` `routes/LookupRoutes.java` `util/AuthGuard.java` | B |
| `model/DetectionResult.java` `manager/AIDetector.java` | C |
| `manager/AdminManager.java` `routes/AdminRoutes.java` | C |
| `model/ChallengeRecord.java` `model/AnswerResult.java` `manager/ChallengeManager.java` `routes/ChallengeRoutes.java` | D |
| ★ `frontend/css/style.css` `frontend/js/api.js` `frontend/js/layout.js` | A |
| `frontend/*.html`, `frontend/css/pages/*.css`, `frontend/js/pages/*.js` | per the page table in API.md section 3 |
| `docs/API.md` `docs/TEAM_GUIDE.md` `README.md` | A |
| `docs/guides/X.md` | the matching member may add notes to their own guide |

**Page-specific styles go in your own `css/pages/<page>.css` and scripts in `js/pages/<page>.js`.** Never edit `style.css`. If you need a new global style (for example a new button style), ask the Leader.

## 3. Git workflow (the Leader controls main)

```
main                  <- always compiles and runs; only the Leader merges into it
├── feature/a-media
├── feature/b-auth
├── feature/c-ai
└── feature/d-challenge
```

1. Everyone works only on their own branch: `git checkout -b feature/b-auth`.
2. At the start of each work session: `git pull origin main`, then `git merge main` into your branch. If there is a conflict, tell the group immediately.
3. Commit in small steps with a tag: `[B] add register validation`.
4. When a feature is done, open a **Pull Request**. The Leader reviews it: does it compile, does it run, does it touch only the author's files, does it contain any Collections?
5. **The Leader enables Branch protection on main** in GitHub settings (require a Pull Request, no direct pushes).
6. Do not commit `config.txt`, `out/`, `*.class`, or runtime data in `data/*.txt`, `uploads/`, `certificates/` (already in `.gitignore`). Sample data goes in `data-sample/`.
7. If you are not comfortable with Git commands, use GitHub Desktop or the Source Control panel in VS Code.
8. Before opening a PR run `git diff main --stat` and check that you only changed your own files.

### Build and run (everyone uses JDK 17)

- In VS Code install the **Extension Pack for Java**, open the project root, and click Run above `main` in `ApiServer.java`.
- Or from the command line (**always from the project root**, because the program uses relative paths to `data/` and `frontend/`): `run.bat` on Windows, `./run.sh` on Mac/Linux. Both compile with `javac -sourcepath src`, which builds every class that `ApiServer` uses, so a new class only needs to be referenced from your routes or managers.
- Open `http://localhost:8080` (check the backend alone with `http://localhost:8080/api/ping`). **Frontend files can be edited and refreshed without restarting**; Java changes need a recompile and restart.
- The server uses the default single-thread executor, so no thread-safety code is needed. Please do not change it to multi-threaded.

## 4. Data file formats (shared by everyone)

Delimiter is always `|`. **Before writing any user-entered text (username, file name, explanation) to a file, replace `|` and line breaks with a space**, otherwise the file cannot be read back correctly. When loading, **skip corrupted lines** (wrong number of fields) and continue; never crash.

| File | Owner | Format | Example |
|---|---|---|---|
| `data/users.txt` | B | `TYPE\|ID\|Username\|PasswordHash\|RegisteredDate` | `CREATOR\|U001\|aina\|5e88...\|2026-11-26` |
| `data/media.txt` | A | `TYPE\|ID\|CreatorID\|OriginalName\|StoredName\|Hash\|Declared\|DetectedLabel\|Confidence\|Status\|FinalLabel\|Timestamp\|TimesShown\|TimesWrong` | `PHOTO\|M001\|U001\|sunset.jpg\|M001.jpg\|a3f1...\|HUMAN\|LIKELY_HUMAN\|85\|VERIFIED\|HUMAN\|2026-11-26T14:30:00\|4\|1` |
| `data/reports.txt` | A (writes), C (supplies the data) | `MediaID\|HeuristicScore\|AIScore\|AIProbability\|UsedFallback\|Explanation` | `M001\|70\|88\|12\|false\|Camera EXIF present; natural noise` |
| `data/challenge_scores.txt` | D | `UserID\|TotalScore\|CurrentStreak\|BestStreak\|Answered\|Correct\|AICorrect` | `U002\|120\|3\|5\|14\|10\|8` |
| `data/challenge_answers.txt` | D | `UserID\|MediaID\|Guess\|WasCorrect\|AIWasCorrect\|Timestamp` | `U002\|M001\|HUMAN\|true\|true\|2026-11-26T15:02:11` |

- `TYPE`: users use `CREATOR/VIEWER/ADMIN`; media uses `PHOTO/VIDEO`.
- IDs: `U` + three digits (`U001`), `M` + three digits (`M001`). After loading, the next ID is the highest existing number + 1.
- `Confidence` and all scores are integers from 0 to 100.
- Uploaded files go to `uploads/<StoredName>`, video frames to `uploads/frames/<MediaID>_<index>.jpg`, certificates to `certificates/<MediaID>.txt`.
- Sample (demo and test) data lives in `data-sample/`. On the first run, if `data/` does not exist, copy it over.

## 5. Business rules v2 (final, must match report section 1.3)

### Decision table after an upload (A implements, C and D need to know it)

| declared | detectedLabel | status | finalLabel | In Gallery | In Challenge |
|---|---|---|---|---|---|
| HUMAN | LIKELY_HUMAN | VERIFIED | HUMAN | yes | yes |
| AI | LIKELY_AI | VERIFIED | AI | yes | yes |
| AI_ASSISTED | LIKELY_HUMAN or LIKELY_AI | VERIFIED | AI_ASSISTED | yes | no (no definite answer) |
| HUMAN | LIKELY_AI | DISPUTED | NONE | no | no |
| AI | LIKELY_HUMAN | DISPUTED | NONE | no | no |
| any | UNCERTAIN | DISPUTED | NONE | no | no |

- Admin review of a DISPUTED work: `HUMAN` or `AI` gives VERIFIED with that finalLabel; `REJECT` gives REJECTED.
- Known-source works added by an Admin (`addknown`) are VERIFIED immediately with the finalLabel the Admin chose; the creator is that Admin.
- The Challenge pool = works that are VERIFIED with finalLabel `HUMAN` or `AI`, **not uploaded by the current user**, and **not yet answered by the current user**.
- Scoring: a correct answer scores `10 + 2 x (streak after this answer - 1)`; a wrong answer scores 0 and resets the streak. Example: three correct in a row = 10, 12, 14.
- "Was the AI correct": `LIKELY_HUMAN` with `HUMAN`, or `LIKELY_AI` with `AI` counts as correct; everything else counts as incorrect. The AI result is the one **stored at upload time**, never recomputed.
- Verified Human Creator badge: a Creator with **at least 7 works that are VERIFIED with finalLabel HUMAN** has the badge. It is computed live from `media.txt`, never stored.

### Final rule list for report section 1.3

1. Users must register and log in before accessing account-specific features.
2. Creators must declare the content type before uploading an image or video.
3. The system only accepts JPG, JPEG, PNG, and MP4 files within the specified file size limit (images up to 10 MB, videos up to 50 MB).
4. Each uploaded file is assigned a SHA-256 hash, and files with an identical hash are rejected as duplicates.
5. The system automatically records the submission date and time of each successfully uploaded media file.
6. For image submissions, the AI service analyses the uploaded image directly.
7. For video submissions, the system extracts five evenly spaced frames and submits them for AI-assisted analysis.
8. AI detection results are estimates and do not guarantee the actual origin of an image or video.
9. If the creator's declaration significantly conflicts with the AI detection result, or the AI detection result is Uncertain, the submission is marked as Disputed and requires administrative review.
10. Only approved media with a confirmed classification can appear in the public gallery. Only media confirmed as Human-created or AI-generated is used in the challenge; AI-assisted works appear in the gallery but are not used in the challenge.
11. Each challenge item can only be answered once by the same user, and users are never shown their own uploads.
12. Users earn 10 points for each correct answer in the Human vs AI Challenge.
13. From the second consecutive correct answer onward, users receive an additional 2 points for each answer in the winning streak (bonus = 2 x (streak - 1)).
14. If a challenge item has been answered at least 5 times and at least 70% of the answers were wrong, it is returned to Disputed for administrative review.
15. A Creator with at least 7 verified human-created works receives the Verified Human Creator badge.
16. Any user can check a file with the Provenance Lookup. The system compares its SHA-256 hash with registered works and shows the earliest registered submission of an identical file.
17. All user accounts, media records, challenge results, and scores must be stored in text files and reloaded when the system restarts.

## 6. Cross-owner methods (signatures are frozen; changing one needs everybody's agreement)

Other people will call your methods, so **agree on names, parameters and return types now**. Make them compile first (a body of `return null;` is fine) so nobody is blocked.

**MediaManager (A)**
```java
MediaItem   upload(String creatorId, String originalName, String declared, byte[] data)
              throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException;
void        addFrame(String mediaId, int index, byte[] jpeg);
MediaItem   analyzeVideo(String mediaId) throws AIServiceException;
MediaItem   getById(String id);                       // null if not found
MediaItem[] getByCreator(String creatorId);           // exact-length array
MediaItem[] getByStatus(String status);
MediaItem[] getGallery();                             // VERIFIED
MediaItem[] getChallengePool();                       // VERIFIED and finalLabel HUMAN/AI
int         countByCreator(String creatorId);
int         countVerifiedHumanBy(String creatorId);   // VERIFIED and finalLabel HUMAN (badge = >= 7)
MediaItem   findByHash(String hash);                  // any status; null if none
void        applyReview(String mediaId, String decision);        // HUMAN|AI|REJECT
MediaItem   addKnownItem(String adminId, String originalName, String label, byte[] data)
              throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException;
void        recordChallengeResult(String mediaId, boolean userWasCorrect);
String      getReportText(String mediaId);            // provenance certificate text
void        save();  void load();
```

**UserManager (B)**
```java
User   register(String username, String password, String role) throws DuplicateUsernameException, InvalidInputException;
String login(String username, String password) throws InvalidLoginException;   // returns token
void   logout(String token);
User   getByToken(String token) throws UnauthorizedException;
User   getById(String id);                            // null if not found
String getUsername(String id);                        // "Unknown" if not found
User[] getAllUsers();
int    getUserCount();
void   save();  void load();
// util/AuthGuard
static User require(HttpExchange ex, UserManager um, String... roles) throws UnauthorizedException;  // no roles = any logged-in user
```

**AIDetector (C)**
```java
DetectionResult analyzeImage(String filePath) throws AIServiceException;
DetectionResult analyzeFrames(String[] framePaths, int frameCount) throws AIServiceException;
```
`DetectionResult` fields: `String label`, `int confidence`, `int aiProbability`, `int heuristicScore`, `int aiScore`, `boolean usedFallback`, `String explanation`.

**ChallengeManager (D)**
```java
MediaItem         nextQuestion(String userId);        // null if no question is available
AnswerResult      submitAnswer(String userId, String mediaId, String guess) throws AlreadyAnsweredException, InvalidInputException;
ChallengeRecord   getRecord(String userId);           // a fresh all-zero record if none exists
ChallengeRecord[] getLeaderboard(int top);
int               getTotalAnswers();
void              save();  void load();
```

**AdminManager (C)**
```java
MediaItem[] getDisputed();
void        review(String mediaId, String decision) throws InvalidInputException;
MediaItem   addKnown(String adminId, String filename, String label, byte[] data)
              throws UnsupportedFileTypeException, FileTooLargeException, DuplicateUploadException, AIServiceException;
String      statsJson();
```

## 7. Testing standard (accuracy matters more than speed)

Every member keeps a **test log table** for their own feature in their notes:

| Test | Input | Expected | Actual | Pass? | Screenshot # |
|---|---|---|---|---|---|

- Test the normal case, **every exception you own**, empty data, very long text, special characters (including `|`), and "restart then check the data is still there".
- A feature is only "done" when its test log is all Pass and the screenshots exist. The screenshots are reused in report section 4 and in the video.
- Before each Pull Request, run the whole flow once on your branch: register, login, your feature, restart the server, check again.
- AI accuracy is measured with a proper test set (see C's guide) and the **honest** numbers go in the report.

## 8. Milestones (convert to real dates once the deadline is known)

> **Deadline: __________**    M1 ____ / M2 ____ / M3 ____ / M4 ____ / M5 ____ / M6 ____

| Milestone | Done when | Who |
|---|---|---|
| **M1 Skeleton** | Project compiles, every class and empty method exists, `localhost:8080` shows a page with navigation, every endpoint answers "not implemented" | Leader (generated with Claude); others read API.md and their guide |
| **M2 Data layer** | Each manager can save and load its txt file and data survives a restart; B's register/login works first (everyone's testing depends on login) | B first, others in parallel |
| **M3 Main flow** | Register, login, upload an image, detection, report page, Gallery all work; Admin can review; Challenge works; badge and Lookup work | everyone |
| **M4 Exceptions and edge cases** | All ten custom exceptions can be triggered and shown in the UI; bad input never crashes the server | everyone, their own |
| **M5 Video + polish** | Video frame analysis, animations, responsive layout, empty states | as time allows |
| **M6 Freeze** | Code freeze, bug fixes only. Screenshots, report, video, packaging | everyone |

**Keep at least 20% of the total time after M5 for screenshots, report, video, packaging and testing on another computer.**

## 9. Report ownership (who writes which section)

> Principle: **whoever builds a feature writes its report text on the day it is finished**, in a shared document (suggest Google Docs, one section per person). The Leader merges and formats at the end.

| Report section | Owner | Notes |
|---|---|---|
| Cover page, 1. Introduction | A (done) | Update 1.3 with the rule list in section 5 above |
| 2.1 Class Diagram | A | draw.io; others send their classes, fields and methods |
| 2.2 Class Descriptions | each person writes their own classes, A merges into one table | |
| 2.3 Inheritance and Polymorphism | A: MediaItem hierarchy; B: User hierarchy | which methods are overridden and how each subclass behaves |
| 2.4 Data Files | each person writes the rows for their own files, A merges | |
| 3.1 Use of Arrays | A (growing array code); D adds the sorting code; B adds the delete-from-array code (sessions) | |
| 3.2 Key Methods and Business Rules | each person, at least 3 methods each, with code snippets | A: upload, decide; B: register, login, lookup; C: analyzeImage, combine; D: submitAnswer, nextQuestion |
| 3.3 Custom Exceptions | each person fills in their own exceptions, B merges | |
| 3.4 File Input and Output | A writes the overall flow; others add their files | |
| 3.5 Frontend and Connection | D (Leader reviews) | tool used, pages and navigation, HttpServer plus fetch, endpoint list, frame capture explanation |
| 3.6 AI Feature | C | a real input image plus the real output report, accuracy table |
| 4. Screenshots | everyone captures their own, D numbers them and writes captions | must include: main screen, every feature, every exception message, generated txt and certificate files, data still there after restart |
| 5. Requirements Checklist | A | fill in during the last week, each row points to a figure |
| 6. Challenges Faced | everyone writes 1 to 2 real problems, B merges | |
| 7. Conclusion | A | |
| 8. Individual Contribution | everyone writes their own, A merges | must match what each person says in the video |
| 9. References | everyone sends their sources in APA format to A | Java docs, the AI API docs, any tutorials |

## 10. Video plan (5 to 7 minutes, every member must appear and present)

| Time | Content | Who |
|---|---|---|
| 0:00 to 0:40 | Members, Track 6, project and purpose | A |
| 0:40 to 1:30 | Code walk-through 1: User hierarchy, UserManager arrays and counters, login exceptions | B |
| 1:30 to 2:20 | Code walk-through 2: MediaItem hierarchy, polymorphism (`analyze`), hash duplicate check, txt read/write | A |
| 2:20 to 3:10 | How AI detection works (heuristic, API, combined score), what happens when the API fails | C |
| 3:10 to 5:10 | Live demo: register and login, upload, detection report, badge, Lookup, Gallery, Challenge, Admin review | D drives the mouse; A narrates upload/report/Lookup, C narrates Admin, D narrates Challenge |
| 5:10 to 5:50 | Deliberately wrong input: duplicate upload, wrong format, wrong password, answering twice. Show the exception messages | B leads; each exception owner adds a sentence |
| 5:50 to 6:30 | Open the txt files, restart the program, data is still there; how the frontend connects to the backend | D |
| 6:30 to 7:00 | Summary; each member says one sentence about their contribution | everyone |

Rehearse once with a timer and **stay under 7 minutes**. Clear the test data first and prepare test images (real photos and AI images) before recording.

## 11. Pre-submission checklist (everyone, at M6)

- [ ] Search the whole project for `java.util` and confirm there is no `ArrayList`, `HashMap`, `List`, `Map`, `Set`, `Stream`, `Properties` or `Arrays.asList` (`java.util.Random` and other non-collection classes are fine)
- [ ] Delete `config.txt` and confirm the zip contains no API key; `config.example.txt` is present
- [ ] Run the project from scratch on **another computer** following `README.txt`
- [ ] After a restart users, works and scores are all still there; a corrupted line does not crash the program
- [ ] All 10 custom exceptions were triggered at least once and screenshotted
- [ ] Every class name, method name and file format in the report matches the code
- [ ] Report section 1.3 matches the rule list in section 5
- [ ] Zip is named `GroupNo_6_AuthentiArt.zip` and contains source code, frontend, data, sample uploads and README
- [ ] Video is 5 to 7 minutes and every member presents
