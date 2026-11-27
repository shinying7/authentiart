package authentiart.manager;

import authentiart.exception.DuplicateUsernameException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.InvalidLoginException;
import authentiart.exception.UnauthorizedException;
import authentiart.model.User;
import authentiart.model.Creator;
import authentiart.model.Viewer;
import authentiart.util.HashUtil;
import java.time.LocalDate;

/**
 * Owner: B. Accounts and login sessions, stored in plain arrays with counters.
 * SKELETON: the method signatures are frozen (see docs/TEAM_GUIDE.md section 6).
 * Replace every TODO(B) with a real implementation; follow docs/guides/B-auth.md.
 */
public class UserManager {
    private User[] users = new User[20];
    private int userCount = 0;

    // Login sessions: tokens[i] belongs to the user with id tokenUserIds[i].
    private String[] tokens = new String[50];
    private String[] tokenUserIds = new String[50];
    private int sessionCount = 0;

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
        String date = LocalDate.now().toString();

        User user;
        if (role.equals("CREATOR")) {
            user = new Creator(id, username, hash, date);
        } else {
            user = new Viewer(id, username, hash, date);
        }
        addUser(user);
        save();
        return user;
    }

    /** Returns a new login token. */
    public String login(String username, String password) throws InvalidLoginException {
        throw new UnsupportedOperationException("TODO(B): login");
    }

    public void logout(String token) {
        // TODO(B): remove the token and shift the later elements one place to the left
    }

    public User getByToken(String token) throws UnauthorizedException {
        throw new UnauthorizedException("Please log in first.");   // TODO(B): look the token up
    }

    /** Returns null if the id does not exist. */
    public User getById(String id) {
    for (int i = 0; i < userCount; i++) {
            if (users[i].getId().equals(id)) {
                return users[i];
            }
        }
        return null;   // TODO(B)
    }

    /** Returns "Unknown" if the id does not exist. */
    public String getUsername(String id) {
        User u = getById(id);
        if (u == null) {
            return "Unknown";   // TODO(B)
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

    public void save() {
        // TODO(B): write data/users.txt (AppConfig.USERS_FILE) with TextFile.writeLines
    }

    public void load() {
        // TODO(B): read data/users.txt, skip corrupted lines, create the default admin if the file is missing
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