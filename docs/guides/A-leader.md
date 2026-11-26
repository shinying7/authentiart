# Member A (Leader) Guide: Media Core, Upload, Detection Report Page, Integration

You are also the **integrator**: the skeleton, the shared files, merging code and the final package are yours.

## 1. Files you own

**Java**
- `model/MediaItem.java` (abstract), `PhotoItem.java`, `VideoItem.java`
- `manager/MediaManager.java`, `routes/MediaRoutes.java`
- `util/TextFile.java`, `util/HashUtil.java`, `util/HttpUtil.java`, `server/ApiServer.java`
- Exceptions: `AuthentiArtException` (base class), `UnsupportedFileTypeException`, `FileTooLargeException`, `DuplicateUploadException`, `DisputedDeclarationException`

**Frontend**
- Shared: `css/style.css`, `js/api.js`, `js/layout.js` (navbar, footer, login state, badge display, one common error toast)
- Pages: `upload.html`, `my-works.html`, `report.html`

**Other**: `README.md`, `.gitignore`, `config.example.txt`, `docs/*`, GitHub repository settings, the final zip, merging the report, editing the video

## 2. Your Leader tasks

1. Create the GitHub repository, add the 3 members, and **turn on Branch protection for main** (Pull Request required).
2. Generate the skeleton (Claude can help: empty classes, route registration, frontend shell and shared styles), commit it to main. That is milestone M1.
3. Set the deadline, convert the milestones into dates and fill them into TEAM_GUIDE section 8.
4. Update report section 1.3 with the final rule list in TEAM_GUIDE section 5 (rules 9, 10, 11, 13 changed; 14, 15, 16 added; old 14 became 17).
5. Review every PR: does it compile, does it run, does it only touch the author's files, is there any `java.util` collection?
6. Hold a 15-minute check-in once a week: what was done, what is blocking, what is next.
7. After M6: package, test on another computer, merge the report, edit the video.

## 3. MediaItem hierarchy

```java
public abstract class MediaItem {
    protected String id, creatorId, originalName, storedName, hash;
    protected String declared, detectedLabel, status, finalLabel, timestamp;
    protected int confidence, timesShown, timesWrong;

    public abstract String getMediaType();                     // "PHOTO" / "VIDEO"
    public abstract DetectionResult analyze(AIDetector detector, String uploadsDir) throws AIServiceException;
    public abstract String getDisplayInfo();                   // text used in the certificate and logs

    public String toLine() { ... }                             // build one line as in TEAM_GUIDE section 4
}
```
- `PhotoItem.analyze()` calls `detector.analyzeImage(path)`.
- `VideoItem.analyze()` has a `frameCount`, builds the array of `uploads/frames/<id>_<i>.jpg` paths and calls `detector.analyzeFrames(paths, frameCount)`.
- `getMediaType()`, `analyze()` and `getDisplayInfo()` are overridden differently in each subclass. **This is the polymorphism for report 2.3.**

## 4. MediaManager

Array plus counter:
```java
private MediaItem[] items = new MediaItem[20];
private int itemCount = 0;
private void grow() { MediaItem[] b = new MediaItem[items.length * 2]; System.arraycopy(items, 0, b, 0, itemCount); items = b; }
```
For methods that return "a group of works" (`getByCreator` and similar): **count the matches first, then create an array of exactly that length and fill it**, so callers never need your counter.

### `upload()` steps (keep this order)
1. Check the extension (jpg, jpeg, png, mp4, case-insensitive). Otherwise throw `UnsupportedFileTypeException`.
2. Check the size (images up to 10 MB, videos up to 50 MB; keep the numbers as constants). Otherwise throw `FileTooLargeException`.
3. `HashUtil.sha256Hex(data)`, then linear-search the array for the same hash. If found, throw `DuplicateUploadException` (the message includes who uploaded it and when).
4. Generate the ID (`M` + three digits), save the file to `uploads/<id>.<ext>`, take the timestamp from the system clock (the user can never supply it).
5. Image: call `detector.analyzeImage`. Video: status `PENDING`, return `needsFrames=true`, wait for the frames, then `analyzeVideo`.
6. Copy the `DetectionResult` into the item (`detectedLabel`, `confidence`) and write `reports.txt`.
7. Call `decide(item)` with the table in TEAM_GUIDE section 5. When the declaration conflicts with the detection, or the detection is `UNCERTAIN`, `decide` does `throw new DisputedDeclarationException(...)`. **Catch it inside `upload`**, set the status to DISPUTED, keep saving and return success with a message saying the work was sent for admin review.
8. `save()` (writes `media.txt` and `reports.txt`).

### Other methods
- `findByHash(hash)`: linear search over all works of any status. Used by B's Lookup.
- `countVerifiedHumanBy(creatorId)`: count works with status VERIFIED and finalLabel HUMAN. The badge exists when this is 3 or more.
- `getReportText(id)`: builds the provenance certificate (file name, SHA-256, upload time, declared type, detection result, confidence, status, and the disclaimer "estimate only, not a guarantee"). Also write it to `certificates/<id>.txt`, so the video can show an output file being created.
- `recordChallengeResult`: `timesShown++`; if the user was wrong `timesWrong++`; if `timesShown >= 5 && timesWrong * 100 / timesShown >= 70`, set the status back to DISPUTED.
- `load()`: use `TextFile.readLines`, split each line with `split("\\|", -1)`, skip lines with the wrong number of fields, create `PhotoItem` or `VideoItem` according to `TYPE`.

