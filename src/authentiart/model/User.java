package authentiart.model;

/**
 * Owner: B. Abstract parent of every account type.
 * The abstract methods are overridden differently in Creator, Viewer and Admin (polymorphism).
 */
public abstract class User {
    protected String id;
    protected String username;
    protected String passwordHash;
    protected String registeredDate;

    public User(String id, String username, String passwordHash, String registeredDate) {
        this.id = id;
        this.username = username;
        this.passwordHash = passwordHash;
        this.registeredDate = registeredDate;
    }

    public String getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getRegisteredDate() {
        return registeredDate;
    }

    /** "CREATOR", "VIEWER" or "ADMIN". */
    public abstract String getRole();

    /** Page opened after login. */
    public abstract String getHomePage();

    /** True only for accounts that may upload works. */
    public abstract boolean canUpload();

    /** One sentence describing what this role can do. */
    public abstract String getPermissionSummary();

    /** One line of users.txt: TYPE|ID|Username|PasswordHash|RegisteredDate */
    public String toLine() {
        return getRole() + "|" + id + "|" + username + "|" + passwordHash + "|" + registeredDate;
    }
}
