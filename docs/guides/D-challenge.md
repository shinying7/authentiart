# Member D Guide: Challenge, Leaderboard, Gallery, Home Page, Frontend Connection Section

You own **the pages most people will see**: Gallery, Challenge, Leaderboard and the home page. The Challenge is the most fun part of the demo, so make the interface and animation the best you can.

## 1. Files you own

**Java**
- `model/ChallengeRecord.java`, `model/AnswerResult.java`
- `manager/ChallengeManager.java`, `routes/ChallengeRoutes.java`
- Exception: `AlreadyAnsweredException`

**Frontend**
- `index.html` (home), `gallery.html`, `challenge.html`, `leaderboard.html`
- their own `css/pages/*.css` and `js/pages/*.js`

## 2. Data structures

```java
public class ChallengeRecord {
    String userId; int totalScore, currentStreak, bestStreak, answered, correct, aiCorrect;
    String toLine()        // UserID|TotalScore|CurrentStreak|BestStreak|Answered|Correct|AICorrect
}
public class AnswerResult {
    boolean correct, aiCorrect; String finalLabel, detectedLabel, explanation;
    int confidence, pointsEarned, streak, totalScore;
}
```
`ChallengeManager` keeps two arrays:
```java
private ChallengeRecord[] records = new ChallengeRecord[20];  private int recordCount = 0;
private String[] answerLines = new String[200];               private int answerCount = 0;  // each line of challenge_answers.txt, used to check "already answered"
```
(You can also create an `AnswerEntry` class and keep an array of those, which is clearer.)

## 3. ChallengeManager

### `nextQuestion(userId)`
1. `MediaItem[] pool = mediaManager.getChallengePool()` (from A: VERIFIED with finalLabel HUMAN or AI).
2. Filter with a hand-written loop: **not uploaded by this user** (`creatorId != userId`) and **not answered by this user yet** (search the answers).
3. Copy the eligible works into a temporary array (count first, then create the array). If none, return `null`.
4. Pick one with `Random.nextInt(count)`.

### `submitAnswer(userId, mediaId, guess)`
1. If `guess` is not `HUMAN` or `AI`, throw `InvalidInputException`. If the work does not exist or is not in the pool, also `InvalidInputException`.
2. If the user already answered it, `throw new AlreadyAnsweredException(...)`.
3. `correct = guess.equals(media.finalLabel)`.
4. `aiCorrect`: `LIKELY_HUMAN` with finalLabel `HUMAN`, or `LIKELY_AI` with finalLabel `AI`, is true; everything else is false. (**Read the stored `detectedLabel`; never call the AI again.**)
5. Update the record. Correct: `currentStreak++`, `points = 10 + 2 x (currentStreak - 1)`, `correct++`. Wrong: `currentStreak = 0`, 0 points. Also update `bestStreak`, `answered`, and `aiCorrect` (when the AI was correct).
6. Append to the answers, call `mediaManager.recordChallengeResult(mediaId, correct)` (A handles timesShown, timesWrong and sending the work back to Disputed internally).
7. `save()` and return an `AnswerResult`. Its `explanation` is the stored detection explanation, and `detectedLabel` and `confidence` let the frontend show "The AI said: Likely AI, 82%".

### `getLeaderboard(top)`
**Hand-written sort**: copy `records` into a new array and sort by `totalScore` descending with selection sort or bubble sort (ties: higher `bestStreak` first). **Do not use `Arrays.sort` with a Comparator.** Return the first `top` entries. This code is great material for report 3.1 and 3.2.

### `ChallengeRoutes`
Every endpoint starts with `AuthGuard.require(...)` (`/api/leaderboard` may be public). `/api/challenge/next` **must not send finalLabel or detectedLabel to the frontend**, otherwise anyone can read the answer in the browser's F12 network tab.

### Overall Human vs AI record in `/api/leaderboard`
`humanAccuracy` = sum of all users' `correct` / sum of all users' `answered`; `aiAccuracy` = sum of `aiCorrect` / sum of `answered` (return 0 when there are no answers). The home page and leaderboard show "Humans 62% vs AI 71%", which has a lot of visual impact.