## 5. Shared utilities (you write them, everyone uses them)

- `TextFile.readLines(path)` returns a `String[]` (empty array if the file does not exist), built with `BufferedReader` and your own growing array. `TextFile.writeLines(String[] lines, int count, String path)` writes to a temporary file first and then renames it, so a crash mid-write does not destroy data.
- `HashUtil.sha256Hex(byte[])`: `MessageDigest.getInstance("SHA-256")`, then convert to hexadecimal.
- `HttpUtil`: `readBody(ex)` (with a size limit), `queryParam(ex, name)` (parse the query string by hand and URL-decode, no Map), `sendJson(ex, status, json)`, `sendError(ex, AuthentiArtException e)`, `jsonString(s)` (escape `"`, `\` and line breaks), `sendBytes(ex, contentType, bytes)`.
- `ApiServer`: `HttpServer.create(new InetSocketAddress(8080), 0)`; `/` serves static files from `frontend/` (reject `..` path traversal); each `XxxRoutes.register(server)` registers its own paths; call every manager's `load()` on startup; add a shutdown hook that saves once.

## 6. Frontend

**Design direction:** one consistent theme with one accent colour, defined as CSS variables (`--accent`, `--bg`, `--card`, and so on) in `style.css`. Every page uses them. No page gets its own look.

- `layout.js`: every page includes it and it renders the navbar (Gallery, Challenge, Leaderboard, Lookup for everyone; Upload and My Works for Creators; Admin for Admins), the username with the **Verified Human Creator badge** when `/api/me` says `hasBadge`, a Logout button and a footer. It also provides `showToast(message, type)` for everyone (green for success, red for errors).
- `api.js`: `apiGet(path)` and `apiPost(path, body)` that attach `X-Token`, turn `{ok:false}` into a thrown error plus a toast, and redirect to the login page on 401.
- `upload.html`: drag-and-drop or file picker with preview, three declaration cards (Human-created, AI-generated, AI-assisted), submit button with a loading state. For video: capture **5 frames at evenly spaced positions** with `<video>` and `<canvas>` (scale to at most 1024 px wide, `canvas.toBlob('image/jpeg', 0.9)`), POST each to `/api/upload/frame`, then POST `/api/analyze`, with a progress bar. On success go to `report.html?id=...`.
- `my-works.html`: card grid (thumbnail, status badge, detection label, time), status filter, a "Download certificate" button, and the badge progress at the top ("2 of 3 verified human works to earn the badge" or the badge itself).
- `report.html` (the detection report page, make this the best-looking page): large image or video, status badge, **"You declared vs System detected"** side by side, confidence bar, heuristic score versus AI score, explanation text, SHA-256 (copyable), upload timestamp, the fixed disclaimer "Detection results are estimates and do not guarantee the actual origin", and a notice "AI service unavailable, basic analysis only" when `usedFallback` is true.

## 7. Your report sections

2.1 class diagram (whole team), 2.2 and 2.4 rows for the MediaItem hierarchy, `media.txt` and `reports.txt`, 2.3 MediaItem inheritance and polymorphism, 3.1 arrays (`grow()` and "return an exact-length array"), 3.2 `upload()` and `decide()`, 3.4 overall File I/O flow, 5 Checklist, 7 Conclusion, merging everything, formatting, updating the table of contents (right-click, Update Field).

## 8. Your video parts

0:00 to 0:40 introduction; 1:30 to 2:20 MediaItem hierarchy, hash duplicate check, txt read/write; the upload, report page and Lookup part of the demo.

## 9. Acceptance criteria

- [ ] Uploading a jpg or png gives a detection result; a duplicate throws `DuplicateUploadException` and shows the original uploader
- [ ] Wrong format and oversized files throw the matching exceptions with a friendly message
- [ ] A conflicting declaration or an UNCERTAIN result gives DISPUTED and the work does not appear in the Gallery
- [ ] After restarting, works are still there and hash and timestamp are unchanged
- [ ] The certificate downloads and a file appears in `certificates/`
- [ ] The badge appears after the third VERIFIED human work and is shown in the navbar, My Works and Gallery
- [ ] Video: 5 frames are sent, analysed and combined into one result (M5)
- [ ] Test log filled in for every item above

## 10. Common pitfalls

- File names containing `|` or non-English characters: clean `originalName` before saving; use `storedName` on disk.
- Never use `LocalDateTime.toString()` for the timestamp.
- Read files with `split("\\|", -1)` so trailing empty fields are not dropped.
- Path traversal: static files and `/api/media/file` must verify that the resolved path stays inside the allowed directory.
- Read request bodies into a byte array with a hard limit; throw `FileTooLargeException` when it is exceeded.
- Anyone can call `/api/media/detail`, so check ownership or status before returning data.
