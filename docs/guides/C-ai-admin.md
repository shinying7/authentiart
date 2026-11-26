# Member C Guide: AI Detection Module + Admin Review

AI detection is the core of the project and the part most likely to cause problems, so **get a working version early** (in M2 `analyzeImage` should already return a result, even if it is heuristic only), then improve it.

**Accuracy is the priority for this module.** No detector can be perfect, but you can make it as good as possible by testing properly, calibrating on data, and reporting honest numbers (section 4).

## 1. Files you own

**Java**
- `model/DetectionResult.java`, `manager/AIDetector.java`
- `manager/AdminManager.java`, `routes/AdminRoutes.java`
- Exception: `AIServiceException`

**Frontend**
- `admin.html` (styles in `css/pages/admin.css`, script in `js/pages/admin.js`)

**Other**: the field description in `config.example.txt` (with A), the AI test image set and accuracy records, **finding and confirming the AI API provider**

## 2. The contract with A (do not change it)

```java
DetectionResult analyzeImage(String filePath) throws AIServiceException;
DetectionResult analyzeFrames(String[] framePaths, int frameCount) throws AIServiceException;
```
`DetectionResult`: `String label` (`LIKELY_HUMAN` / `UNCERTAIN` / `LIKELY_AI`), `int confidence` (0 to 100, how sure the system is about this label), `int aiProbability` (0 to 100, "chance this is AI"), `int heuristicScore`, `int aiScore`, `boolean usedFallback`, `String explanation`.

**On day 1 write a fake AIDetector** (always returns `UNCERTAIN`, 50) so A's upload flow can run end to end and nobody is blocked.

## 3. Building AIDetector (three layers)

### Layer 1: heuristic (fallback only, uses the Java standard library, low weight)
Goal: compute `heuristicScore` (0 to 100, higher means more AI-like). Start at 50 and adjust:
- Read the file header. For JPEG: is there EXIF (byte sequence `Exif\0\0`)? Does it contain common camera brands (`Canon`, `NIKON`, `SONY`, `Apple`, `SAMSUNG`, `FUJIFILM`, `Google`)? These lower the score.
- Search the file bytes for AI tool traces: `Midjourney`, `DALL`, `Stable Diffusion`, `Firefly`, `ComfyUI`, `parameters` (PNG text chunk typical for Stable Diffusion), `c2pa` / `jumb` (content credentials). These raise the score. A C2PA hit can mean AI-generated or a camera signature, so give it only a weak increase and say so in the explanation.
- Resolution: `ImageIO.read` gives width and height. Squares such as 1024x1024 or multiples of 512 add a little; common phone and camera sizes (for example 4032x3024) subtract a little.
- Use arrays (`String[] signatures`) and loops. **No List or Map.**
- EXIF is often stripped by social apps, so the heuristic is only a helper. Its weight must not exceed 30%.

### Layer 2: the vision AI API (main judgement)
- Use `java.net.http.HttpClient` with a POST request and a 20-second timeout.
- Before sending, downscale the image so the longest side is at most 1024 px and encode it as JPEG, then base64 (faster, cheaper, fewer timeouts).
- **Make the prompt demand a fixed output format**: `LABEL|PROBABILITY|REASON`, where LABEL is only `HUMAN` or `AI`, PROBABILITY is a 0 to 100 "chance this is AI", and REASON is one short sentence. Then you only need `split("\\|", 3)` and no JSON parser for the model's answer.
- Prompt tips for accuracy: tell the model to give a probability close to 50 when it is genuinely unsure, to base the answer on visible evidence (hands and fingers, text and logos, texture, lighting, reflections, symmetry, background logic) and not on art style alone, and to remember that real digital paintings and drawings made by humans exist. Use temperature 0 if the API supports it, so the same image gives the same answer.
- The API response itself is JSON. Extract the text with `indexOf` and handle escapes (`\"`, `\n`, `\\`). **Write a small `extractText(String json)` method and test it on its own.**
- Build the request body with `StringBuilder`; no JSON library.
- API key, URL and model name go in `config.txt`, one `KEY=value` per line, read with `BufferedReader` and `split("=", 2)` (**do not use `Properties`**, it is a Hashtable). `config.txt` is not committed; `config.example.txt` is.
- **Which provider to use is for you and the team to research and confirm**: check each provider's current documentation for image input support, free quota, price, rate limits, and whether it will still work on the submission and demo dates. Test one or two images by hand first, then wire it into Java.
- On timeout, parse failure, non-200 status or a missing key, `throw new AIServiceException("...")`.

### Layer 3: combining
- A private `callApi(...)` throws `AIServiceException`. **`analyzeImage` catches it** and falls back to the heuristic only: `usedFallback = true` and the explanation starts with "AI service unavailable; heuristic analysis only."
- Normal case: `finalProb = (aiScore * 70 + heuristicScore * 30) / 100` (the weights are the starting point; section 4 tunes them).
- Label: `finalProb >= 65` gives `LIKELY_AI`; `<= 35` gives `LIKELY_HUMAN`; anything else is `UNCERTAIN` (thresholds also tuned in section 4).
- `confidence`: for LIKELY_AI use `finalProb`; for LIKELY_HUMAN use `100 - finalProb`; for UNCERTAIN use `max(finalProb, 100 - finalProb)`.
- `explanation`: join the API's REASON and the heuristic findings ("Camera EXIF present", "Square 1024px output size", and so on). Remove `|` and line breaks.
- Only when the file cannot even be read (`IOException`) is `AIServiceException` thrown to the caller.