## 4. Frontend

Use A's `layout.js`, `api.js` and `style.css`. **If the shared styles are not enough, write your own in `css/pages/`; do not edit the shared files.**

- `index.html`: hero section (one-sentence intro, two buttons: Try the Challenge and Upload Your Work), three feature cards, the "Humans vs AI" score bar, and a few recently added Gallery works.
- `gallery.html`: card grid (thumbnail or video cover, creator name **with the Verified badge when `creatorHasBadge` is true**, upload time, label badge, confidence), filters for Photo / Video and label, click-through to `report.html?id=`.
- `challenge.html` (the most important):
  - one large image or `<video controls>` in the middle (use `/api/media/file?id=..&token=..`)
  - two big buttons: **Human-made** and **AI-generated**
  - after a click: disable the buttons, submit, then a **reveal animation** (card flip or fade) showing right or wrong, the correct answer, the "You vs AI" comparison (what the AI said and its confidence, who was right), points earned (+10, +12, ...) and the streak
  - the total score and streak at the top; a Next button; a friendly empty state when there are no questions
- `leaderboard.html`: medal styling for the top three, the current user's row highlighted, and the "Humans vs AI" comparison bar at the top.

## 5. Report section 3.5, Frontend and Connection to the Backend (the whole section is yours; the Leader reviews)

Describe: HTML/CSS/JavaScript is the frontend tool; the Java `HttpServer` serves both the static pages and the `/api/...` endpoints on one port; the frontend uses `fetch()` and sends the login token in the `X-Token` header; the backend returns JSON; list all pages with their endpoints (the table in API.md section 3); give one complete example from click to file (click an answer, `fetch('/api/challenge/answer')`, `ChallengeRoutes`, `ChallengeManager.submitAnswer`, `challenge_scores.txt`); and explain that the browser only captures video frames as images while all other processing happens in Java.

## 6. Your report sections

- 2.2: class descriptions for `ChallengeRecord`, `AnswerResult`, `ChallengeManager`
- 2.4: format and example lines for `challenge_scores.txt` and `challenge_answers.txt`
- 3.1: the sorting code (leaderboard) as an array example
- 3.2: `nextQuestion()` and `submitAnswer()` (scoring and streak formula) with code snippets
- 3.3: `AlreadyAnsweredException` (when it is thrown, where it is caught)
- 3.5: see above
- **4 Screenshots**: you number them and write the captions, and check that every feature and every exception has a figure (others send you their images)

## 7. Your video parts

5:50 to 6:30: open the txt files, restart, show the data is still there, and explain how the frontend connects to the backend. In the demo, you drive the mouse through Gallery, Challenge and Leaderboard while the others narrate.

## 8. Acceptance criteria

- [ ] A question is served; it is never one of the user's own uploads and never one already answered
- [ ] Points and streak are correct (three correct in a row = 10, 12, 14; a wrong answer resets the streak)
- [ ] Answering the same question again throws `AlreadyAnsweredException` and the page shows a friendly message
- [ ] An empty pool shows an empty state, not an error
- [ ] The leaderboard is sorted correctly with the hand-written sort and ties have a clear rule
- [ ] After a restart, scores, streaks and answered questions are still there
- [ ] The response of `/api/challenge/next` contains no answer (check in F12)
- [ ] The Gallery shows the badge next to a creator who has it
- [ ] Test log filled in for every item above

## 9. Common pitfalls

- When a user has no record yet, `getRecord` must return a fresh all-zero record, not `null`.
- Division by zero: when `answered == 0` the accuracy is 0.
- With an empty pool (no VERIFIED works yet), test with Admin `addknown` or the sample data in `data-sample/`. **Test with sample data first; do not wait for A's upload flow.**
- Make sure button states recover when a request fails.
- Never decide right or wrong in the frontend; everything comes back from the backend.
