package authentiart.manager;

import authentiart.exception.DuplicateUsernameException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.InvalidLoginException;
import authentiart.exception.UnauthorizedException;
import authentiart.model.Admin;
import authentiart.model.Creator;
import authentiart.model.User;
import authentiart.model.Viewer;
import authentiart.util.AppConfig;
import authentiart.util.HashUtil;
import authentiart.util.TextFile;
import java.io.File;
import java.io.IOException;
import java.security.SecureRandom;

/**
 * Owner: B. Accounts and login sessions, stored in plain arrays with counters.
 * No Java Collections are used anywhere in this class.
 */
public class UserManager {
    /** A login token stops working this long after login (2 hours). */
    private static final long TOKEN_LIFETIME_MS = 2L * 60 * 60 * 1000;

    /** After this many wrong passwords in a row, the username is locked for a short time. */
    private static final int MAX_FAILED_LOGINS = 5;
    private static final long LOCK_TIME_MS = 60L * 1000;

    private User[] users = new User[20];
    private int userCount = 0;

    // Login sessions: tokens[i] belongs to the user with id tokenUserIds[i]
    // and stops working when the clock passes tokenExpiry[i] (milliseconds).
    private String[] tokens = new String[50];
    private String[] tokenUserIds = new String[50];
    private long[] tokenExpiry = new long[50];
    private int sessionCount = 0;

    // Failed logins: failedNames[i] has failedCounts[i] wrong passwords in a row
    // and is locked until lockedUntil[i] (0 means not locked).
    private String[] failedNames = new String[20];
    private int[] failedCounts = new int[20];
    private long[] lockedUntil = new long[20];
    private int failedEntryCount = 0;

    private final SecureRandom random = new SecureRandom();

    // ---------- register / login / logout ----------

    public User register(String username, String password, String role)
            throws DuplicateUsernameException, InvalidInputException {
        if (username == null || !username.matches("^[A-Za-z0-9_]{3,20}$")) {
            throw new InvalidInputException(
                "Username must be 3 to 20 characters: letters, digits and underscore only.");
        }
        if (password == null || password.length() < 6) {
            throw new InvalidInputException("Password must be at least 6 characters.");
        }
        if (role == null || !(role.equals("CREATOR") || role.equals("VIEWER"))) {
            throw new InvalidInputException("Role must be CREATOR or VIEWER.");
        }
        if (findByUsername(username) != null) {
            throw new DuplicateUsernameException("That username is already taken.");
        }

        String id = nextId();
        String hash = HashUtil.sha256Hex(password + username);
        String date = TextFile.today();

        User user = createUser(role, id, username, hash, date);
        addUser(user);
        save();
        return user;
    }

    /** Returns a new login token. */
    public String login(String username, String password) throws InvalidLoginException {
        // Same message for "unknown user" and "wrong password" on purpose.
        String message = "Invalid username or password.";
        if (username == null || password == null) {
            throw new InvalidLoginException(message);
        }

        checkNotLocked(username);

        User user = findByUsername(username);
        if (user == null) {
            recordFailure(username);
            throw new InvalidLoginException(message);
        }
        String hash = HashUtil.sha256Hex(password + user.getUsername());
        if (!hash.equals(user.getPasswordHash())) {
            recordFailure(username);
            throw new InvalidLoginException(message);
        }

        // Correct password: forget the earlier wrong attempts.
        int failed = findFailedEntry(username);
        if (failed >= 0) {
            removeFailedEntry(failed);
        }

        removeExpiredSessions();                      // keep the arrays small

        String token = newToken();
        if (sessionCount == tokens.length) {          // arrays full: grow all three
            String[] biggerTokens = new String[tokens.length * 2];
            String[] biggerIds = new String[tokenUserIds.length * 2];
            long[] biggerExpiry = new long[tokenExpiry.length * 2];
            System.arraycopy(tokens, 0, biggerTokens, 0, sessionCount);
            System.arraycopy(tokenUserIds, 0, biggerIds, 0, sessionCount);
            System.arraycopy(tokenExpiry, 0, biggerExpiry, 0, sessionCount);
            tokens = biggerTokens;
            tokenUserIds = biggerIds;
            tokenExpiry = biggerExpiry;
        }
        tokens[sessionCount] = token;
        tokenUserIds[sessionCount] = user.getId();
        tokenExpiry[sessionCount] = System.currentTimeMillis() + TOKEN_LIFETIME_MS;
        sessionCount++;
        return token;
    }