### Video: `analyzeFrames`
Call `analyzeImage` on every frame and average the `aiProbability` values with a loop. Write the explanation as "Analysed N frames; per-frame probabilities: 70, 66, ...". A failed frame is skipped; only when all frames fail is the exception thrown. The more frames agree, the more confident the result; if the frames disagree strongly (spread above 30 points) lean toward `UNCERTAIN` and say so in the explanation.

## 4. Accuracy protocol (this also becomes report section 3.6 and part of section 6)

1. **Build a test set of at least 40 images**, with these groups:
   - 10 or more real photos taken by you and the team on phones (include a few with EXIF removed and a few compressed or screenshotted)
   - 10 or more human-made artworks (drawings, digital paintings; ask classmates for permission)
   - 20 or more AI-generated images from **different generators** (and a few that look like photos, a few illustrations)
2. Record the true source of each image in a table: file, real source, source detail.
3. **Split the set in half**: a calibration half and a hold-out half. Use the calibration half to try different weights (50/50, 70/30, 90/10) and thresholds (for example 35/65 versus 30/70), and pick the best combination. **Report the accuracy only on the hold-out half**, so the number is honest and not tuned to the test.
4. Record for the hold-out half: overall accuracy, the confusion matrix (human labelled AI, AI labelled human, UNCERTAIN rate), and two or three failure examples with your explanation of why.
5. Prefer an `UNCERTAIN` answer over a confident wrong answer. In this system a wrong confident label creates a wrongly Verified or wrongly Disputed work, so choose thresholds that keep confident-wrong results low, even if that raises the UNCERTAIN rate.
6. **Do not tune until it looks perfect.** Write the real numbers and the limits in the report; an honest 75% with a clear explanation scores better than an unbelievable 99%.
7. Pick a few images with stable, correct results as demo images, and run them before the demo so the results are already stored.
8. Test that the same image uploaded twice gives the same stored result (the result is stored in `media.txt` and `reports.txt` and is never recomputed).

## 5. AdminManager and admin.html

```java
MediaItem[] getDisputed();                                      // calls A's mediaManager.getByStatus("DISPUTED")
void review(String mediaId, String decision) throws InvalidInputException;   // HUMAN | AI | REJECT, calls A's applyReview
MediaItem addKnown(String adminId, String filename, String label, byte[] data) throws ...;   // calls A's addKnownItem
String statsJson();                                             // users, works, counts per status, total answers
```
- An invalid `decision` or `label` throws `InvalidInputException`.
- **The first line of every endpoint in `AdminRoutes` is** `AuthGuard.require(ex, userManager, "ADMIN")`.
- `admin.html` has three tabs: (1) the review queue (thumbnail or video, declared versus detected, confidence, explanation, and three buttons Human / AI / Reject); (2) challenge pool management (upload a known-source image with a label; show how many VERIFIED Human and AI works exist); (3) statistic cards with large numbers. After a review the row fades out and a toast confirms it.
- Suggested demo flow: upload a work declared Human but detected as AI, it appears in the queue, the Admin clicks Human, and the work shows up in the Gallery.

## 6. Your report sections

- 2.2: class descriptions for `DetectionResult`, `AIDetector`, `AdminManager`
- 3.2: `analyzeImage()` (the three layers), `combine()` (the weighted formula) and `review()`, each with a code snippet
- 3.3: `AIServiceException` (thrown when: API timeout, parse failure, missing key; caught in: `analyzeImage`, which falls back to the heuristic)
- **3.6 AI Feature (the whole section is yours)**: what it does, how it is used, what the heuristic and the API each contribute, one real input image with its real output report, the prompt format, the accuracy table and confusion matrix, and the limitations
- 6 Challenges Faced: API choice and limits, inaccurate results, fallback, stripped EXIF

## 7. Your video parts

2:20 to 3:10: how detection works and what happens on failure; the Admin review part of the demo. **Show one "AI service failed, fell back to heuristic" case on video** (use a wrong key, then restore it).

## 8. Acceptance criteria

- [ ] Real photos and AI images give sensible results with an explanation people can read
- [ ] A wrong API key does not crash anything; it falls back to the heuristic and the report page says "AI service unavailable"
- [ ] `config.txt` is not in the repository, `config.example.txt` is
- [ ] The accuracy table (hold-out half) and the confusion matrix exist
- [ ] Admin sees the DISPUTED list; reviewing changes the status and the Gallery correctly
- [ ] Non-admin access to `/api/admin/*` is refused
- [ ] Video: multiple frames are analysed and combined into one result (M5)
- [ ] Test log filled in for every item above

## 9. Common pitfalls

- Committing the API key to GitHub: check `git diff` for keys before every commit; if a key is committed, revoke it immediately and create a new one.
- Never call the AI API from frontend JavaScript (it breaks the rules and exposes the key).
- The model's REASON may contain `|`, so use `split("\\|", 3)` to get at most 3 parts.
- The model may not follow the format. Treat a parse failure as `AIServiceException`; do not let `NumberFormatException` or `ArrayIndexOutOfBoundsException` escape.
- Downscale large images before sending, otherwise requests are slow and time out.
- Do not tune thresholds on the same images you report accuracy on.
