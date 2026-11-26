package authentiart.manager;

import authentiart.exception.DuplicateUsernameException;
import authentiart.exception.InvalidInputException;
import authentiart.exception.InvalidLoginException;
import authentiart.exception.UnauthorizedException;
import authentiart.model.User;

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
        throw new UnsupportedOperationException("TODO(B): register");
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
        return null;   // TODO(B)
    }

    /** Returns "Unknown" if the id does not exist. */
    public String getUsername(String id) {
        return "Unknown";   // TODO(B)
    }

    /** Returns an exact-length array. */
    public User[] getAllUsers() {
        return new User[0];   // TODO(B)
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
}