    public void logout(String token) {
        if (token == null) {
            return;
        }
        for (int i = 0; i < sessionCount; i++) {
            if (tokens[i].equals(token)) {
                removeSessionAt(i);
                return;
            }
        }
    }

    public User getByToken(String token) throws UnauthorizedException {
        if (token != null) {
            for (int i = 0; i < sessionCount; i++) {
                if (tokens[i].equals(token)) {
                    if (System.currentTimeMillis() > tokenExpiry[i]) {
                        removeSessionAt(i);
                        throw new UnauthorizedException("Your session has expired. Please log in again.");
                    }
                    User user = getById(tokenUserIds[i]);
                    if (user != null) {
                        return user;
                    }
                }
            }
        }
        throw new UnauthorizedException("Please log in first.");
    }

    // ---------- lookups ----------

    /** Returns null if the id does not exist. */
    public User getById(String id) {
        for (int i = 0; i < userCount; i++) {
            if (users[i].getId().equals(id)) {
                return users[i];
            }
        }
        return null;
    }

    /** Returns "Unknown" if the id does not exist. */
    public String getUsername(String id) {
        User u = getById(id);
        if (u == null) {
            return "Unknown";
        }
        return u.getUsername();
    }

    /** Returns an exact-length array. */
    public User[] getAllUsers() {
        User[] result = new User[userCount];
        System.arraycopy(users, 0, result, 0, userCount);
        return result;
    }

    public int getUserCount() {
        return userCount;
    }

    // ---------- save / load ----------

    public void save() {
        String[] lines = new String[userCount];
        for (int i = 0; i < userCount; i++) {
            lines[i] = users[i].toLine();
        }
        try {
            TextFile.writeLines(lines, userCount, AppConfig.USERS_FILE);
        } catch (IOException e) {
            System.err.println("Could not save users: " + e.getMessage());
        }
    }

    public void load() {
        userCount = 0;
        boolean fileExists = new File(AppConfig.USERS_FILE).exists();

        // First run: use the demo users from data-sample/. Otherwise use data/users.txt.
        String path = fileExists ? AppConfig.USERS_FILE : AppConfig.SAMPLE_DIR + "/users.txt";
        try {
            String[] lines = TextFile.readLines(path);
            for (int i = 0; i < lines.length; i++) {
                loadLine(lines[i]);
            }
        } catch (IOException e) {
            System.err.println("Could not read " + path + ": " + e.getMessage());
        }

        // Make sure the default admin always exists.
        if (!hasAdmin()) {
            String hash = HashUtil.sha256Hex("admin123" + "admin");
            addUser(new Admin(nextId(), "admin", hash, TextFile.today()));
        }

        if (!fileExists) {
            save();     // create data/users.txt on the first run
        }
    }

    // ---------- private helpers: failed logins ----------

    /** Index of this username in the failed-login arrays, or -1. */
    private int findFailedEntry(String username) {
        for (int i = 0; i < failedEntryCount; i++) {
            if (failedNames[i].equalsIgnoreCase(username)) {
                return i;
            }
        }
        return -1;
    }

    /** Removes one entry and shifts every later element one place to the left. */
    private void removeFailedEntry(int i) {
        for (int j = i; j < failedEntryCount - 1; j++) {
            failedNames[j] = failedNames[j + 1];
            failedCounts[j] = failedCounts[j + 1];
            lockedUntil[j] = lockedUntil[j + 1];
        }
        failedEntryCount--;
        failedNames[failedEntryCount] = null;
        failedCounts[failedEntryCount] = 0;
        lockedUntil[failedEntryCount] = 0;
    }

    /** Throws if this username is locked. A finished lock is cleared so counting starts again. */
    private void checkNotLocked(String username) throws InvalidLoginException {
        int i = findFailedEntry(username);
        if (i < 0) {
            return;
        }
        long now = System.currentTimeMillis();
        if (lockedUntil[i] > now) {
            long seconds = (lockedUntil[i] - now + 999) / 1000;
            throw new InvalidLoginException(
                "Too many failed attempts. Try again in " + seconds + " seconds.");
        }
        if (lockedUntil[i] != 0) {
            removeFailedEntry(i);
        }
    }

