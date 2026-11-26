# Member B Guide: User System, Login/Register, Permissions, Provenance Lookup

**Everyone else needs your login to test their own features**, so **your register/login is the first priority in M2**. Get it working early.

## 1. Files you own

**Java**
- `model/User.java` (abstract), `Creator.java`, `Viewer.java`, `Admin.java`
- `manager/UserManager.java`, `routes/AuthRoutes.java`, `routes/LookupRoutes.java`, `util/AuthGuard.java`
- Exceptions: `InvalidLoginException`, `DuplicateUsernameException`, `UnauthorizedException`, `InvalidInputException`

**Frontend**
- `login.html`, `register.html`, `lookup.html` (styles in `css/pages/`, scripts in `js/pages/`)

## 2. User hierarchy

```java
public abstract class User {
    protected String id, username, passwordHash, registeredDate;
    public abstract String getRole();                // "CREATOR" / "VIEWER" / "ADMIN"
    public abstract String getHomePage();            // Creator: upload.html, Viewer: gallery.html, Admin: admin.html
    public abstract boolean canUpload();             // true only for Creator
    public abstract String getPermissionSummary();   // a sentence describing what this role can do
    public String toLine() { return getRole() + "|" + id + "|" + username + "|" + passwordHash + "|" + registeredDate; }
}
```
`getRole()`, `getHomePage()`, `canUpload()` and `getPermissionSummary()` are overridden differently in the three subclasses. **This is the polymorphism example for report 2.3.** A comparison table (method x subclass) works well.

## 3. UserManager

```java
private User[] users = new User[20];
private int userCount = 0;
// login sessions
private String[] tokens = new String[50];
private String[] tokenUserIds = new String[50];
private int sessionCount = 0;
```
- `register`: validate, check the username is not taken (linear search, case-insensitive), create the matching subclass, add it to the array, `save()`.
  - Username 3 to 20 characters, letters, digits and underscore only; password at least 6 characters; role can only be CREATOR or VIEWER (**registration can never create an ADMIN**). Invalid input throws `InvalidInputException`; a taken username throws `DuplicateUsernameException`.
- Passwords are stored hashed, never in plain text: `HashUtil.sha256Hex(password + username)` (the username acts as a simple salt; explain this in the report).
- `login`: find the user, compare hashes, and on failure throw `InvalidLoginException` (**use the same message for "unknown user" and "wrong password"**). Otherwise generate a token (`SecureRandom`, 16 bytes as hex), store it in `tokens` and `tokenUserIds`, return it.
- `getByToken`: linear search; throw `UnauthorizedException` if not found.
- `logout`: remove the token from the array and shift the later elements one place left (this is a good "delete an element" example for report 3.1). Grow `tokens` when full.
- `load()`: read `users.txt` on startup. **If the file does not exist, create the default Admin automatically** (username `admin`, password `admin123`, documented in the README) and copy the demo users from `data-sample/`.
- `AuthGuard.require(ex, um, roles...)`: take the token from the `X-Token` header (or the `?token=` parameter), call `getByToken`, and throw `UnauthorizedException` if the role is not allowed. **Everyone's routes call this**, so write it early.
- `/api/me`: returns the user information; `mediaCount` comes from `MediaManager.countByCreator`, `verifiedHumanCount` from `MediaManager.countVerifiedHumanBy`, and `hasBadge = verifiedHumanCount >= 3`. (Until A's methods exist, return 0.)

## 4. Verified Human Creator badge (your responsibility on the backend)

- The badge is **never stored**. It is computed live from the number of works that are VERIFIED with finalLabel HUMAN.
- Provide `hasBadge` in `/api/me`. A's navbar and My Works page display it. A's `MediaSummary.creatorHasBadge` makes it show on Gallery cards (A computes it in `MediaRoutes` using `countVerifiedHumanBy`).
- Test: a Creator with 2 verified human works has no badge; the seventh one gives the badge; a work sent back to DISPUTED removes it again.

## 5. Provenance Lookup (core feature)

- `LookupRoutes` handles `POST /api/lookup` (**no login needed**). The body is the raw file. Compute `HashUtil.sha256Hex(bytes)`, call `MediaManager.findByHash`, and return `{found, mediaId, creatorName, timestamp, status}` (use `UserManager.getUsername` for the name). `found:false` returns nothing else.
- The same size limit as upload applies, otherwise throw `FileTooLargeException`; a file type the system does not accept throws `UnsupportedFileTypeException`.
- `lookup.html`: a drop zone, a "Check this file" button, and a clear result card: either "First registered by *name* on *date*" or "No record of this exact file". **Always show this note:** "Lookup only matches identical files. Cropped, edited or re-compressed copies will not match. A timestamp shows when the file was uploaded to AuthentiArt, not when it was created."
- Because the Lookup page is public, do not show the declared type or the detection result, only who, when, and the status.

## 6. Frontend

- `login.html` and `register.html`: centred card, form, inline red error text showing the server's message, loading state on the submit button, and on success store `token`, `role` and `username` in `sessionStorage` and redirect with the role's home page. The register page offers two cards, Creator and Viewer, each with one sentence about what they can do.
- A show/hide button on the password field.
- Use A's `apiPost` and `showToast`; do not write your own copies.
- **Look at what A's `style.css` already offers before writing CSS**; ask A if something is missing.

## 7. Your report sections

- 2.2: class descriptions for `User`, `Creator`, `Viewer`, `Admin`, `UserManager`, `AuthGuard`
- 2.3: the User hierarchy polymorphism (what each method does in each subclass)
- 2.4: format and one example line of `users.txt`
- 3.1: the "delete an element from an array" snippet (logout)
- 3.2: `register()` (validation rules), `login()` (hash comparison, token generation) and the Lookup method, each with a code snippet
- 3.3: **the combined custom exception table for the whole team** (each exception: when it is thrown, where it is caught). Collect each person's rows.
- 6 Challenges Faced: merge everyone's 1 to 2 real problems

## 8. Your video parts

- 0:40 to 1:30: User hierarchy, UserManager arrays and counters, login exceptions
- 5:10 to 5:50: lead the "deliberately wrong input" segment: wrong password, duplicate username, accessing a protected page without logging in. Point at each message as it appears.
- In the demo: the badge and the Lookup page

## 9. Acceptance criteria

- [ ] Registering a Creator or Viewer works, a new line appears in `users.txt`, and the password is not in plain text
- [ ] Duplicate username gives `DuplicateUsernameException`; invalid input gives `InvalidInputException`
- [ ] Wrong password gives `InvalidLoginException` and the message does not reveal whether the username exists
- [ ] A protected endpoint without login gives `UnauthorizedException`; a Viewer trying to upload is refused
- [ ] After a restart, previously registered users can still log in
- [ ] The first run (no `data/`) creates the admin and the admin can log in to the Admin page
- [ ] Badge: absent with 2 verified human works, present with 3, gone again if one is sent back to DISPUTED
- [ ] Lookup finds an uploaded file when you are logged out, and says "not found" for a new file
- [ ] Test log filled in for every item above

## 10. Common pitfalls

- Read `users.txt` with `split("\\|", -1)` and skip lines with the wrong number of fields.
- The regex `^[A-Za-z0-9_]{3,20}$` already blocks `|` in usernames.
- Never trust the `role` sent by the browser; validate it in the backend.
- Tokens disappear when the server restarts. That is expected; users simply log in again.
- Lookup must not crash on an empty body or a huge body.