    /** Counts one more wrong password. Locks the username when the limit is reached. */
    private void recordFailure(String username) {
        int i = findFailedEntry(username);
        if (i < 0) {
            if (failedEntryCount == failedNames.length) {   // arrays full: grow all three
                String[] biggerNames = new String[failedNames.length * 2];
                int[] biggerCounts = new int[failedCounts.length * 2];
                long[] biggerLocks = new long[lockedUntil.length * 2];
                System.arraycopy(failedNames, 0, biggerNames, 0, failedEntryCount);
                System.arraycopy(failedCounts, 0, biggerCounts, 0, failedEntryCount);
                System.arraycopy(lockedUntil, 0, biggerLocks, 0, failedEntryCount);
                failedNames = biggerNames;
                failedCounts = biggerCounts;
                lockedUntil = biggerLocks;
            }
            i = failedEntryCount;
            failedNames[i] = username;
            failedCounts[i] = 0;
            lockedUntil[i] = 0;
            failedEntryCount++;
        }
        failedCounts[i]++;
        if (failedCounts[i] >= MAX_FAILED_LOGINS) {
            lockedUntil[i] = System.currentTimeMillis() + LOCK_TIME_MS;
        }
    }

    // ---------- private helpers: sessions ----------

    /** Removes the session at position i and shifts every later element one place to the left. */
    private void removeSessionAt(int i) {
        for (int j = i; j < sessionCount - 1; j++) {
            tokens[j] = tokens[j + 1];
            tokenUserIds[j] = tokenUserIds[j + 1];
            tokenExpiry[j] = tokenExpiry[j + 1];
        }
        sessionCount--;
        tokens[sessionCount] = null;
        tokenUserIds[sessionCount] = null;
        tokenExpiry[sessionCount] = 0;
    }

    /** Deletes every session whose time is over. Goes backwards so the shifting is safe. */
    private void removeExpiredSessions() {
        long now = System.currentTimeMillis();
        for (int i = sessionCount - 1; i >= 0; i--) {
            if (now > tokenExpiry[i]) {
                removeSessionAt(i);
            }
        }
    }

    // ---------- private helpers: users ----------

    /** Reads one line of users.txt. A corrupted line is skipped, never a crash. */
    private void loadLine(String line) {
        String[] parts = line.split("\\|", -1);
        if (parts.length != 5) {
            return;
        }
        String type = parts[0];
        String id = parts[1];
        String username = parts[2];
        String hash = parts[3];
        String date = parts[4];
        if (id.length() == 0 || username.length() == 0 || hash.length() == 0) {
            return;
        }
        if (!(type.equals("CREATOR") || type.equals("VIEWER") || type.equals("ADMIN"))) {
            return;
        }
        if (findByUsername(username) != null || getById(id) != null) {
            return;     // duplicate line
        }
        addUser(createUser(type, id, username, hash, date));
    }

    private User createUser(String type, String id, String username, String hash, String date) {
        if (type.equals("ADMIN")) {
            return new Admin(id, username, hash, date);
        }
        if (type.equals("CREATOR")) {
            return new Creator(id, username, hash, date);
        }
        return new Viewer(id, username, hash, date);
    }

    private boolean hasAdmin() {
        for (int i = 0; i < userCount; i++) {
            if (users[i].getRole().equals("ADMIN")) {
                return true;
            }
        }
        return false;
    }

    private String newToken() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        StringBuilder hex = new StringBuilder(32);
        for (int i = 0; i < bytes.length; i++) {
            int value = bytes[i] & 0xff;
            if (value < 16) {
                hex.append('0');
            }
            hex.append(Integer.toHexString(value));
        }
        return hex.toString();
    }

    private User findByUsername(String username) {
        for (int i = 0; i < userCount; i++) {
            if (users[i].getUsername().equalsIgnoreCase(username)) {
                return users[i];
            }
        }
        return null;
    }

    private String nextId() {
        int max = 0;
        for (int i = 0; i < userCount; i++) {
            try {
                int n = Integer.parseInt(users[i].getId().substring(1));
                if (n > max) {
                    max = n;
                }
            } catch (NumberFormatException e) {
                // ignore a badly formed id
            }
        }
        return String.format("U%03d", max + 1);
    }

    private void addUser(User user) {
        if (userCount == users.length) {            // array full: make a bigger one
            User[] bigger = new User[users.length * 2];
            System.arraycopy(users, 0, bigger, 0, userCount);
            users = bigger;
        }
        users[userCount] = user;
        userCount++;
    }
}